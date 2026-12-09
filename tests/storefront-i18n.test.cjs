const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");
const assert = require("node:assert/strict");

const source = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const dictionaryMatch = source.match(/const VELTARO_TRANSLATIONS = (\{[\s\S]*?\n\})\s*;\s*function translateText/);

assert.ok(dictionaryMatch, "storefront translation dictionary must be present");
const dictionaries = vm.runInNewContext("(" + dictionaryMatch[1] + ")");

const requiredPurchaseLabels = [
  "BACK TO SHOP",
  "CURATED SELECTION",
  "SHARE",
  "CHOOSE A COLOR",
  "ABOUT THIS TIMEPIECE",
  "QUANTITY",
  "ADD TO CART",
  "OUT OF STOCK",
  "COPY",
  "CUSTOMER REVIEWS",
  "Write a verified review",
  "SUBMIT REVIEW",
  "YOUR CART IS EMPTY",
  "Subtotal",
  "Proceed to Checkout",
  "Delivery details",
  "Full name",
  "Phone number",
  "Choose your city",
  "Full delivery address",
  "CONFIRM ORDER",
  "Only {count} left",
  "{count} available in stock",
  "Availability confirmed when ordering",
  "Currently out of stock",
  "This color is out of stock"
];

test("French and Arabic translate every critical product, cart, and checkout label", () => {
  for (const language of ["fr", "ar"]) {
    for (const key of requiredPurchaseLabels) {
      assert.equal(
        typeof dictionaries[language]?.[key],
        "string",
        language + " translation is missing for: " + key
      );
      assert.notEqual(
        dictionaries[language][key],
        key,
        language + " translation still uses the English source for: " + key
      );
    }
  }
});

test("translateText interpolates dynamic stock counts in the selected language", () => {
  const helperMatch = source.match(/function translateText\(key,\s*params\s*=\s*\{\},\s*language\s*=\s*null\)\s*\{[\s\S]*?\n\}/);
  assert.ok(helperMatch, "translateText helper must exist");
  const translateText = vm.runInNewContext("(" + helperMatch[0] + ")", {
    VELTARO_TRANSLATIONS: dictionaries
  });

  assert.equal(translateText("Only {count} left", { count: 3 }, "fr"), "Plus que 3 en stock");
  assert.equal(translateText("{count} available in stock", { count: 2 }, "ar"), "متوفر 2 في المخزون");
});

test("translateText preserves English fallback for missing keys", () => {
  const helperMatch = source.match(/function translateText\(key,\s*params\s*=\s*\{\},\s*language\s*=\s*null\)\s*\{[\s\S]*?\n\}/);
  assert.ok(helperMatch, "translateText helper must exist");
  const translateText = vm.runInNewContext("(" + helperMatch[0] + ")", {
    VELTARO_TRANSLATIONS: dictionaries
  });

  assert.equal(translateText("A future label", {}, "ar"), "A future label");
  assert.equal(translateText("ADD TO CART", {}, "en"), "ADD TO CART");
});

test("storefront inline JavaScript remains syntactically valid", () => {
  const inlineScripts = [...source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(match => !/\btype=["']application\/ld\+json["']/i.test(match[1]))
    .map(match => match[2])
    .filter(code => code.trim());
  assert.ok(inlineScripts.length > 0, "at least one inline storefront script must exist");
  inlineScripts.forEach((code, index) => {
    new vm.Script(code, { filename: "index-inline-" + index + ".js" });
  });
});

test("dynamic stock labels retain source keys when the visitor changes language", () => {
  assert.ok(source.includes('root.querySelectorAll("[data-i18n]")'));
  assert.ok(source.includes("data-i18n-count"));
  assert.ok(source.includes('root.querySelectorAll("[data-i18n]")'));
  assert.ok(source.includes("data-i18n-count"));
  assert.ok(source.includes("stockTextEl.dataset.i18n=stockKey"));
  assert.ok(source.includes("translateText(stockKey,stockParams)"));
});


test("below-the-fold editorial and gallery images are lazy and low priority", () => {
  assert.match(source, /class="gender-photo"[^>]*loading="lazy"[^>]*decoding="async"[^>]*fetchpriority="low"/);
  assert.match(source, /detail-thumbnail[^>]*>[\s\S]*?<img[^>]*loading="lazy" fetchpriority="low" decoding="async"/);
  assert.ok(!source.includes(".product-image img,.hero-watch,.cart-item-image{content-visibility:auto}"));
});
