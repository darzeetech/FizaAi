# Fiza AI Studio — results UX on global public service index (QA v2)

## Impact analysis
- Builds on the global public service-name search added by the QA parent branch (not a duplicate endpoint/client).
- Studio scrolls to the result section after the first search response; inline search/category/city/budget fields let customers refine and explicitly Update results.
- Global service-name searches may progressively inspect up to eight pages (24 public index hits each) when too few relevant services are returned, with manual Load more for further pages.
- Other businesses are collapsed when matching/related services exist. Partial merchant-name suggestions always require explicit selection.
- Existing global index, grouped fallback, category, gender, piece-count, alteration and budget safeguards remain intact.

## Developer functions and logs
- BusinessDiscovery uses existing discoveryServiceSearchTerms and loadGlobalStudioServicePage. FIZA_STUDIO_GLOBAL_SEARCH_PAGE logs page and aggregate counts only.
- studioBusinessSearch.resolveBusinessChoice: explicit choice required for partial matches.

## Validation
- Added regression test for single partial business match. Existing global-search tests from parent QA branch retained.
- Pending TypeScript, Jest, CRA build, endpoint staging validation and real-device scrolling/filtering/pagination QA.

## Database/schema impact
None. No migrations, backend writes or new database columns.