const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const migration = fs.readFileSync(
  path.join(__dirname, "..", "supabase", "migrations", "20261209200836_reserve_product_stock_atomically_on_order.sql"),
  "utf8"
);

test("order snapshot trigger serializes stock reservations with a product row lock", () => {
  assert.match(migration, /security definer/i);
  assert.match(migration, /set search_path to ''/i);
  assert.match(migration, /from public\.products p[\s\S]*?for update;/i);
});

test("finite product stock is decremented in the same transaction as the order", () => {
  assert.match(migration, /update public\.products set stock = stock - v_line\.quantity/i);
  assert.match(migration, /v_product\.stock < v_line\.quantity/i);
});

test("finite color-variant stock is decremented without reordering or dropping variant fields", () => {
  assert.match(migration, /jsonb_array_elements\(coalesce\(p\.variants, '\[\]'::jsonb\)\)[\s\S]*?with ordinality/i);
  assert.match(migration, /jsonb_set\(v\.item, '\{stock\}'[\s\S]*?v_line\.quantity/i);
  assert.match(migration, /jsonb_agg\([\s\S]*?order by v\.ordinality/i);
});

test("unlimited null stock remains unlimited and direct public execution is revoked", () => {
  assert.match(migration, /v_product\.stock is not null/);
  assert.match(migration, /nullif\(v_variant->>'stock', ''\) is not null/);
  assert.match(migration, /revoke all on function public\.build_trusted_order_snapshot\(\) from public, anon, authenticated/i);
});
