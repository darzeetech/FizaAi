# Fiza merchant-shop server filters — PERF-07C

## Impact analysis
- Based on latest Fiza main. Build-time REACT_APP_FIZA_SHOP_SERVER_FILTERS_ENABLED=true is opt-in; absent/false uses existing local filtering, listed-price sorting and bounded local prefetch. Demo fixtures remain local. Enable only after backend #1123 and #1132 are validated and deployed to the same API environment; older APIs may silently ignore parameters.
- Merchant Shop only: existing anonymous username-scoped COLLECTIVE public catalogue endpoint; type, exact category name and inclusive displayed starting-price bounds applied server-side before count/pagination. Debounce price changes 250ms; invalid input blocks server queries. Query generation rejects stale initial/page results, resets loading-more lock on new query; every later page retains identical filters.
- Single-kind sorting uses server order; mixed All uses local sorting of loaded matching rows because independent product/service pages cannot guarantee globally sorted order. Explain limitation in UI. No extra filter-driven prefetch in server mode; user scroll and explicit Load More still work. Category choices discovered earlier in this merchant session remain available, but there is no complete category metadata endpoint: unvisited categories may not be discoverable until their page is loaded.
- No changes to global Collective feed, checkout prices, exact variants, customization, cart, business directory, navigation, authentication or AI. No schema changes, migrations, dependencies or environment-file edits. Existing no-store public fetch retained. Feature flag off is rollback, or revert commit.

## Developer references
- FizaBusinessShop: request-generation effect, rememberCategories, displayed, loadMore and filtered paging guard.
- shopServerFilters: buildShopCatalogPath, shopStartingPrice, validShopPriceRange.
- Existing FIZA_BUSINESS_SHOP_FILTER_PAGE diagnostic applies to legacy mode only. No customer information, raw URLs or price values added to logs.

## Validation
- New request-contract, price parity and mixed-sort unit coverage; dedicated no-deploy workflow checks Prettier, TypeScript, regression tests and production build. Results pending.
- Backend #1132 previously passed 39/40 tests; PostgreSQL fixture expected the reverse of the returned alphabetical order for Shirt%/Shirt plain. Corrected only the fixture in 1e921245; CI pending. This is not proof of full backend readiness.
- Required QA: flag off/on against matching API, slow responses, rapid type/filter changes, zero/missing/decimal prices, empty results, pagination, category choices, mixed sorting label, demo mode, business switching and checkout smoke. No measured latency claim; measure requests/bytes and LCP on actual QA. Existing deployed URLs remain unchanged; no explicit deploy requested.

## Darzee-owned repository port
- Ported from Nitish0604/Darzee-Fizaai #122 onto darzeetech/FizaAi main c741b95. All touched base blobs match. Backend #1132 passed 40/40; frontend target CI pending. Flag remains off by default; no deployment or schema changes.

## Currency label regression fixture
- Darzee-owned Shop CI (49921877548) passed Prettier, TypeScript and all new filter tests; existing USD label assertion expected no cents, contrary to the unchanged Intl currency formatter. Align the two USD assertions with `$100.00` and `$450.00`. This test-only correction is shared by the Shop and deduplication branches; runtime pricing is untouched. Revalidation pending.
