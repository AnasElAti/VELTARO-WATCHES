const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const source = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

test("compare buttons use stable product keys rather than filtered-list indexes", () => {
  assert.match(source, /class="compare-btn"[^>]*data-compare-key="\$\{escapeHTML\(key\)\}"/);
  assert.match(source, /compareProductIds\.includes\(String\(btn\.dataset\.compareKey\s*\|\|\s*""\)\)/);
  assert.doesNotMatch(source, /allProducts\[Number\(btn\.dataset\.compareIndex\)\]/);
});
