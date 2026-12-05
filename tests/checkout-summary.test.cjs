const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const source = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

test("checkout displays a safe itemized order summary", () => {
  assert.match(source, /id="checkout-order-items"/);
  assert.match(source, /const renderCheckoutItems=\(\)=>/);
  assert.match(source, /escapeHTML\(item\.name\)/);
  assert.match(source, /formatMoney\(Number\(item\.price\)\*item\.quantity\)/);
  assert.match(source, /renderCheckoutItems\(\);/);
});

test("order summary heading has French and Arabic translations", () => {
  const dictionaryMatch = source.match(/const VELTARO_TRANSLATIONS = (\{[\s\S]*?\n\})\s*;\s*function translateText/);
  assert.ok(dictionaryMatch, "translation dictionaries must exist");
  const dictionaries = Function("return (" + dictionaryMatch[1] + ")")();
  assert.equal(dictionaries.fr["Order summary"], "Récapitulatif de la commande");
  assert.equal(dictionaries.ar["Order summary"], "ملخص الطلب");
});
