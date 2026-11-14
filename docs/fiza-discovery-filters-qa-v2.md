# Fiza AI Studio, Explore and Shop — QA test matrix

## Impact analysis
- Coordinates read-only public service search and progressive business/catalog filtering on the QA branch.
- Studio global service index is inherited from the parent QA branch; this PR adds results scrolling, inline refinement and a higher bounded auto-page limit.
- Explore location filters are partial and progressively load up to eight business pages. Business Shop local category/type/price filters progressively load up to eight catalog pages. These are not server-wide filter claims.
- Collective Shop global item-type/currency/price controls remain gated until backend draft PR #584 is deployed to staging.

## Validation and manual QA
- CI workflow: TypeScript, targeted Studio/Explore/Shop Jest tests and CRA build. Confirm status in GitHub Actions.
- Studio: mens suit, 3-piece men's suit, wedding gown, sofa; inspect Matching versus Related, city and budget, scroll to results, Load more, no auto merchant guessing.
- Explore: partial city/country, Men/Women, verified rating filters, paging and empty results; counts must identify loaded profiles.
- Business Shop: search, Products/Services, category retention, price range and sorting; inspect page loading, invalid range and clear filters.
- Collective Shop: verify existing search; do not activate advanced controls until backend staging contract is validated.
- Audit: Collective design search and Favorites saved-designer search still match loaded items only; backend-wide search/filter changes need a separate API contract.

## Developer references and logs
- FIZA_STUDIO_GLOBAL_SEARCH_PAGE, FIZA_EXPLORE_FILTER_PAGE, FIZA_BUSINESS_SHOP_FILTER_PAGE report counts and page numbers only, no user query or private identity.
- See Studio, Explore and Shop feature-specific v2 docs for function-level changes.

## Database/schema impact
None in this frontend PR. Backend Shop filters PR #584 is read-only and has no migration.