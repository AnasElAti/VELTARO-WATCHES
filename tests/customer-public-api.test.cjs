const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const root = path.join(__dirname, "..");
const storefront = fs.readFileSync(path.join(root, "index.html"), "utf8");
const edge = fs.readFileSync(path.join(root, "supabase/functions/customer-public/index.ts"), "utf8");

test("customer tracking and review use the rate-limited edge endpoint", () => {
  assert.match(storefront, /functions\\/v1\\/customer-public/);
  assert.match(storefront, /operation:"track"/);
  assert.match(storefront, /operation:"review"/);
  assert.doesNotMatch(storefront, /\\.rpc\\(["']track_customer_order/);
  assert.doesNotMatch(storefront, /\\.rpc\\(["']submit_verified_product_review/);
});

test("public customer endpoint rate-limits by IP and by sensitive operation details", () => {
  assert.match(edge, /consume_public_api_rate_limit/);
  assert.match(edge, /ip:" \\+ ip/);
  assert.match(edge, /track-pair:/);
  assert.match(edge, /review-phone:/);
  assert.match(edge, /Too many attempts/);
});

test("public endpoint validates payloads and restricts cross-origin access", () => {
  assert.match(edge, /ALLOWED_ORIGINS/);
  assert.doesNotMatch(edge, /Access-Control-Allow-Origin["']?\\s*:\\s*["']\\*["']/);
  assert.match(edge, /Request too large/);
  assert.match(edge, /validOrderNumber/);
  assert.match(edge, /validPhone/);
  assert.match(edge, /Number.isInteger\\(rating\\)/);
});

test("service-role credential is confined to the server-side Edge Function", () => {
  assert.match(edge, /SUPABASE_SERVICE_ROLE_KEY/);
  assert.doesNotMatch(storefront, /SUPABASE_SERVICE_ROLE_KEY|sb_secret_[A-Za-z0-9_-]+/i);
});
