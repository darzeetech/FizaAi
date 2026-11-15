# Fiza AI QA Shop page contract and notification fetch coalescing

## Impact analysis
The published Shop API supplies `lastPage`, not `isLastPage`. Previously the missing `isLastPage` defaulted to `true` and disabled both automatic paging and the manual Load more Shop items button. `publishedHasMorePages` now accepts both contracts, including nested data envelopes and `totalPages` fallback. Existing 24-per-page server paging, filters, item order, deduplication and request guards are unchanged.

The Fiza AI notifications panel previously read `customer/marketplace-notifications?page=0&size=50` immediately, every 30 seconds, and separately on focus and visibility events. Now one shared provider polls at most once per minute on background/focus/timer refreshes, coalescing duplicate events; explicit user Refresh bypasses the cooldown. A non-test foreground FCM message dispatches an event that immediately refreshes the same provider; this does not send or create test notifications. The bell, existing notification history, sound controls and background push worker remain.

## Function references and developer logs
- `CollectiveCatalogPosts.loadPublished` uses `publishedHasMorePages`, logs `FIZA_SHOP_PAGE_LOADED` (page, returned count, hasMore only) on `qa.fizaai.com`.
- `MarketplaceInboxProvider.refresh` and `shouldPollMarketplaceInbox` coordinate in-flight requests, one-minute periodic/focus cooldown, and explicit/push bypass. QA logs `FIZA_INBOX_FETCH` with source only.
- `MarketplaceNotificationPanel` explicitly requests a forced refresh only on button click.
- `FizaWebPushOptIn` dispatches `fiza:marketplace-notification-received` only for actual foreground push messages. No test send endpoints or synthetic pushes.
- Logs intentionally exclude tokens, personal details, notification bodies and phone numbers.

## Data and deployment
**No database schema changes or migrations. No backend changes.** Fiza AI Tokens, Darzee Credits, checkout, iOS and production untouched. Frontend branch created from `main`, integrated the currently deployed QA tree, and targets the Fiza QA integration branch.

## Validation
New Jest regression tests cover Spring `lastPage`, legacy `isLastPage`, and 48-page counts. Existing inbox Jest tests extended with duplicate-fetch cooldown checks. Run Prettier, TypeScript, unit tests and Vercel preview build before QA alias update. Verify Network requests for `catalog_feed?pageNo=0` and `pageNo=1`, visible Load more button, no duplicate item IDs, no burst of notification reads on focus. Repeated per-card rating requests are a separate existing performance issue, not modified here.
