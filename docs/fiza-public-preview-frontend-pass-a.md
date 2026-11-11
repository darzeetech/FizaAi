# Fiza published Collective previews — latest Fiza integration

## Impact analysis

This carries the isolated CDN consumer from PR #65 into the latest main-derived Fiza approval feature branch, without importing older Collective components. It adds optional `thumbnailUrls` (480px) and `displayUrls` (960px) to AI Collective and Favorites cards. Browser `srcSet` selects responsive JPEG derivatives only when the backend returns an exact publication-gated preview route; original `images` remain the fallback and source of truth for sharing, pagination, and private Studio workflows.

The current Collective card already uses a viewport observer, preloading, `GlassMediaLoader`, and image-ready state; this integration retains them, preloads the next authorized preview where supplied, and falls back to the original URL if a preview fails. No changes to payment, checkout, approval, reviews, Spotlight, private Studio media or external signed URLs.

## Security and storage/schema impact

`resolvePublishedPreviewUrl` only accepts a relative `/fiza/collective/public-preview/{feedId}/{index}/{480|960}.jpg` path and an HTTPS backend base. Never synthesize CDN paths from original S3 URLs. Publication authorization, derivative object cleanup, and CDN cache TTL are backend responsibilities documented in Shankh PR #498. No frontend database schema changes, new API writes, migrations or S3 objects.

## Function references and developer logs

- `resolvePublishedPreviewUrl` in `src/pages/Fizaai/publicPreviewUrl.ts`: strict path allowlist.
- `CollectiveCard` in `src/pages/Fizaai/CollectiveCard.tsx`: responsive source, viewport image-preload, fallback, and loading state.
- `Favourites/CollectiveCard`: preview source and fallback for saved designs.
- `VersionDataa` and `FavouriteItem` in `aifiza.tsx`: additive optional response fields.
- Safe frontend warning: `[Fiza CDN] preview unavailable; using original` reports only post ID/index, never signed URLs, S3 keys, or image content.

## Validation report and staging gate

The earlier frontend PR #65 completed its `publicPreviewUrl.test.ts` workflow successfully. This latest-branch port requires its own CI validation for `npm test -- --watchAll=false --runTestsByPath src/pages/Fizaai/publicPreviewUrl.test.ts`, a production-mode build, and Chrome testing of scrolling, image fallback and Favorites. No command was executed locally by this GitHub-only change. Do not claim live CDN delivery from a URL field alone.

Backend PR #498 already has green focused CDN CI but remains draft and opt-in OFF. Do not enable `FIZA_PUBLISHED_PREVIEW_ENABLED` or publicly expose derivative images until the security owner approves CloudFront cache invalidation/revocation, IAM policy, anonymous limits, and authorization on staging. Test both a current published gallery and a revoked/unpublished post. Verify 302 no-store redirect, 480/960 image byte sizes, `x-cache`, and that private Studio content is never public.

## Public portfolio and Favorites completion pass — November 10, 2026

**Impact analysis:** The existing published Collective card now routes unsigned public `darzee.portfolio.stage` S3 object URLs through the already configured `/stage/portfolio/*` CloudFront behavior. The Favorites outfit grid, first-batch preload, next-batch warm-up, and full-screen viewer now prefer backend-provided 480/960 published preview paths; public Darzee portfolio S3 originals are converted to CDN URLs where they match the exact allowed staging bucket. Fallback retains the original image if the CDN request fails. The Explore business/portfolio view (`Lookbook.tsx`) and Favorite Designer portfolio view (`Favourites/portfoliofavourite.tsx`) similarly use the existing public portfolio route for eligible covers, thumbnails, galleries and profile images. No server APIs, checkout, subscriptions, Studio/version-history, or review/video access rules changed.

**Security boundaries:** `resolvePublicPortfolioCdnUrl` accepts only two exact HTTPS origin forms from `darzee.portfolio.stage` in us-east-1. It rejects queries, fragments, non-HTTPS, path traversal and all other buckets including Fiza private versioning and signed review/video media. Published Fiza preview paths continue to be validated by `resolvePublishedPreviewUrl` and the backend's live publication checks. Do not transform arbitrary presigned URLs, profile paths from other S3 buckets, or private Studio version URLs. The source bucket's existing public policy is a separate AWS remediation; this frontend pass does not solve it.

**Functions and developer logs:** `favouriteMediaUrl` chooses the authorized public preview, eligible portfolio CDN URL or original; `GlassFeedImage` handles preview failures. `resolvePublicPortfolioCdnUrl`, `publicPortfolioImageSrc` and `fallbackPublicPortfolioImage` constrain the public bucket and provide fallback. Console warnings `[Fiza CDN] favourite preview unavailable; using original` and `[Fiza CDN] public portfolio image unavailable; using original` contain no signed URLs or personal information. Existing `[Fiza CDN] preview unavailable; using original` remains in Collective cards.

**Validation:** Added `publicPortfolioCdn.test.ts` for approved staging URLs and rejected signed/private/untrusted inputs. The existing `publicPreviewUrl.test.ts` covers authorized backend public-preview paths. Run the focused Jest tests and frontend TypeScript compile on the resulting commit, and manually inspect Network for a published design and Brought-to-Life portfolio image in Collective, Favorites and Explore. The CDN should serve existing public portfolio objects while Studio originals and review videos keep their original access model. This pass does not assert live smoke-test success or unrelated CRA lint cleanliness.

**Database:** No database schema changes or migrations.
