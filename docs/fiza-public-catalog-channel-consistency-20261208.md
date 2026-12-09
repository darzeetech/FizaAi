# Fiza public catalog channel consistency — December 8, 2026

## Impact analysis
Fiza Business Shop and Collective item sheets already select COLLECTIVE. The cover fallback, linked review price, public Business Studio discovery, service link, product/measurement/option readers still used the shared builder's default STOREFRONT. Use COLLECTIVE explicitly on those public reads; leave shared defaults, Storefront repo, private AI approval flows, order writes and checkout unchanged. This is independent of backend SQLSTATE 25006 fix PR #987 and does not populate an empty catalog_feed. No mock catalog or cross-channel fallback is introduced.

## Database schema impact
None. No database, runtime configuration or environment changes.

## Verification and developer references
reviewCatalogPrice.test.ts validates product and service routes; existing paths.test.ts, usePublicBusinessStudioService.test.ts cover path contracts and service validation. Run TypeScript, focused tests, scoped Prettier and production build via isolated CI. Browser QA pending: verify Business Shop missing-image fallback, Collective All/Shop/Reviews, linked AI/Brought to Life service, Studio product/material and service selection, piece options, Favorites and checkout preflight. A Collective-only item should be readable and a Storefront-only item should remain absent. Existing FizaCatalogCover and publicCommerceRead error behavior retained; no new personal data or request token logging. Rollback by reverting PR.

## Initial CI results

Run 48148098087 passed TypeScript and scoped Prettier, with 20/21 focused tests passing. Both channel path and review-price suites passed. The pre-existing Business Studio fixture expected zero decimal places while current merchantMoney (unchanged by this PR) uses Intl currency defaults of two decimals for INR. Align only that fixture to the existing formatter; no pricing behavior change. Re-run CI; production build was skipped on the failed run.

## Integration revalidation — December 9, 2026

Rebased the single feature commit onto main after tracking CI fix #108 merged. Prior focused tests passed, but strict build failed on pre-existing tracking formatting. Fresh CI required before merge. No schema or runtime configuration changes.
