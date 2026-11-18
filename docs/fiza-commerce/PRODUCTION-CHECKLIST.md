# Production Checklist

## Business mapping

- [ ] Customer-safe portfolio/business -> boutique resolution exists.
- [ ] No portfolio -> boutique mapping is hardcoded in React.
- [ ] Commerce-disabled businesses fail closed to portfolio/contact experience.

## Authentication and authorization

- [ ] Merchant credentials never reach Fiza browser.
- [ ] Fiza user session is validated server-side.
- [ ] Merchant customer is resolved from verified identity, not arbitrary customer_id.
- [ ] Cross-boutique access tests exist.

## Cart isolation

- [ ] Fiza cart has an explicit Fiza namespace/channel.
- [ ] Storefront cart does not appear in Fiza.
- [ ] Fiza cart does not appear in storefront.
- [ ] Web POS selecting the same customer starts a fresh merchant draft.
- [ ] Flutter POS behavior has been verified.
- [ ] Concurrent carts from two devices have a defined merge/replace policy.

## Catalog/configuration

- [ ] Products use normalized variant records and stock validation.
- [ ] Services support all stitch-option input types.
- [ ] Measurements are scoped per service piece.
- [ ] Prices are recalculated/validated server-side.
- [ ] Out-of-stock/disabled items fail safely.

## Checkout

- [ ] Multi-vendor Fiza cart is grouped by boutique.
- [ ] V1 checks out one boutique at a time.
- [ ] Payment is created for the correct merchant.
- [ ] One payment id cannot create multiple orders accidentally.
- [ ] Checkout endpoint is idempotent.
- [ ] Interrupted payment/order flow has recovery.
- [ ] Partial multi-vendor success is represented clearly to the customer.

## QA

- [ ] Test business 121 / portfolio 25 only via staging configuration.
- [ ] Test a second boutique to prove merchant isolation.
- [ ] Test same Fiza user shopping at two boutiques.
- [ ] Test same Darzee customer using Fiza and storefront simultaneously.
- [ ] Test merchant POS order creation while online carts exist.
