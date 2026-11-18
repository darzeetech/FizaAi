# Fiza API optimization audit

Updated for `feature/fiza-v32-react-marketplace`.

## Current request policy

### Studio

- Coin balance: once when an authenticated session is detected, then again only
  after a successful image generation/edit or a successful coin purchase.
- Body colors, height/weight units, outfits, body types and stitch options:
  short-lived shared read cache, and they are not fetched while the user is in
  Explore/Collective/Favorites.
- Version history: **lazy**. It is not requested until the version-history drawer
  is opened.
- Reopening the drawer does not refetch unchanged history.
- Selecting an old version does not refetch coin balance or version history.

### Explore

- `portfolio/fetch-all` uses paginated requests only.
- Identical simultaneous page/search requests are de-duplicated.
- Location is displayed from portfolio data but no IP coordinates are sent for
  default discovery.
- Business profile neighbor prefetch was removed. Opening one business no longer
  silently requests the previous and next business profiles.

### Business profile

- Public profile, filters and portfolio-work reads are de-duplicated.
- Existing in-memory business caches are reused while navigating between
  businesses.
- Missing `tailor_id` does not fall back to a made-up id.
- Protected Darzee commerce routes are not called unless a future backend
  response explicitly marks the commerce block `customer_safe: true`.

### Collective / Favorites

- Feed pages use 10 items instead of 5 to reduce pagination calls.
- Identical simultaneous feed reads are de-duplicated.
- Loaded feed data stays in parent state while switching Fiza tabs.
- WhatsApp share links are generated only on user action and cached per card.
- Favorite-business search is client-side after one saved-business list read.

### Token purchase

- IP region lookup is lazy and shared.
- Coin plans are cached briefly per currency.
- Razorpay script loading is shared across repeated taps.
- Successful purchase refreshes balance in place instead of reloading the page
  and re-firing every startup request.

## Remaining backend-dependent inefficiency

### Version-history children

The current API requires:

1. one parent-version request, then
2. one child request for each parent that has children.

Frontend caching prevents unchanged child groups from being fetched repeatedly,
but the first drawer open can still be N+1.

**Backend improvement:** return children with the parent list, or expose one
batched endpoint for all children.

### Explore richness ranking

The default portfolio list does not reliably expose outfit/image counts, so the
frontend cannot globally sort businesses by portfolio richness without doing an
extra request per business.

**Backend improvement:** add `portfolioOutfitCount` / `portfolioImageCount`
to `portfolio/fetch-all`, or support server-side `sortBy=portfolioCount`.

### Native commerce

Username -> boutique identity plus customer-safe public catalog/configuration is
still **BLOCKED BY BACKEND**. Do not add browser merchant-token calls or hardcoded
boutique mappings to work around this.
