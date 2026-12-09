# VELTARO WATCHES

A lightweight luxury-watch storefront built with HTML, CSS, vanilla JavaScript, Supabase, and GitHub Pages.

## Live website

- Storefront: https://anaselati.github.io/VELTARO-WATCHES/
- Admin dashboard: https://anaselati.github.io/VELTARO-WATCHES/admin.html

## Project structure

- `index.html` — public storefront, product discovery, gender and category filters, search, sorting, favorites, recently viewed, product details, image preview, cart, and checkout.
- `admin.html` — authenticated administrator dashboard for products, stock, customer orders, shipping zones, review moderation, and sales analytics.
- `404.html` — branded not-found page for GitHub Pages.
- `.nojekyll` — keeps GitHub Pages from applying Jekyll processing.

## Store and order workflow

1. The storefront reads active products from Supabase `public.products`.
2. Customers add products to the cart and submit their name, phone, a configured delivery city, and delivery address. Checkout shows the subtotal, delivery fee, and final total.
3. Checkout creates an order in Supabase and then opens WhatsApp with the order reference and customer/order summary.
4. Payment is currently **Cash on Delivery**. Online card payments are not enabled.
5. New orders appear in the admin dashboard. The administrator can move an order through the allowed states: new → confirmed → shipped → delivered, or cancel it where permitted.
6. Tracked stock is deducted atomically when an order is confirmed and restored when a confirmed order is cancelled. Orders cannot be confirmed when available stock is insufficient. A product with a null stock value is treated as untracked.

Order prices and item snapshots are rebuilt server-side from the active product catalog when an order is inserted. The delivery fee is looked up server-side from the active matching row in `public.shipping_zones`; the final order total is subtotal plus delivery fee. Client-submitted prices, totals, delivery fee, status, payment method, and admin notes are not trusted.

## Shipping, tracking, reviews, and analytics

- Configure supported cities and their MAD delivery fees in **Admin → Zones et frais de livraison** before accepting checkout orders. The storefront only offers active zones; no shipping prices are assumed or seeded.
- Customers can track an order using its reference and the checkout phone number. The tracking RPC returns only order status, city, totals, and item names/quantities; it does not expose the delivery address or phone.
- Customers can submit one review per product/order only after the order is marked delivered. Reviews remain unpublished until an administrator approves them in **Admin → Avis clients**.
- The dashboard includes order counts, new orders awaiting action, delivered revenue, six-month delivered-sales bars, order-status counts, shipping-zone management, and review moderation.

## Data and access control

- Product catalog: Supabase `public.products`.
- Customer orders: Supabase `public.orders`.
- The public storefront uses only the Supabase publishable key.
- The admin dashboard uses Supabase Auth and checks the configured administrator identity; database row-level security independently restricts administrator operations.
- Public visitors can read active products, active shipping zones, and approved reviews, and submit new Cash on Delivery orders. They cannot read customer orders or update order status. Customer tracking and review submission use narrowly scoped database functions with order-reference and phone verification.
- Keep row-level security enabled on all exposed tables.
- Never put a Supabase service-role key or secret key in either HTML file or any public repository.
- Product image fields must contain direct, publicly accessible image URLs, not Google Drive/Photos sharing-page URLs.

## Maintenance and testing

- Test storefront and admin changes on mobile and desktop after publishing.
- Verify the complete checkout and order-status workflow with test data before accepting real customer orders.
- GitHub Pages may take a short time to publish each commit.
- Keep Supabase security and performance advisors clear. The current project audit still reports that leaked-password protection is disabled; enable it in the Supabase Auth security settings.

## Brand identity

Maintain the VELTARO visual system: near-black backgrounds, dark burgundy `#800020`, and warm gold accents.

## Admin inventory update (December 2026)

- Product management now includes a stock-state filter: available, low stock (1–5), out of stock, or untracked.
- The inventory export creates a CSV row for each color variant, including its own stock quantity and image URLs, so variant stock can be reviewed independently.
- The single-image upload validation now matches the 10 MB limit displayed in the admin form.
- Automated checks cover the stock filter, variant-aware inventory export, and upload-size consistency.

## Release candidate

See [`docs/RELEASE-CANDIDATE-2026-12-09.md`](docs/RELEASE-CANDIDATE-2026-12-09.md) for the owner deployment gate, safe staging sequence, production blockers, and rollback notes. A green repository test suite is not proof of production readiness.
