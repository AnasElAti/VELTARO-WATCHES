# VELTARO WATCHES

A lightweight luxury-watch storefront built with HTML, CSS, vanilla JavaScript, Supabase, and GitHub Pages.

## Live website

- Storefront: https://anaselati.github.io/VELTARO-WATCHES/
- Admin dashboard: https://anaselati.github.io/VELTARO-WATCHES/admin.html

## Project structure

- `index.html` — public storefront, product discovery, filters, favorites, recently viewed, product details, cart, and WhatsApp ordering.
- `admin.html` — authenticated product-management dashboard.
- `404.html` — branded not-found page for GitHub Pages.
- `.nojekyll` — keeps GitHub Pages from applying Jekyll processing.

## Data and services

Product catalog data is stored in Supabase `public.products`. The storefront reads active products using the public publishable key. The admin dashboard uses Supabase Auth and verifies the configured administrator account in addition to the database's row-level security policies.

The public website currently sends order requests to WhatsApp. It does not process card payments or store customer checkout details in a dedicated order-management system.

## Safe maintenance notes

- Never put a Supabase service-role key or secret key in either HTML file.
- Keep row-level security enabled on exposed tables. Public visitors should only be able to read active products; write permissions must remain restricted to the administrator.
- Product image fields must contain direct, publicly accessible image URLs (not Google Drive/Photos sharing-page URLs).
- Test storefront and admin changes on mobile and desktop after publishing.
- GitHub Pages may take a short time to publish each commit.

## Brand identity

Maintain the VELTARO visual system: near-black backgrounds, dark burgundy `#800020`, and warm gold accents.
