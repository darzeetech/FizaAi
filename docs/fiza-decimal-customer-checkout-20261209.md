# FizaAI exact decimal checkout contract

## Impact
Adds optional merchant quantity precision to the shared Fiza cart draft; preserves fractional quantities during draft creation, cart edits and cart subtotal display. Checkout sends decimal strings without an integer quantity for measured products, and rejects invalid precision, mixed exact/legacy carts, delivery and pay-later before preparing payment. Whole products and services retain integer requests. No schema or new configuration. Shared Explore/Collective/Studio consumers can pass the new precision; their item controls and studio bundle workflows still need integration and browser verification. Backend dependency: darzeetech/shankh#1007.

## Validation
Added payload tests for sub-unit and whole measured quantities, invalid precision, mixed cart and delivery rejection. Existing CI and build not yet executed for this branch. Existing checkout logging retained; no customer or payment data added to logs. Do not deploy independently of backend availability. This is the shared cart/checkout contract slice, not complete end-to-end UI enablement.
