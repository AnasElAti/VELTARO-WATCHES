const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const source = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

test("cart disables the increase control when the selected item reaches its stock limit", () => {
  assert.match(source, /Maximum stock reached/);
  assert.match(source, /hasStockLimit\(item\)&&item\.quantity>=Number\(item\.stock\)\?"disabled":""/);
  assert.match(source, /if \(delta > 0 && hasStockLimit\(item\) && item\.quantity >= Number\(item\.stock\)\)/);
});
