const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
test('product experience refinement keeps premium cards readable and responsive', () => {
  assert.match(source, /id="veltaro-product-experience-v2"/);
  assert.match(source, /#products \.product-info h3\{[^}]*text-wrap:balance/s);
  assert.match(source, /#products \.product-actions \.add-card\{min-height:46px/);
  assert.match(source, /@media\(max-width:720px\)[\s\S]*?#products \.product-actions \.add-card\{min-height:42px/);
  assert.match(source, /@media\(prefers-reduced-motion:reduce\)[\s\S]*?#products \.product:hover \.product-image img\{transform:none\}/);
});
test('special-offer labels remain tied to real product discounts', () => {
  const start = source.indexOf('function renderProducts(products)');
  const end = source.indexOf('function filterProducts()', start);
  const render = source.slice(start, end);
  assert.match(render, /const discount = getDiscount\(product\)/);
  assert.ok(render.includes("discount > 0 ? '<span class=\"product-badge\">SPECIAL OFFER</span>'"));
});
