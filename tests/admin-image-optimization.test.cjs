const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const source = fs.readFileSync(path.join(__dirname, "..", "admin.html"), "utf8");

test("new product, variant and gallery uploads pass through WebP optimization", () => {
  assert.match(source, /async function optimizeProductImage\(file\)/);
  assert.match(source, /canvas\.toBlob\(resolve,"image\/webp",\.82\)/);
  assert.match(source, /1400\/longest/);
  assert.match(source, /selectedImageFile=await optimizeProductImage\(selectedImageFile\)/);
  assert.match(source, /for\(const rawFile of \(variant\.image_files\|\|\[\]\)\)\{const file=await optimizeProductImage\(rawFile\)/);
  assert.match(source, /await optimizeProductImage\(item\.file\)/);
});

test("uniquely named uploaded images receive long browser cache lifetime", () => {
  assert.match(source, /cacheControl:"31536000"/);
});
