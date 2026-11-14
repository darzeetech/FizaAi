# Fiza AI Studio — global public service discovery and results UX (QA v2)

## Impact analysis
- Typed service search now uses the existing global public service-name index, with 24 candidates per page across eligible published businesses, rather than first 32 directory profiles.
- Legacy grouped catalog scan remains a bounded fallback for older staging backends and category-only browsing.
- Synonym terms are bounded to eight. Category, gender, piece count, alteration, city and starting-price safeguards remain; unrelated products cannot be promoted as services.
- Search scrolls to results on first response. Inline search and category/city/budget filters have an explicit Update results action.
- Other businesses collapse when matching services exist. A single partial business suggestion requires explicit selection.

## Developer function references and logs
- studioDiscovery.discoverySearchTerms: item noun/synonym query construction.
- studioGlobalServiceSearch.searchGlobalStudioServices: public-only index, paging, result validation and classification.
- BusinessDiscovery: global-first, fallback, results scroll, inline filter application; FIZA_STUDIO_GLOBAL_SEARCH_PAGE logs counts/page only.
- studioBusinessSearch.resolveBusinessChoice: no guessing from partial names.

## Validation
- Added Jest coverage for synonyms, audience, pagination, public service filtering, city/budget and partial-name selection.
- Pending TypeScript, Jest, CRA build, mobile QA, endpoint staging availability and search pagination.

## Database/schema impact
None. Read-only existing public service endpoint, no migration, new column or backend writes.