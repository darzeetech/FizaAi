# Fiza AI QA — delivered-order token prompts and Shop paging/filter improvements

## Impact analysis
- **My Orders list:** Shows a neutral reward prompt when the *server-verified* order summary confirms at least one delivered purchased item. Delivered badge from the new backend item-derived summary takes precedence over legacy merchant order Accepted. No claims for undelivered/unknown items. Token rewards are conditional on an eligible verified item review and qualifying media.
- **Selected order:** Shows the photo/video reward opportunity when any purchased item has saved `Delivered` status. Each delivered item's own review button also shows the incentive. The overall ORDER review still does not earn item media tokens.
- **Item review popup:** Explains 5 Fiza AI Tokens for qualifying photo uploads and max 10 total when a qualifying video is uploaded, no matter how many uploads or edits. Displays previously earned tokens and remaining cap; never mints credits in the UI. The backend verified wallet and single-review reward ledger remain authoritative.
- **Collective Shop:** Adds server-backed filters for product/service, currency, minimum and maximum price, and newest/popular/price sorting; these apply *before pagination*. Cross-currency price comparison is prevented. Missing authoritative item category/location fields will be a separate Phase 3 search/metadata effort.
- **Infinite scroll:** Corrects the desktop-vs-nested-scroll observer root in Collective Shop. A visible manual `Load more Shop items` button is always shown when a next page exists. Business Shop also arms automatic loading when the actual page ancestor scrolls. Bounded backend page size stays 24 and existing public Collective channel visibility is respected.
- No checkout/payment, FCM, Darzee POS, Darzee Credits or production `app.fizaai.com` changes. **Database schema/migrations: NONE** for this frontend feature.

## Functions, logs and tests
- `FizaOrdersPanel` + `FizaOrderDetailsContent` + `FizaOrderReviewSheet` — token copy only for eligible delivered items. Existing saved review lookup prevents treating older reviews as new.
- `CollectiveCatalogPosts.loadPublished` — public Shop filtered queries, query/filters reset pagination, stale-request guard; automatic observer tracks the actually scrolling element or window.
- `FizaBusinessShop` — capture actual nested pane scroll event to arm observer without eager page draining.
- No new sensitive client logs. `FIZA_COLLECTIVE_PUBLIC_SHOP_SEARCH` server aggregate log is the developer marker. Use Network tab to check requests by pageNo and result counts.
- **Pending CI:** Prettier, TypeScript, order status regressions, Shop tests and bundle build. **Pending actual QA:** Delivered item in legacy Accepted order, partial delivery, re-review at max 10 tokens, desktop/mobile installed PWA scroll, Shop filter counts and 24-row pagination, price sort with same currency, hidden unpublished items, no duplicate pages.
- Rollback: Restore previous QA frontend SHA and corresponding backend change. No schema rollback.
