# Fiza public commerce in-flight deduplication — PERF-07E

## Impact analysis
- Reuse existing requestWithCache with ttlMs: 0 for identical concurrent GET requests to reviewed public catalogue, product/service detail, service-piece measurements and options paths. Key includes exact API base, username, route, ID, channel, pagination and complete query string. Unreviewed public paths retain existing behavior. Never apply to checkout, private account data or mutations.
- Share response text only while in flight; parse independently for each caller so UI mutations cannot leak across consumers. After success or failure no completed response is cached. Existing no-store policy, HTTP error handling, headers and API path remain. Distinct requests remain independent, failed reads retry normally.
- Does not alter existing merchant-profile/favorites/Collective caches, cover fallback cache, image behavior, prices, stock, selection, order placement or payment. No service worker or persistent caching. Resolved TTL for commerce deliberately deferred until freshness, publication revocation and availability contract is verified.
- No backend/API contract, database schema/migration, dependency or configuration change. Expected benefit only when exact requests overlap; no measured request or latency savings yet. Separate feature branch based on main; no dependency on #122/#123.
- Developer references: publicCommerceRead.getPublicCommerce; fiza-data/requestCache.requestWithCache. Existing public GET request/error diagnostics unchanged; no raw URLs, merchant/customer data or credentials added to logs. Inspect Network request counts to validate.
- Tests: identical parallel reads, per-caller object independence, no completed cache, tenant/environment/channel/page/filter isolation, HTTP failure retry, unreviewed path and private route behavior. CI pending. Fiza Actions jobs currently fail before steps with inaccessible logs; full app compilation, tests and build must be verified when runner access is restored. Browser QA: merchant switching, filter paging, direct item, custom measurements/options, rapid opens, refresh, checkout smoke. Rollback by reverting feature commit.

## Darzee-owned repository port
- Ported from Nitish0604/Darzee-Fizaai #124 onto darzeetech/FizaAi main c741b95. All touched base blobs match; target CI and full browser QA pending. No completed response caching, no schema or deployment changes.

## Currency label regression fixture
- Darzee-owned Shop CI (49921877548) passed Prettier, TypeScript and all new filter tests; existing USD label assertion expected no cents, contrary to the unchanged Intl currency formatter. Align the two USD assertions with `$100.00` and `$450.00`. This test-only correction is shared by the Shop and deduplication branches; runtime pricing is untouched. Revalidation pending.
