# Fiza AI Studio — global service-index frontend integration (QA)

## Impact analysis
Fiza Studio now searches service names across eligible public merchants through `GET /public/commerce/discovery/search?terms=...&page=0&size=24` rather than relying on the first businesses by signup order. It extracts bounded item names and known synonyms (e.g., `gown|dress|dresses|frock`, `trouser|trousers|pant|pants`) from the customer's idea, then applies existing category, audience, piece count, alteration, city and budget classification before presenting service cards. The backend owner/public visibility and pricing rules are documented in `docs/fiza-studio-global-service-search-v1.md` in shankh.

The page is incremental (24 public hits per page), with a "Load more matching services" action. An initial search can automatically check up to four pages when it has too few relevant hits; it never downloads the entire directory. On an older/unavailable backend, the existing grouped merchant catalog search remains a safe fallback. Once a global-index session begins, a transient failure does not mix global and directory pagination.

## Functions, logs and security
- `studioDiscovery.discoveryServiceSearchTerms`: bounded, known item synonyms; never sends the full free-text image prompt to the index.
- `studioGlobalServiceSearch.loadGlobalStudioServicePage`: validates requested terms/page, sends quiet GET, rejects invalid/secret-looking profile or service records, returns verified public service/business pairs.
- `BusinessDiscovery`: global results classify through `classifyDiscoveryServices`; logs `FIZA_STUDIO_GLOBAL_SEARCH_PAGE` with page/result counts only, never search text or user identity.
- `studioDiscovery.serviceRelevance`: exact item-concept safeguard, e.g. "dining chair" is only related for requested "dining table".
- Existing `studioDiscoveryBatch.loadGroupedStudioServices` and customer-safe service detail reads remain in place for fallback and quotation verification.

## Database/schema impact
**No database schema changes or migrations in the frontend.** Backend index is read-only on existing tables, with separate staged PR #578 and SQL/public-visibility documentation.

## Validation results and remaining QA
- Independent TypeScript smoke test: synonyms, related-item classification, quiet public business lookup and ambiguous-merchant blocking passed.
- Backend Java isolated service-search unit/package CI passed.
- Before QA alias update, require new Vercel READY build, staging endpoint 200 and sample service ID/price parity with the existing public catalogs. Confirm mobile Studio search ("wedding gown", "trousers", "sofa"), city/category/budget filters, zero results and pagination. User-authenticated browser interaction still requires QA verification.
