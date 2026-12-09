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
  assert.match(source, /async function uploadOptimizedImageBatch\(files,folder\)/);
  assert.match(source, /const file=await optimizeProductImage\(queue\[index\]\)/);
  assert.match(source, /Math\.min\(3,queue\.length\)/);
  assert.match(source, /uploadOptimizedImageBatch\(variant\.image_files\|\|\[\]/);
  assert.match(source, /uploadOptimizedImageBatch\(pendingGallery,"products\/gallery"\)/);
});

test("uniquely named uploaded images receive long browser cache lifetime", () => {
  assert.match(source, /cacheControl:"31536000"/);
});
