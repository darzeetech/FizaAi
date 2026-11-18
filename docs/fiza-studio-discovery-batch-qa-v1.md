# Fiza Phase 3 — grouped Studio public-service discovery

## Impact analysis
Studio Find a Business used to retrieve up to three catalog pages per business for eight businesses (up to 24 independent catalog HTTP requests per directory page), including businesses excluded by the city filter. It now requests one bounded public grouping for up to eight eligible merchant usernames: `GET /public/commerce/discovery/services?usernames=a,b`. Backend PR #572 performs one eligible merchant read and one grouped visible-service/pricing query with a 72-service-per-merchant cap. The frontend continues to filter relevance, category, city and budget using the existing `classifyDiscoveryServices` rules. Business catalog detail and checkout authority remain unchanged.

If the grouped staging endpoint is unavailable/invalid, the original public catalog scan still works. City-filtered merchants are excluded before either lookup to avoid unnecessary catalog calls. Batched cards intentionally show a placeholder if no public image summary exists; opening a service still loads the authoritative service detail with images and options. Verify image behavior during QA parity before release.

## Function comments and logging
- `studioDiscoveryBatch.loadGroupedStudioServices` / `clearStudioDiscoveryCache`: validate 1–8 usernames, deduplicate concurrent reads, cache only public summaries for 90 seconds, and reject malformed batch payloads so legacy fallback can run.
- `BusinessDiscovery`: fetch one grouped response per portfolio page (or old catalog fallback), skip off-city merchant reads, preserve existing classification and paginated business cards. Shows grouped versus legacy catalog scanning clearly. No customer identities, tokens, private catalogue data or media URLs in new logs.
- `studioDiscoveryBatch.test.ts`: eight-in-one, 90s cache, private merchant omitted, invalid keys and fallback contract.

## Schema impact
**No database schema changes or migrations.** Backend grouped SQL reads existing visibility/price data. Any proposed index optimization requires a separate migration and impact document.

## Validation
Run Prettier for new helper/test, TypeScript, Jest and isolated Vercel build; stage backend PR #572 separately and compare returned service IDs and known price summaries against existing public catalogs for real merchants. Check Fiza AI Studio category/budget behavior, city-filter filtering and preview image fallback. Production untouched.
