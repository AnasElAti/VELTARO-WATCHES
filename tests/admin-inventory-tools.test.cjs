const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'admin.html'), 'utf8');

test('admin product table has a stock-state filter', () => {
  assert.match(html, /id="productStockFilter"/);
  for (const value of ['all', 'available', 'low', 'out', 'untracked']) {
    assert.match(html, new RegExp(`<option value="${value}"`));
  }
  assert.match(html, /productStockFilter.*addEventListener\("change",renderProducts\)/s);
});

test('inventory export includes each color variant and its stock quantity', () => {
  assert.match(html, /function exportInventoryCSV\(\)/);
  assert.match(html, /veltaro-inventaire-par-couleur\.csv/);
  assert.match(html, /v\.color_name/);
  assert.match(html, /v\.stock/);
  assert.match(html, /exportInventoryBtn.*addEventListener\("click",exportInventoryCSV\)/s);
});

test('single product image upload accepts the same 10 MB limit shown in the admin form', () => {
  assert.match(html, /selectedImageFile\.size>10\*1024\*1024/);
});
