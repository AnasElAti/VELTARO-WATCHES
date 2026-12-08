const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const source = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

test("cinematic motion polish covers product, cart, detail and campaign moments", () => {
  assert.match(source, /id="veltaro-cinematic-motion-dec-2026"/);
  for (const selector of [
    ".product.reveal-on-scroll.is-visible",
    ".cart-overlay.open .cart-item",
    ".detail-photo img",
    ".veltaro-new-year",
    ".veltaro-countdown-unit strong"
  ]) assert.ok(source.includes(selector), selector + " motion hook is present");
});

test("cinematic motion polish respects reduced-motion preferences", () => {
  const block = source.match(/<style id="veltaro-cinematic-motion-dec-2026">([\\s\\S]*?)<\\/style>/);
  assert.ok(block, "motion style block exists");
  assert.match(block[1], /@media \\(prefers-reduced-motion:reduce\\)/);
  assert.match(block[1], /animation:none!important/);
});
