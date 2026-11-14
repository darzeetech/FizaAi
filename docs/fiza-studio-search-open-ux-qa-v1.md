# Fiza AI Studio — open sections, partial business lookup and search UX (QA)

## Impact analysis
- Studio's "Already know a business" section is always open. It accepts partial business name, public username (including pasted @handle), or matching city and shows up to 12 public directory suggestions inline; the user selects the exact eligible username before public catalog resolution. Ambiguous partial matches are never guessed and missing matches show quiet, inline text.
- The existing public `portfolio/fetch-all` search is used rather than private merchant/POS reads. Existing `portfolio/fetch-by-username` still validates the selected business and its public commerce availability. No new guessing of business IDs.
- `api.getRequest(..., {}, {silent:true})` suppresses automatic success/error snackbars only for routine public-search calls; authentication expiry/refresh handling and all other API calls retain existing behavior.
- Studio's additional filters, unmatched businesses, optional visual dimensions and public design-recipe sections remain expanded instead of collapsed by default.
- Item idea search now tolerates partial words and a bounded set of synonyms (e.g., gown/dress, trousers/pants, couch/sofa). It retains explicit category/gender/piece-count/alteration safeguards, and first uses a paginated global public-service index across all eligible maker profiles. If that backend endpoint is unavailable, it progressively scans up to four grouped business pages (32 businesses) before the manual Search more businesses action, rather than silently stopping at the first eight profiles. The browse-without-query path remains paginated.
- The Fiza AI mobile header no longer hides the shopping bag on Studio business result/free design screens or as the nested feed scrolls. Explore and Collective's existing scroll-hide behavior is unchanged. Cart functionality and item counts are unchanged.

## Functions, developer traces and API behavior
- `studioBusinessSearch.findPublicStudioBusinesses` and `resolveBusinessChoice`: normalized public directory search and no-guess selection; no private IDs or customer identity logged.
- `BusinessAIStudio.searchManualBusiness` and `findBusiness`: show quiet inline matches, require a selected public handle, open its real customer-safe catalog, and log `FIZA_STUDIO_BUSINESS_MATCHES` with aggregate count/hasMore only.
- `studioDiscovery.serviceRelevance`: explicit item-synonym/partial-word matching; existing category/price/audience checks still apply.
- `BusinessDiscovery`: paginated global public service index with grouped directory compatibility fallback, progressive 32-business fallback scan when fewer than six matching services are on the current page, manual further paging. Developer logs `FIZA_STUDIO_GLOBAL_SEARCH_PAGE` (global index) and `FIZA_STUDIO_SEARCH_PAGE` (fallback) includes page, number of businesses, relevant service count and hasMore, never query text, tokens or user identity.
- `aifiza` mobile header: always visible in Studio so `FizaHeaderCartButton` remains reachable, including checkout preview.
- `apiRequest.makeApiRequest`: optional silent GET flag, still preserves 401/session-expired warning and token handling.

## Validation
- Added tests for partial public business-name/username matching, ambiguous candidate selection, no-network short queries, silent API invocation, broad item synonyms, partial service matching and correct related-item classification.
- Targeted TypeScript, Jest, Prettier for new files, and CRA bundle in QA CI; confirm real mobile behavior on `qa.fizaai.com`.
- Manual QA: type "Ved", "Kajal" or "@kajal" in quick business lookup, select suggestion, search broad phrases such as "wedding gown" / "pant" / "sofa" and category/city/budget, inspect Search more businesses and confirm no lookup snackbar and always-visible bag.

## Database schema changes
**None.** No database migrations, backend writes or new database columns. Public directory, grouped service API, catalog and cart contracts remain unchanged.
