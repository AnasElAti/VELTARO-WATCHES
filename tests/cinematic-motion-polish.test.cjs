const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const source = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

test("cinematic motion polish covers product, cart, detail and campaign moments", () => {
  assert.ok(source.includes('id="veltaro-cinematic-motion-dec-2026"'));
  for (const selector of [
    ".product.reveal-on-scroll.is-visible",
    ".cart-overlay.open .cart-item",
    ".detail-photo img",
    ".veltaro-new-year",
    ".veltaro-countdown-unit strong",
    ".site-header nav a::after",
    ".veltaro-new-year-cta:hover::after",
    ".hero:hover .hero-watch",
    ".cart-overlay.open .cart-panel"
  ]) assert.ok(source.includes(selector), selector + " motion hook is present");
});

test("cinematic motion polish respects reduced-motion preferences", () => {
  const start = source.indexOf('<style id="veltaro-cinematic-motion-dec-2026">');
  const end = source.indexOf("</style>", start);
  assert.ok(start >= 0 && end > start, "motion style block exists");
  const block = source.slice(start, end);
  assert.ok(block.includes("@media (prefers-reduced-motion:reduce)"));
  assert.ok(block.includes("animation:none!important"));
});
