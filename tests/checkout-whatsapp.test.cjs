const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const source = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const checkoutStart = source.indexOf("async function checkoutWhatsApp()");
const checkoutEnd = source.indexOf("\nfunction ", checkoutStart + 1);
const checkout = source.slice(checkoutStart, checkoutEnd);

test("WhatsApp handoff window is opened during the submit gesture before asynchronous saving", () => {
  const submitStart = checkout.indexOf('overlay.querySelector("form").addEventListener("submit"');
  const submitHandler = checkout.slice(submitStart);
  const openIndex = submitHandler.indexOf("window.open(");
  const awaitSaveIndex = submitHandler.indexOf('await client.from("orders").insert(');
  assert.ok(openIndex >= 0, "checkout must reserve a WhatsApp tab before awaiting the database");
  assert.ok(awaitSaveIndex > openIndex, "WhatsApp tab must be reserved before the asynchronous order insert");
});

test("WhatsApp opens only after a successful save and failed saves close the reserved tab", () => {
  const submitStart = checkout.indexOf('overlay.querySelector("form").addEventListener("submit"');
  const submitHandler = checkout.slice(submitStart);
  const insertIndex = submitHandler.indexOf('await client.from("orders").insert(');
  const successHandoffIndex = submitHandler.indexOf("whatsappWindow.location.href");
  const catchIndex = submitHandler.indexOf("} catch (error)", insertIndex);
  const closeIndex = submitHandler.indexOf("whatsappWindow.close()", catchIndex);
  assert.ok(successHandoffIndex > insertIndex, "WhatsApp must receive the order URL only after the order is saved");
  assert.ok(catchIndex > successHandoffIndex, "save failure handler must follow the successful handoff");
  assert.ok(closeIndex > catchIndex, "a failed save must close the reserved blank tab");
});

test("order confirmation keeps a user-clickable WhatsApp fallback in a new tab", () => {
  assert.match(source, /class="order-confirm-wa"[^>]*target="_blank"/);
  assert.match(source, /class="order-confirm-wa"[^>]*rel="noopener noreferrer"/);
});


test("storefront refreshes inventory after a saved order and when a visitor returns", () => {
  const insertIndex = checkout.indexOf('await client.from("orders").insert(');
  const refreshIndex = checkout.indexOf("void loadProducts();", insertIndex);
  assert.ok(refreshIndex > insertIndex, "the storefront must refresh its catalog after the order reserves stock");
  assert.match(source, /document\.addEventListener\("visibilitychange",[\s\S]*?document\.visibilityState === "visible" && hasLoadedProductCatalog[\s\S]*?void loadProducts\(\)/);
});

test("checkout accepts multiple color variants of the same product", () => {
  assert.match(checkout, /const productIds=\[\.\.\.new Set\(cartItems\.map\(item=>String\(item\.id\|\|\"\"\)\)\.filter\(Boolean\)\)\]/);
  assert.match(checkout, /cartItems\.some\(item=>!String\(item\.id\|\|\"\"\)\.trim\(\)\)/);
  assert.doesNotMatch(checkout, /productIds\.length!==cartItems\.length/);
});


test("checkout backdrop cannot dismiss the form while an order is being saved", () => {
  assert.match(checkout, /event\.target === overlay && overlay\.querySelector\("#veltaro-checkout-form"\)\?\.dataset\.submitting !== "true"/);
  assert.match(checkout, /form\.dataset\.submitting = "true"/);
  assert.match(checkout, /close\(\);\s*closeCart\(\);/);
});
test("checkout validates the refreshed delivery fee before calculating the final total", () => {
  assert.match(checkout, /deliveryFee=Number\(freshZone\.delivery_fee\);\s*if \(!Number\.isFinite\(deliveryFee\) \|\| deliveryFee < 0\)/);
});

test("checkout never exposes raw database errors to customers", () => {
  assert.match(checkout, /Your order could not be saved\. Your cart is safe and no confirmation was sent/);
  assert.doesNotMatch(checkout, /Reason: " \+ reason/);
  assert.match(checkout, /We could not confirm the latest prices, stock and delivery fee/);
});
