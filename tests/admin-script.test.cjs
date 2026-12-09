const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");
const assert = require("node:assert/strict");

const source = fs.readFileSync(path.join(__dirname, "..", "admin.html"), "utf8");

test("admin inline JavaScript remains syntactically valid", () => {
  const inlineScripts = [...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1])
    .filter(code => code.trim());
  assert.ok(inlineScripts.length > 0, "admin must contain inline application code");
  inlineScripts.forEach((code, index) => {
    new vm.Script(code, { filename: "admin-inline-" + index + ".js" });
  });
});

test("admin JavaScript element references resolve to existing page IDs", () => {
  const ids = new Set([...source.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]));
  const references = [...source.matchAll(/(?:document\.)?getElementById\(["']([^"']+)["']\)/g)]
    .map(match => match[1]);
  const missing = [...new Set(references.filter(id => !ids.has(id)))];
  assert.deepEqual(missing, [], "admin references missing elements: " + missing.join(", "));
});

test("variant row deletion is handled once while image and pending-file removal stay delegated", () => {
  const handlers = [...source.matchAll(/\$\("variantRows"\)\.addEventListener\("click"/g)];
  assert.equal(handlers.length, 1, "variantRows must have one delegated click handler");
  const handlerStart = handlers[0].index;
  const handlerEnd = source.indexOf("\n", handlerStart);
  const handler = source.slice(handlerStart, handlerEnd);
  assert.match(handler, /\[data-vremove\]/, "the handler must remove a color variant");
  assert.match(handler, /\[data-vremove-image\]/, "the handler must remove a saved color photo");
  assert.match(handler, /\[data-vremove-file\]/, "the handler must remove a pending color photo");
});
