# VELTARO WATCHES — Release Candidate 1

Prepared: 2026-12-09  
Base: `VELTARO-WATCHES-FINAL-QA.zip`  
Release state: **READY FOR OWNER REVIEW — NOT DEPLOYED**

## What this package confirms

- The repository test suite was executed from this package with `node --test tests/*.test.cjs`.
- Result: **48 passed, 0 failed, 0 skipped**.
- The suite checks HTML/inline-JavaScript integrity, admin regression guards, storefront translations, product galleries, inventory tooling, checkout/WhatsApp handoff logic, customer-public endpoint guards, and performance-related markup.
- The GitHub Actions workflow runs the same Node test command on pushes and pull requests.

These checks are automated repository checks. They are not a live browser test, penetration test, legal approval, or proof that the deployed Supabase project and WhatsApp workflow are configured correctly.

## Changes in this release-preparation pass

- Renamed the CI job so its name reflects the complete repository test suite, not only translations.
- Restricted the workflow's default GitHub token permissions to read-only repository contents.
- Added workflow concurrency so superseded runs for the same branch/PR do not waste runner time.
- Added this owner-facing release gate and deployment checklist.

## Safe deployment sequence

1. Keep the current live deployment unchanged while reviewing this archive.
2. Extract the project and inspect the changed files; do not upload the ZIP itself as the website.
3. Commit the project files to the intended repository's `main` branch (or use a reviewed pull request).
4. Wait for the GitHub Actions workflow to finish successfully.
5. Confirm GitHub Pages is configured to publish the intended branch/folder.
6. Open the public storefront and `/admin.html` on desktop and iPhone Safari.
7. Sign in to the admin dashboard and verify the authenticated layout and key controls.
8. Use a separate Supabase staging project for a complete order test: create order, check admin visibility, confirm/cancel order, verify stock movement, verify tracking privacy, and check the WhatsApp handoff.
9. Only after staging passes, schedule a controlled production smoke test that does not use real customer data and that can be safely reversed.

## Production blockers — do not mark launch-ready until resolved

- Enable Supabase Auth leaked-password protection.
- Verify the actual administrator allowlist, MFA/recovery, and least-privilege access.
- Confirm migrations and the `customer-public` Edge Function are deployed to the intended Supabase project.
- Demonstrate a backup restore, not just that backups are enabled.
- Test the signed-in admin dashboard at a real iPhone Safari viewport.
- Confirm delivery cities, delivery fees, courier coverage/timing, returns address/process, customer-service contact, and order notification procedure.
- Complete seller identity, consumer disclosures, privacy/CNDP and cross-border transfer review with the appropriate Moroccan professional/authority before collecting live customer data.
- Keep Cash on Delivery as the only advertised payment method until a card-payment provider is actually integrated and tested.
- Confirm product authenticity claims and rights to use every product image/brand asset.

## Release rollback

- Keep the previously published commit/tag available.
- If a new deployment causes a storefront/admin regression, revert the deployment commit and wait for Pages to republish the previous state.
- Do not roll back database migrations blindly. Use a reviewed forward-fix or a tested migration rollback plan, and preserve database backups.

## Owner sign-off record

- [ ] GitHub Actions green on the exact commit being released.
- [ ] Public storefront checked on desktop and iPhone.
- [ ] Signed-in admin checked on desktop and iPhone.
- [ ] Staging order lifecycle and WhatsApp handoff passed.
- [ ] Supabase Auth and database security checks completed.
- [ ] Backup restore demonstrated.
- [ ] Delivery, returns, seller, privacy and legal disclosures confirmed.
- [ ] Owner explicitly approves production deployment.

**No production deployment, database write, order placement, or customer-data test was performed while preparing this release candidate.**
