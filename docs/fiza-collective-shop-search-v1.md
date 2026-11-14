# Fiza AI — public Collective Shop channel and server search (Phase 2)

## Impact analysis
- Fiza AI business Shop, Collective Shop, opened item details, service measurements/options and linked review purchases consistently request `channel=COLLECTIVE`. Unlike the previous implicit `STOREFRONT` default, this respects merchants' independent Fiza Collective publication choices. A Storefront-only item is intentionally **not** exposed in Fiza.
- Shared `commerceApiPaths` builders accept an optional `PublicCommerceChannel`; omitting it produces the original STOREFRONT URL for backward compatibility. Call sites in Fiza explicitly select Collective; no Storefront repository or checkout/payment code altered.
- Published Collective Shop has a 250ms debounced name search against the server's total eligible catalog, not just cards loaded so far. Query/sort changes reset pagination and stale async responses cannot overwrite newer searches. Search only covers published Shop products/services for this pass; full multi-section search remains a separate implementation.
- **Database schema/migrations:** NONE in frontend or backend companion. No new local storage/state persistence. Existing channel fields remain the source of truth.
- No notification, cart payment, product pricing, AI token or reward changes.

## Function references and logs
- `commerceApiPaths.withPublicChannel`: shared opt-in Collective URL builder.
- `FizaBusinessShop`, `Lookbook.openCommerceItem`, `FizaCommerceItemSheet`, `CollectiveCatalogPosts`, `CollectiveReviewShopSheet`, `collectiveSpotlightDemo`: public channel propagation.
- `CollectiveCatalogPosts.loadPublished`: server-side query with request IDs and proper paging. No new runtime console logs, tokens or user data; backend `FIZA_COLLECTIVE_PUBLIC_SHOP_SEARCH` logs aggregate result counts only.
- Backend companion `docs/fiza-collective-public-shop-search-v1.md`.

## Reports and validation
- Source audit showed FizaBusinessShop and linked detail reads omitted `channel`, defaulting to `STOREFRONT`; Collective publishing separately filters active/merchant-visible items. Prior Collective full-search behavior only queried loaded design posts.
- Test `src/features/commerce/api/paths.test.ts` verifies public channel on all catalog/detail/config routes and original Storefront defaults.
- PENDING: TypeScript/Prettier/build and backend Maven, staging integration, profile Shop item visibility for COLLECTIVE-only, STOREFRONT-only and both channels, item measurements and options, search result paging, back/forward and price/checkout. Image-unavailable cases are a separate media audit.
- Rollback: restore Fiza callsite defaults and public Shop search input, revert companion backend query. No DB rollback.
