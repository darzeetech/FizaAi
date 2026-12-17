# Fiza direct-item navigation — PERF-07F

## Impact analysis
- Company-owned darzeetech/FizaAi main c741b95. Merchant Shop already uses exact product/service detail routes; no full catalogue reload needed. Collective item opening previously waited for the merchant profile before starting item details. Now start both public reads together, and require both to resolve before opening the same normalized item sheet. Existing profile resolution, merchant eligibility, currency, detail API, normalization, checkout and customization remain authoritative.
- Start loading the existing lazy item-sheet module at the time the customer clicks a valid item, overlapping chunk loading with API reads rather than eagerly loading the bundle on every listing. Import failure is handled without an unhandled rejection; normal lazy component error handling remains unchanged.
- Merchant Lookbook uses a request revision to ignore outdated item replies/errors after a new selection, close, business switch or unmount. Clear selected item on merchant change; refuse a real item click while displayed merchant identity differs from the selected directory business. Existing demo and no-ID branches retained; no new fallback to a catalogue-only item on failed detail reads.
- No backend/API contract changes, database schema/migrations, dependencies, feature flag, persistent cache, order/checkout/payment/stock/AI changes. Independent of PRs #1–4. No latency measured: parallelism reduces sequential dependency when both reads are uncached, not guaranteed faster for every click.

## Developer references
- CollectiveCatalogPosts.openItem, readCollectiveItemSources; Lookbook.openCommerceItem, commerceItemRequestRef and layout cleanup; existing lazy sheet imports.
- No new raw URLs or customer data in logs. DevTools Network: verify exact merchant-specific profile and item reads start together; no catalogue call during opening. Verify old responses do not open or close a new item's sheet.

## Validation
- Unit tests cover simultaneous start, exact product/service routes and fail-closed detail/profile failures. No-deploy CI checks scoped Prettier, TypeScript, relevant normalization/paging tests and production build. CI pending.
- Browser QA required: slow profile and detail in either order; rapid item taps; business switch while loading; close and reopen; missing profile or item; demo; real variant and custom configuration; checkout smoke. No live device or measured result claimed.
- Rollback by reverting feature commit. No migration rollback or deployment.
