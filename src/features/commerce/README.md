# Fiza Commerce Feature

This folder is the reusable boundary between Fiza customer UX and Darzee commerce.

## Folder ownership

```text
api/            existing Darzee commerce route builders
business/       portfolio/business -> commerce identity
catalog/        normalized products/services contracts
configuration/  variants, measurements, stitch/custom options
cart/           Fiza-only active cart state
checkout/       merchant grouping + checkout orchestration contracts
identity/       global Fiza identity -> merchant customer relationship
orders/         references to completed Darzee orders
```

UI components should depend on these modules instead of embedding Darzee route strings or merchant identity assumptions directly inside Lookbook/Collective components.

## Rules

- No merchant secret/token in this folder's browser-facing code.
- No hardcoded boutique ids.
- Fiza active cart is channel-scoped and does not reuse Storefront/POS active carts.
- The cart is shared across Fiza business/tab navigation but is intentionally in-memory for this release-candidate slice.
- One multi-vendor Fiza cart is grouped into one checkout per boutique in V1.
- Darzee remains the order source of truth.
- Transaction correctness is deterministic code, not AI-agent judgment.

## Current extraction status

Implemented:
- API route builders
- business identity resolver
- cart draft contract
- shared app-level Fiza cart state
- multi-business visual cart surface
- deterministic merchant grouping
- quantity/remove/update cart operations
- shared catalog/configuration/identity/order types

Still to extract incrementally from Lookbook:
- catalog loading/normalization
- item detail loader
- variant resolver
- service measurement/stitch-option loader
- checkout client
- customer-authorized merchant identity/account resolver


## Browser commerce gate

A resolved `boutique_id` is **not** sufficient authorization for Fiza to call
Darzee merchant APIs. `resolveCommerceBusiness` now also exposes
`customerSafe`. The current public portfolio contract does not set that flag,
so protected catalog/configuration requests remain disabled.

When backend ships the shared customer-commerce contract, the public business
profile should include an explicit block like:

```json
{
  "commerce": {
    "boutique_id": 121,
    "enabled": true,
    "customer_safe": true
  }
}
```

Fiza fails closed. Native Shop requires all of the following:
- a valid positive `commerce.boutique_id`;
- `commerce.enabled === true`;
- `commerce.customer_safe === true`.

A legacy top-level `boutique_id`, a portfolio id, or either boolean by itself
never activates native commerce. Until the full contract is present, the UI
falls back to Portfolio/Work + WhatsApp and does not call customer-commerce
catalog/configuration reads.


See [`FRONTEND_JOURNEY.md`](./FRONTEND_JOURNEY.md) for the current consumer
journey, completed frontend primitives, and backend-gated integration points.


## Localhost commerce preview

For UX review before the customer-safe Darzee commerce contract is available,
Fiza has a fixture-only preview mode.

In development builds it is **enabled by default**, so plain local Fiza is enough:

```text
http://localhost:3010/?v32=2
```

Use `?commercePreview=0` only when you explicitly want to hide it locally.
Production builds always keep Preview Mode off. It:

- reuses real Fiza business/profile identity and imagery where available;
- injects fixture products/services/configuration only;
- uses the real Fiza Shop/configuration/shared-cart UI;
- does not mark the real business resolver customer-safe;
- does not invent a boutique mapping;
- does not call protected Darzee catalog/configuration endpoints;
- does not create an order, payment, customer, address, shipment, or server cart;
- keeps checkout disabled.

Do not broaden this flag to staging/production hosts.
