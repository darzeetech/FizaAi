# Fiza AI QA — demand-driven Explore and Shop pagination (Phase 1)

## Impact analysis
- QA-only branch based on main plus the currently tested QA integration head; do not change app.fizaai.com or Storefront repo.
- Explore fetches first 10 merchants and requests the next page only after real scroll or an explicit fallback button. Removes idle next-page prefetch to avoid unnecessary network, reviews-batch, and image requests. Uses document root for desktop and nested feed root for mobile with 120px proximity. Keeps existing scroll restoration.
- Business Shop fetches 24 published Collective items per page and uses IntersectionObserver near end (160px), gated by actual wheel/touch activity, plus explicit fallback. A ref blocks duplicate in-flight page requests; existing deduplication, error and retry handling remain.
- Collective Shop already auto-pages 24 published Shop posts; current source has an independent observer and manual fallback. It is not changed by this feature except regression validation.
- Search and category/price sort still have inherited limitations: some filters apply to loaded cards; this feature does **not** claim global server-side filtering. Follow-up public API work must apply filters before pagination.
- Public channel restrictions remain COLLECTIVE; no POS/internal-only items exposed.
- **Database schema/migrations:** NONE.

## Developer function references and logging
- `MarketplaceExplore` load-more observer and desktop/mobile scroll listeners: attach to correct scroll root and require scroll before loading.
- `aifiza.fetchPortfolios`: remove eager one-page-ahead idle fetch; use the existing `onLoadMore` server pagination request.
- `FizaBusinessShop.loadMore`: stable callback, in-flight guard, stale query key, IntersectionObserver and manual fallback.
- No new PII logging. Network requests can be inspected by endpoint + page parameter; never log tokens, phone numbers, order IDs or image content to console.

## Reports and tests
- Source audit: Explore used a 900px threshold AND idle prefetch, resulting in apparently eager multi-page fetch. Per-business Shop required a manual Load More button despite API pagination. Collective Shop already had a guarded scroll sentinel.
- Pending CI: TypeScript, scoped Prettier, targeted catalog tests, QA build.
- Pending QA: Chrome desktop wheel/trackpad, Android Chrome & installed PWA, scroll while filters/search active, return from business/item, a directory with 100+ businesses, a Shop with 50+ published items, duplicate/stale paging, and empty/error states.
- Verify browser Network shows first page only on initial Explore mount and additional pages only after scrolling. Test no calls after lastPage.
- Rollback: revert scoped frontend changes/redeploy previous QA SHA; no database rollback.
