const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const source = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

test("product detail falls back to product photos when a selected color has no photos", () => {
  assert.match(source, /function productGalleryImages\(product\)/);
  assert.match(source, /const selectedVariantImages = selectedVariant \? variantGalleryImages\(selectedVariant\) : \[\]/);
  assert.match(source, /let galleryImages = selectedVariantImages\.length \? selectedVariantImages : productGalleryImages\(product\)/);
  assert.match(source, /let image = galleryImages\[0\] \|\| productImage\(product\)/);
});

test("color-specific galleries remain isolated when a color has its own photos", () => {
  assert.match(source, /Keep color galleries isolated: use product-level photos only when this color has no photos of its own/);
  assert.match(source, /variantGalleryImages\(selectedVariant\)\[0\] \|\| productGalleryImages\(product\)\[0\]/);
});
