# V32 React Port

This branch ports the approved Fiza v32 social-commerce direction into the real React application instead of continuing to polish the legacy Explore Designers shell.

## Branch

`feature/fiza-v32-react-marketplace`

Base:

`feature/fiza-commerce-evolved-ui`

No main, production, AWS, shankh, or Darzee staging backend changes are part of this branch.

## What is now visible in React

- Marketplace-first Explore hero.
- Ask Fiza entry point.
- Products / Services / Custom / Nearby discovery chips.
- Real Fiza portfolio businesses rendered as marketplace business cards.
- Existing Collective remains reachable from the marketplace shell.
- Business detail opens into the real Lookbook-backed business profile.
- Business detail is now Shop-first.
- Portfolio label is presented as Shop.
- Business label is presented as Info & reviews.
- Existing commerce modules remain underneath the UI:
  - business identity resolution
  - catalog route definitions
  - product/service configuration
  - Fiza-only cart draft
  - merchant grouping for multi-vendor V1 checkout

## What is intentionally not faked

- Public portfolio responses do not yet expose boutique_id.
- Therefore the React browser does not hardcode portfolio 25 -> boutique 121.
- Protected Darzee commerce routes are not treated as customer-public APIs.
- The Fiza cart does not reuse Storefront order-cart or POS draft state.
- Payment and order creation are not enabled until an authorized commerce gateway/session exists.

## Canonical staging test business

Verified test identity:

- Diamond Boutique
- username: backend12345
- portfolio: 25
- boutique: 121

These values are evidence for staging integration, not production constants.

## Next implementation step

Connect this React marketplace shell to the existing localhost Darzee commerce adapter through a Fiza-safe local endpoint, then replace that adapter with a production-approved server-side commerce gateway.

The UI should not need to be rewritten when the production gateway is introduced.
