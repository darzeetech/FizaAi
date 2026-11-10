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
