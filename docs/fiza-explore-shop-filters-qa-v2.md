# Fiza AI — Explore filters (QA v2)

## Impact analysis
- Country/city filters accept partial free-text values, even when not among the first loaded business cards; datalist suggestions are optional.
- With active filters **or a typed business-name/username search**, Explore progressively loads up to eight directory pages when fewer than eight businesses match, then retains manual Load more. Unfiltered Explore stays lazy-loaded.
- Result counts explicitly say loaded; portfolio/fetch-all does not support server-side country/city/gender/review filters. No claim of global filtering.

## Developer functions and logs
- matchesExploreLocation: case-insensitive partial city/country matching.
- exploreDirectoryPaging.shouldPrefetchExploreDirectoryPage: pure, testable predicate gating page fetches for search text or selected filters, with an eight-page cap and concurrency/dedup safeguards.
- MarketplaceExplore FIZA_EXPLORE_FILTER_PAGE: logs page, loaded and visible counts and an aggregate boolean for text-search activation; no search text or identity.

## Validation
- Added unit tests for partial city/country matching and query-only progressive search, filtered searches, no eager unfiltered fetches, page cap, final-page and duplicate-request guards.
- Staging: Shop-filter API contract and backend checks passed; QA UI previously user-verified. Frontend Vercel CRA build passed on the earlier commit; GitHub Actions runner failed before starting test steps and remains a separate CI infrastructure blocker.
- Pending this commit: TypeScript/Jest/CRA build, Vercel QA preview, interactive query-only Explore pagination on desktop and mobile.

## Database/schema impact
None. No backend writes or migrations. Business-created categories and tag taxonomy remain explicitly on hold.
