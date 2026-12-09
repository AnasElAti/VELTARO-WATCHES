const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');
const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
test('checkout close handler refuses to dismiss while an order is being saved', () => {
  const start = source.indexOf('const checkoutReturnFocus');
  const end = source.indexOf('overlay.querySelector(".checkout-close")', start);
  const closeHandler = source.slice(start, end);
  assert.match(closeHandler, /dataset\.submitting === "true"\) return/);
});
test('Escape key cannot dismiss checkout while an order is being saved', () => {
  const start = source.indexOf('document.addEventListener("keydown", event => {\n  if (event.key !== "Escape") return;');
  const end = source.indexOf('const viewerClose', start);
  const escapeHandler = source.slice(start, end);
  assert.match(escapeHandler, /dataset\.submitting === "true"\) return/);
  assert.match(escapeHandler, /checkout\.querySelector\("\.checkout-close"\)\?\.click\(\)/);
});
test('checkout returns keyboard focus to the checkout trigger after a safe close', () => {
  assert.match(source, /checkoutReturnFocus\?\.focus\?\.\(\)/);
});
test('checkout locks the delivery city while saving and unlocks it after a failed save', () => {
  assert.match(source, /citySelect\.disabled = true/);
  assert.match(source, /citySelect\.disabled = false/);
});
test('checkout price totals announce delivery and total changes to assistive technology', () => {
  assert.match(source, /class="checkout-price-breakdown" aria-live="polite" aria-atomic="true"/);
});
