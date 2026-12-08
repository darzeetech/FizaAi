# Fiza AI Phase 1 — batched Shop catalog ratings + incremental Explore ratings

## Impact analysis
- **Collective → Shop:** once each 24-item published page arrives, make **one** anonymous bounded catalog-rating request for previously unseen catalog IDs. Only render the shared verified-rating component once a batch rating is known; do not start individual rating requests during batch loading. An unavailable batch API (including staging 404) or an omitted/invalid item summary falls back to the previous per-item rating read for that item only. One-page-at-a-time Shop scrolling, category filters, Fiza AI Token rewards, verified review details and item checkout remain untouched.
- **Explore:** reuse already-loaded business rating summaries as further business pages arrive. The *existing* business-rating batch API remains unchanged and now reads only newly visible merchant usernames; cached cards retain their rating during pagination. Revalidate after 90 seconds or a real `fiza:reviews-updated` event.
- **Shared UX:** do not claim an unrated item while its rating is still loading; show “Loading verified rating…” until a batch or fallback completes.

## Functions, diagnostics and developer logs
- `batchCatalogRatings.loadBatchedCatalogRatings`: accepts bounded 24-key pages; joins identical in-flight batches and uses a per-key 90-second TTL for **public summaries only**. Suppresses technical fetch errors by returning explicit `fallbackKeys`, never fake zero ratings.
- `CollectiveCatalogPosts`: builds stable `username:type:id` keys from existing catalog rows, invokes one batch for new rows, and reuses `PublicCommerceReviews` for display/details. Listeners invalidate only the affected merchant on `fiza:reviews-updated`.
- `MarketplaceExplore`, `incrementalBusinessRatings`: limit Explore business-rating batch requests to missing/expired usernames, merge successes, invalidate on review updates, and keep already-known card ratings visible.
- Existing `FIZA_SHOP_PAGE_LOADED` and `FIZA_INBOX_FETCH` QA logs remain the place to inspect pagination/polling. Observe `/customer/commerce/reviews/catalog/ratings` in browser Network; do **not** log customer identities, bearer tokens, private review records, images or phone numbers.

## Backend dependency and schema impact
Frontend's new optional read is `GET /customer/commerce/reviews/catalog/ratings?items=username%3Aproduct%3A12,username%3Aservice%3A34`. See backend PR #559 on `canary_v1`. Until it is merged and staged, Shop gracefully reuses the existing single-item rating endpoint. The backend aggregates approved verified catalog reviews and historical measurement-revision service reviews using grouped queries. **No database schema changes, migrations, or new indexes** are included in Phase 1.

## Test / rollout report
- Added Jest tests for: 24 catalog item ratings fetched with one batch request; a subsequent page requesting only missing item keys; missing/invalid response fallbacks; caching; Explore incremental/expired summary behavior.
- Required before QA alias deployment: scoped Prettier, `tsc --noEmit`, the new Jest tests and existing Collective/Explore regressions, browser Network counts, and the backend Spring context/JPQL test plus per-item parity verification.
- Preserve `https://qa.fizaai.com` as permanent QA URL and do **not** affect `https://app.fizaai.com`. Never merge backend #555 or trigger synthetic push notifications.
