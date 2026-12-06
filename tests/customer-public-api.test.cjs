const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const root = path.join(__dirname, "..");
const storefront = fs.readFileSync(path.join(root, "index.html"), "utf8");
const edge = fs.readFileSync(path.join(root, "supabase/functions/customer-public/index.ts"), "utf8");

test("customer tracking and review use the rate-limited edge endpoint", () => {
  assert.ok(storefront.includes("functions/v1/customer-public"));
  assert.ok(storefront.includes('operation:"track"'));
  assert.ok(storefront.includes('operation:"review"'));
  assert.ok(!storefront.includes('.rpc("track_customer_order"'));
  assert.ok(!storefront.includes('.rpc("submit_verified_product_review"'));
});

test("public customer endpoint rate-limits by IP and sensitive operation details", () => {
  assert.ok(edge.includes("consume_public_api_rate_limit"));
  assert.ok(edge.includes('"ip:" + ip'));
  assert.ok(edge.includes('"track-pair:" + orderNumber'));
  assert.ok(edge.includes('"review-phone:" + phone'));
  assert.ok(edge.includes("Too many attempts"));
});

test("public endpoint validates payloads and restricts cross-origin access", () => {
  assert.ok(edge.includes("ALLOWED_ORIGINS"));
  assert.ok(!edge.includes('"Access-Control-Allow-Origin": "*"'));
  assert.ok(edge.includes("Request too large"));
  assert.ok(edge.includes("validOrderNumber"));
  assert.ok(edge.includes("validPhone"));
  assert.ok(edge.includes("Number.isInteger(rating)"));
});

test("service-role credential is confined to the server-side Edge Function", () => {
  assert.ok(edge.includes("SUPABASE_SERVICE_ROLE_KEY"));
  assert.doesNotMatch(storefront, /SUPABASE_SERVICE_ROLE_KEY|sb_secret_[A-Za-z0-9_-]+/i);
});
