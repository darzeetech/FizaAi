# Fiza My Orders: order origin and ledger transaction labels

## Impact analysis

- Authenticated Fiza My Orders cards and detail header show **order provenance** when the backend `/consumer/orders` returns `order_source` = `DARZEE_POS`, `STOREFRONT` or `FIZA_AI`. Unknown/null stays unlabeled.
- Pickup and Delivery remain fulfillment details, not sales channel labels. Existing selected-order and review flows are unchanged.
- Transaction history displays `Stripe` for Darzee ledger `payment_mode: 6` and `Razorpay` for `7`; manual-method name snapshots take precedence for non-gateway payment modes. Avoid the misleading generic `Payment` when the ledger contains a known provider.
- `confirmation_source` from the customer-safe payment activity can show `Online payment · Fiza AI`, `Online payment · Storefront` or `Recorded by merchant`. Legacy/unknown sources stay unattributed; do not derive origin from a gateway provider.
- No changes to checkout, payment amounts, success confirmations, merchant POS, Storefront, stock, reviews, identities or balance settlement.

## API compatibility and schema

- Backend companion: `darzeetech/shankh:feature/customer-history-order-origin-v1` adds the optional `order_source` property on authenticated `GET /consumer/orders` responses; new UI hides the label until backend actually provides it.
- `payment_mode` and `confirmation_source` are already saved in the Darzee payment ledger; no frontend database change or migration.
- This PR **does not enable customer payment of existing orders**. Existing balance quote advertises `payment_enabled=false`. Gateway and offline instructions require their separate secure backend/read-and-settlement flows.

## Functions and developer diagnostics

- `orderPresentation.orderSourceLabel`: interprets only the backend `order_source`; never trusts `fulfilment_type`.
- `orderPresentation.orderFulfilmentLabel`: keeps pickup/delivery separate.
- `paymentPresentation.paymentMethodLabel`: canonical Darzee payment-mode mapping with Stripe 6 and Razorpay 7.
- `paymentPresentation.paymentOriginLabel`: readable labels only for known `confirmation_source`.
- `FizaOrdersPanel` and `FizaOrderDetailsContent`: render authenticated data without extra requests. No new client-side logs of customer payment details or bearer tokens; backend logs a safe order ID for ambiguous origin resolution.

## Validation report

- Added tests in `orderPresentation.test.ts` (POS, Storefront, Fiza, unknown, delivery/pickup separation) and `paymentPresentation.test.ts` (Stripe, Razorpay, Venmo snapshot, unknown method, source labels).
- **Not executed in this GitHub connector session**: Jest, Prettier, TypeScript build and browser/staging QA. Run tests and `npm run build` in the active Fiza worktree and inspect the PR's CI output.
- Staging QA: inspect an actual Stripe-paid order whose response includes `payment_mode=6`; compare source labels on known merchant POS, Storefront, Fiza checkouts; verify legacy orders without source are not mislabeled.
- Do not expose payment buttons until the server verifies an owned existing order and advertises an enabled, safely prepared payment method.
