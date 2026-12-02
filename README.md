# VELTARO WATCHES

A lightweight luxury-watch storefront built with HTML, CSS, vanilla JavaScript, Supabase, and GitHub Pages.

## Live website

- Storefront: https://anaselati.github.io/VELTARO-WATCHES/
- Admin dashboard: https://anaselati.github.io/VELTARO-WATCHES/admin.html

## Project structure

- `index.html` — public storefront, product discovery, gender and category filters, search, sorting, favorites, recently viewed, product details, image preview, cart, and checkout.
- `admin.html` — authenticated administrator dashboard for products, stock, and customer orders.
- `404.html` — branded not-found page for GitHub Pages.
- `.nojekyll` — keeps GitHub Pages from applying Jekyll processing.

## Store and order workflow

1. The storefront reads active products from Supabase `public.products`.
2. Customers add products to the cart and submit their name, phone, city, and delivery address.
3. Checkout creates an order in Supabase and then opens WhatsApp with the order reference and customer/order summary.
4. Payment is currently **Cash on Delivery**. Online card payments are not enabled.
5. New orders appear in the admin dashboard. The administrator can move an order through the allowed states: new → confirmed → shipped → delivered, or cancel it where permitted.
6. Tracked stock is deducted atomically when an order is confirmed and restored when a confirmed order is cancelled. Orders cannot be confirmed when available stock is insufficient. A product with a null stock value is treated as untracked.

Order prices and item snapshots are rebuilt server-side from the active product catalog when an order is inserted. Client-submitted prices, totals, status, payment method, and admin notes are not trusted.

## Data and access control

- Product catalog: Supabase `public.products`.
- Customer orders: Supabase `public.orders`.
- The public storefront uses only the Supabase publishable key.
- The admin dashboard uses Supabase Auth and checks the configured administrator identity; database row-level security independently restricts administrator operations.
- Public visitors can read active products and submit new Cash on Delivery orders. They cannot read customer orders or update order status.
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
