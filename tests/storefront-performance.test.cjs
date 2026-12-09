const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

const source = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const renderStart = source.indexOf("function renderProducts(products)");
const renderEnd = source.indexOf("function filterProducts()", renderStart);
const renderCode = source.slice(renderStart, renderEnd);

test("storefront prioritizes the first product image and lazy-loads the rest", () => {
  assert.match(renderCode, /loading="\$\{index === 0 \? "eager" : "lazy"\}"/);
  assert.match(renderCode, /fetchpriority="\$\{index === 0 \? "high" : "low"\}"/);
  assert.match(renderCode, /width="600" height="600"/);
  assert.match(renderCode, /decoding="async"/);
  assert.doesNotMatch(renderCode, /index < 4 \? "eager"/);
  assert.match(source, /id="hero-watch"[^>]*loading="eager" fetchpriority="high"/);
});

test("hero carousel swaps only the latest preloaded image without an extra delay", () => {
  const start = source.indexOf("function initHeroWatchCarousel(products)");
  const end = source.indexOf("async function loadProducts()", start);
  const carousel = source.slice(start, end);
  assert.ok(carousel.includes("let heroImageRequestId = 0"));
  assert.ok(carousel.includes("const requestId = ++heroImageRequestId"));
  assert.ok(carousel.includes("if (requestId !== heroImageRequestId) return"));
  assert.ok(carousel.includes("preload.onload = () => {"));
  assert.ok(carousel.includes("hero.src = imageUrl"));
  assert.ok(!carousel.includes("window.setTimeout"));
});

test("product search is debounced to avoid rebuilding image cards on every keystroke", () => {
  assert.match(source, /oninput="scheduleProductSearch\(\)"/);
  assert.match(source, /let productSearchTimer = null;\s*function scheduleProductSearch\(\) \{[\s\S]*?window\.clearTimeout\(productSearchTimer\)[\s\S]*?window\.setTimeout\([\s\S]*?filterProducts\(\)[\s\S]*?\}, 140\);/);
});

test("storefront fetches only columns that exist and are used by the catalog", () => {
  assert.match(source, /\.from\("products"\)\.select\("id,name,description,price,imageUR,stock,category,image_url,created_at,is_active,discount,sku,gender,variants,images,flash_sale_discount,flash_sale_starts_at,flash_sale_ends_at"\)/);
  assert.doesNotMatch(source, /\.from\("products"\)\.select\("\*"\)/);
});

test("performance refinement disables costly backdrop filters and idle mobile effects", () => {
  assert.match(source, /id="veltaro-performance-refinement"/);
  assert.match(source, /backdrop-filter:none!important/);
  assert.match(source, /\.hero-glow[^}]*animation:none!important/);
  assert.match(source, /\.product-image\{contain:layout paint\}/);
});
test("catalog defers off-screen product card rendering where supported", () => {
  assert.match(source, /id="veltaro-offscreen-render-optimization"/);
  assert.match(source, /#products\s*>\s*\.product\s*\{[^}]*content-visibility:auto/s);
  assert.match(source, /contain-intrinsic-size:auto 460px/);
});

test("touch devices skip scroll-reveal observers and automatic 3D pointer effects", () => {
  assert.match(source, /const touchDevice=window\.matchMedia && window\.matchMedia\("\(hover: none\), \(pointer: coarse\)"\)\.matches/);
  assert.match(source, /if\(reduced \|\| touchDevice\).*?return;/s);
  assert.match(source, /const finePointer = window\.matchMedia && window\.matchMedia\("\(hover:hover\) and \(pointer:fine\)"\)\.matches/);
  assert.match(source, /if \(reduce \|\| !finePointer\) return;/);
});

test("checkout blocks repeated submits while refreshing authoritative stock and prices", () => {
  assert.match(source, /if \(form\.dataset\.refreshing === "true" \|\| form\.dataset\.submitting === "true"\) return;\s*form\.dataset\.refreshing = "true";/);
  assert.match(source, /catch\(refreshError\) \{\s*form\.dataset\.refreshing = "false";/);
  assert.match(source, /form\.dataset\.refreshing = "false";\s*\n\s*const subtotal=/);
});

test("cart thumbnails reserve layout space and remain low-priority lazy images", () => {
  assert.match(source, /class="cart-item-image"[^>]*width="130" height="140"[^>]*loading="lazy" fetchpriority="low" decoding="async"/);
});

test("detail gallery prioritizes the selected image and decodes it asynchronously", () => {
  assert.match(source, /width="600" height="600" loading="eager" fetchpriority="high" decoding="async"/);
  assert.match(source, /preload\.decoding = "async";\s*preload\.fetchPriority = "high";/);
  assert.match(source, /loading="lazy" fetchpriority="low" decoding="async" width="96" height="96"/);
});

test("preloaded color variant images swap without an extra fade-out wait", () => {
  assert.match(source, /The next variant is already preloaded/);
  assert.match(source, /image\.src = nextImage;\s*image\.classList\.add\("variant-image-enter"\)/);
  assert.doesNotMatch(source, /window\.setTimeout\(\(\) => \{[\s\S]{0,500}image\.src = nextImage;[\s\S]{0,180}\}, 170\)/);
});

test("document preconnect hints are unique and limited to used critical hosts", () => {
  const hosts = [...source.matchAll(/<link\s+rel="preconnect"\s+href="([^"]+)"/gi)].map(match => match[1]);
  assert.equal(new Set(hosts).size, hosts.length, "duplicate preconnects waste connection work");
  assert.ok(hosts.includes("https://rulvukfpyxwvsfjfbhve.supabase.co"));
  assert.ok(hosts.includes("https://cdn.jsdelivr.net"));
  assert.ok(hosts.includes("https://images.pexels.com"));
  assert.ok(!hosts.includes("https://i.postimg.cc"), "unused image hosts should not be preconnected");
});

test("special offers section shows only active discounted in-stock products and opens product details", () => {
  assert.match(source, /id="special-offers"[^>]*hidden/);
  assert.match(source, /function renderSpecialOffers\(\)/);
  assert.match(source, /getDiscount\(product\) > 0/);
  assert.match(source, /productStockSummary\(product\)/);
  assert.match(source, /\.sort\(\(a, b\) => getDiscount\(b\) - getDiscount\(a\)\)/);
  assert.match(source, /\.slice\(0, 4\)/);
  assert.match(source, /data-offer-view/);
  assert.match(source, /showProductDetails\(product\)/);
  assert.match(source, /renderSpecialOffers\(\);/);
  assert.match(source, /id="veltaro-special-offers"/);
  assert.match(source, /special-offers-grid/);
});
