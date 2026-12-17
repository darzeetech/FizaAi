# FizaAI consumer messaging — Studio discovery

## Impact analysis
- Simplifies customer-facing Studio discovery copy and removes internal page counts and scan terminology.
- Search failures show a fixed friendly message instead of arbitrary exception text. Existing retry, partial results, location caveats, price currency restrictions and service eligibility remain unchanged.
- No changes to API requests, search limits, checkout, payments, authentication, backend or database schema.

## Developer diagnostics
`BusinessDiscovery.tsx` retains `FIZA_STUDIO_GLOBAL_SEARCH_PAGE` and `FIZA_STUDIO_SEARCH_PAGE` with page counts, unavailable catalog count and grouped mode. `FIZA_STUDIO_SEARCH_FAILED` records the page only; no exception payload, credentials or customer details are logged.

## Validation
Source review only; CI and browser QA pending. Verify successful indexed and fallback search, partial failures, retry, pagination, price filters, location fallback and service preview. Verify internal counters and raw exceptions are not rendered.
