# Darzee Preferred — Fiza QA staging integration

## Impact analysis

Business directory, business profile and Shop merchant cards show the explicit public Darzee Preferred status. The status refers to a configured online payment connection, not KYC or product guarantees. Missing/false flags yield no badge. Existing subscriber blue ticks remain separate.

Shop and directory priority is server-owned and applied **before pagination**. This frontend keeps the backend order and existing sort/filter UX. Checkout, offline payments, WhatsApp, orders, subscriptions and cart flows are untouched.

## Functions and developer diagnostics

- `isDarzeePreferred` in `src/features/fiza-business/darzeePreferred.ts`: strict explicit backend true check.
- `DarzeePreferredBadge` in `src/features/fiza-business/DarzeePreferredBadge.tsx`: shared display component.
- `MarketplaceExplore`, `Lookbook`, `CollectiveCatalogPosts.loadPublished` and Shop merchant row are the only integration surfaces.
- Existing QA log `FIZA_SHOP_PAGE_LOADED` remains; no tokens, private merchant credentials or customer data are logged.

## Tests and results

Source port prepared from clean main-based feature branch. Vercel compilation, backend API response and real-device QA still require validation. Test valid Stripe, valid INR Razorpay, expired Razorpay, subscribed-only and free businesses; compare order over two+ pages.

## Database/schema

No frontend schema changes. Backend uses existing tables and a non-persisted computed rank; no migration.

## Release

QA only; do not merge staging stack into main.
