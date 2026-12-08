# Fiza image delivery performance — December 8, 2026

## Impact analysis

Originally based on da6dc05c; now reconciled onto main 7861347 after PR #106. Preserve current main formatting, commerce and Darzee Preferred UI. QA deployment only; normal main integrations may trigger existing Git deployments. Explore prefers backend-issued cover and avatar preview fields for the matching portfolio and kind, uses existing image fallback only after actual failure, removes initial batch reveal gate and speculative next-card image preload. First two cards are eager, remaining cards lazy. Collective retains responsive 480/960 optimized preview selection and existing original-image fallback and detail/share behavior; remove speculative gallery-image prefetch, reduce near-viewport margin. No checkout, payments, ratings, or feed pagination changes. Legacy backend continues working with original URLs.

## Database schema impact

None. Backend dependency: shankh PR #976, docs/fiza-image-delivery-performance-20261208.md. AWS permissions, production source bucket and derivative retention must be verified before backend opt-in. No source ACL change. No infrastructure or data mutation from frontend.

## Validation and developer diagnostics

Baseline user-provided browser network logs: cumulative 63 MB Collective and 66.8 MB Explore with Preserve log/Disable cache; PNGs 1.4–2.2 MB, cached cover 928 KB. New resolver only accepts current backend public preview routes for the corresponding ID and kind. Test invalid domain/path/query/ID, fallback, legacy response, page navigation, scroll restoration, publication and full-size detail. Run TypeScript, focused tests, scoped Prettier and production build; browser Network with fresh log per route, same viewport/dataset, compare first visible media, transferred bytes, duplicate requests, 200/302/404/503 and image quality. Targets are not measured yet. Existing [Fiza CDN] diagnostics retained; no original media URL or customer info added to logs. Original commit 5a6706bf passed GitHub Actions 47998506603 (TypeScript, scoped Prettier, focused tests and build). Re-run validation on the reconciled branch; runtime and browser results are not yet measured. Developer references: MarketplaceExplore, SmoothBusinessImage, CollectiveCard, resolvePublicDirectoryCardPreview, Lookbook Portfolio DTO.

Rollback: revert this scoped commit or redeploy existing QA revision. Do not change production alias. No DB rollback.
