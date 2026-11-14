# Fiza AI — Business Shop local price filters (QA v2)

## Impact analysis
- Adds minimum/maximum listed starting-price filters to a business Shop, preserving category selection during paginated loads.
- Existing search stays server-scoped. Category, item type, price and sorting operate on loaded customer-safe pages only; bounded progressive loading checks up to eight pages when few results match.
- Unknown prices are not claimed to fit numeric bounds. Invalid ranges show inline errors. Cart/checkout and currency conversion unchanged.
- Collective global Shop filters remain feature-gated pending backend staging rollout.

## Developer functions and logs
- shopListedPrice/shopPriceInRange: starting-price bounds on loaded catalog records.
- FizaBusinessShop FIZA_BUSINESS_SHOP_FILTER_PAGE: page, loaded and visible counts only; no customer data.

## Validation
- Added price-range utility unit tests. Pending Jest, TypeScript, CRA build and QA on business Shops with multiple catalog pages.

## Database/schema impact
None. No backend writes or migrations.