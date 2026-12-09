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

test("admin explains that inventory is reserved when an order is created", () => {
  assert.match(source, /Le stock est réservé dès l'enregistrement de la commande/);
  assert.match(source, /restitué si une commande non expédiée est annulée/);
});

test("order status selector only offers transitions allowed by the database", () => {
  const start = source.indexOf("function openOrderDetails(order)");
  const end = source.indexOf("function toLocalDateTimeInput", start);
  const details = source.slice(start, end);
  assert.match(details, /new:\["new","confirmed","cancelled"\]/);
  assert.match(details, /confirmed:\["confirmed","shipped","cancelled"\]/);
  assert.match(details, /shipped:\["shipped","delivered"\]/);
  assert.match(details, /delivered:\["delivered"\]/);
  assert.match(details, /cancelled:\["cancelled"\]/);
  assert.match(details, /statusSelect\.replaceChildren/);
  assert.match(details, /statusSelect\.value=order\.status/);
});
