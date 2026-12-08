# Developer Handoff

## Branch

Work described here belongs to:

`feature/fiza-v32-react-marketplace`

Do not infer that it is deployed or production-approved.

## Current frontend state

The branch now has a consumer-facing Fiza marketplace/social-commerce shell with:

- V32 marketplace Explore UX in React.
- Full-width mobile/desktop business profiles.
- Public Portfolio/Work with listing-specific WhatsApp handoff.
- Collective filtering, sticky compact filter behavior and optimistic social interactions.
- Favorites for looks + businesses, swipe viewer and local optimistic removal.
- Pull-to-refresh where refresh semantics are safe.
- Studio item/reference/color/options flow with visible **1 coin per generated/edited version** rule.
- Shared trusted-business identity rule for the blue tick.
- Shared frontend read de-duplication / short-lived cache layer.
- Frontend commerce types, catalog normalization, configuration state and Fiza cart draft primitives.

## Business trust tick

The blue tick means **trusted Darzee business** in this Fiza branch.

Today it is normalized from the legacy active-subscription signal when that
signal is present in the public payload. It must not be described as KYC/legal
verification.

Implementation:

```text
src/features/fiza-business/
  trustedBusiness.ts
  TrustedBusinessBadge.tsx
  README.md
```

When backend exposes a dedicated verification field, update the helper rather
than adding screen-specific checks.

## Frontend data/request policy

Shared read optimization lives in:

```text
src/features/fiza-data/
  requestCache.ts
  region.ts
  constants.ts
  API_AUDIT.md
  README.md
```

Rules:

- mutations are never cached;
- identical reads already in flight are de-duplicated;
- stable master data uses short TTL caching;
- public feeds remain refreshable;
- IP lookup is lazy and currently needed only for regional coin pricing;
- Studio version history is lazy and loads only when its drawer is opened.

## Studio

Studio now presents this truthful flow:

```text
Item
  ↓
Reference / color / fabric
  ↓
Options + instructions
  ↓
Generate / edit
  ↓
Version history / share
```

Uploaded images can be described as general visual references because the
existing payload already carries uploaded images plus instructions.

Studio now includes non-fashion item names and Custom search while still using
the current generation endpoint. These generic selections carry additive
`creationCategory` / `creationItemType` metadata and deliberately skip the
fashion stitch-options endpoint.

A pure reference-image + prompt request with no item name is still a separate
backend evolution; do not invent a hidden default outfit for it.

Studio-wide product rules live in `src/features/studio/`.

## Commerce boundary

Native Darzee commerce remains gated.

A resolved `boutique_id` is **not authorization** to call merchant APIs from
the Fiza browser. The current frontend requires an explicit customer-safe signal
before entering native Shop:

```text
commerce.customer_safe === true
```

Without it, the correct experience is Portfolio/Work + WhatsApp.

See:

- `src/features/commerce/README.md`
- `src/features/commerce/FRONTEND_JOURNEY.md`
- `src/features/commerce/business/resolveCommerceBusiness.ts`

## Already reusable commerce primitives

- Commerce API path builders.
- Business identity resolver boundary.
- Catalog response normalization.
- Item/configuration types.
- Product option state.
- Service piece / measurement / stitch-option state.
- Channel-scoped Fiza cart draft (`channel: "fiza"`).
- Multi-vendor grouping architecture for merchant-by-merchant V1 checkout.
- Order/identity type boundaries.

## Backend requests to implement

The concrete payload/endpoint requests are maintained in
[`BACKEND-REQUESTS.md`](./BACKEND-REQUESTS.md). This currently includes:

- one consistent `trustedBusiness` signal across business surfaces;
- category-neutral Fiza Studio generation while keeping the current endpoint
  backward-compatible;
- portfolio work/image counts for server-side Explore ranking.

## Backend-gated work

The following should stay blocked rather than being worked around in React:

- public/customer-safe `portfolio username -> boutique_id`;
- customer-safe catalog/configuration reads;
- Fiza consumer -> boutique-scoped Darzee customer mapping;
- customer-safe shipping/payment/order writes;
- global portfolio richness count/sort for Explore;
- batched Studio version-history children.

## Explore richness ranking

Do **not** fetch every business profile/outfit list merely to rank Explore.

The correct backend improvement is one of:

```text
portfolioOutfitCount
portfolioImageCount
```

on `portfolio/fetch-all`, or server-side `sortBy=portfolioCount`.

## Verified staging identity examples

These are test evidence, never hardcode them:

| Business | Boutique | Portfolio | Username |
| --- | ---: | ---: | --- |
| Diamond Boutique | 121 | 25 | backend12345 |
| Ehtnic Mexican | 549 | 228 | testing |

The examples also prove that `tailor_id` and `boutique_id` are not
interchangeable.

## Feature folders

```text
src/features/
  commerce/
    api/
    business/
    catalog/
    item/
    configuration/
    cart/
    checkout/
    orders/
    identity/
  fiza-business/
  fiza-data/
  studio/
```

`Lookbook.tsx` and `aifiza.tsx` are still large legacy integration surfaces.
Move logic out incrementally. Do not perform a high-risk rewrite solely for
folder cleanliness.

## Developer review order

1. Review current public Fiza UI and request-cache boundaries.
2. Approve the customer-safe portfolio/business -> boutique contract.
3. Approve customer-safe commerce gateway authentication.
4. Align product/service configuration with Storefront normalization.
5. Bind signed-in Fiza identity to merchant-scoped customers.
6. Persist Fiza cart while preserving `channel: "fiza"` isolation.
7. Implement merchant-by-merchant V1 checkout.
8. Add payment/order idempotency and recovery.
9. Test Web POS, Flutter POS, Storefront and Fiza against the same staging data.

## Safety reminder

Do not:

- hardcode boutique ids;
- expose merchant Bearer tokens;
- call unrestricted boutique customer APIs from the browser;
- merge this branch into main/staging;
- touch AWS/Vercel production settings;

without explicit approval.
