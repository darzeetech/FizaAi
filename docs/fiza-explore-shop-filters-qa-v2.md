# Fiza AI — Explore filters (QA v2)

## Impact analysis
- Country/city filters accept partial free-text values, even when not among the first loaded business cards; datalist suggestions are optional.
- With active filters, Explore progressively loads up to eight directory pages when fewer than eight businesses match, then retains manual Load more.
- Result counts explicitly say loaded; portfolio/fetch-all does not support server-side country/city/gender/review filters. No claim of global filtering.

## Developer functions and logs
- matchesExploreLocation: case-insensitive partial city/country matching.
- MarketplaceExplore FIZA_EXPLORE_FILTER_PAGE: logs page, loaded and visible counts only; no user input.

## Validation
- Added unit tests for partial city/country matching; pending TypeScript, Jest, build and real-device pagination QA.

## Database/schema impact
None. No backend writes or migrations.