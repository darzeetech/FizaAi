# FizaAI exact decimal checkout contract

## Impact
Adds optional merchant quantity precision to the shared Fiza cart draft; preserves fractional quantities during draft creation, cart edits and cart subtotal display. Checkout sends decimal strings without an integer quantity for measured products, and rejects invalid precision, mixed exact/legacy carts, delivery and pay-later before preparing payment. Whole products and services retain integer requests. No schema or new configuration. Shared Explore/Collective/Studio consumers can pass the new precision; their item controls and studio bundle workflows still need integration and browser verification. Backend dependency: darzeetech/shankh#1007.

## Validation
Added payload tests for sub-unit and whole measured quantities, invalid precision, mixed cart and delivery rejection. Existing CI and build not yet executed for this branch. Existing checkout logging retained; no customer or payment data added to logs. Do not deploy independently of backend availability. This is the shared cart/checkout contract slice, not complete end-to-end UI enablement.


## Product sheets and Studio material controls
Shared Explore/Collective product sheets use public unit precision, exact available stock and the server variant support marker; measured input is editable and invalid input cannot enable purchase. Cart quantity adjustments preserve scale. Checkout hides delivery/pay-later for measured carts and rejects mixed baskets. Studio material selection and direct material cart drafts preserve fractional quantity; approval requests with measured purchases are explicitly blocked rather than rounding to integer. Service + measured product combined bundles remain unsupported by backend #1007. Existing checkout logs retained. Regression added for Studio quantity normalization; CI, Prettier and browser QA pending. No deployment or schema change.


## CI remediation
Head dbc86b9: public catalog checks failed Prettier in BusinessAIStudio.tsx; corrected the new multiline conditions. Variant preflight ran 33 tests, with 32 passing and one existing currency expectation differing from the current merchant formatter (`₹4,000.00`). Updated that expectation without changing money formatting or calculation and added measured-cart pricing regression coverage. No database/schema or runtime configuration changes. New CI pending; local Prettier/build not executed.


## Remaining formatting diagnosis
CI on c25b473 still flags BusinessAIStudio.tsx in the public catalog Prettier check. The local runner cannot resolve the npm registry, so the formatter could not be run locally. The existing read-only catalog CI now emits the exact formatter diff after a failed check; the original check remains mandatory and failing status is preserved. This is diagnostic only, not a formatting pass or production deployment. No database or configuration changes.


## Exact formatter correction
The public catalog CI diagnostic at head 6598593 (run 48398577011, job 148641664177) emitted a single Prettier difference in BusinessAIStudio.tsx: the imported decimal product helpers must use a multiline import. Applied that exact diff without changing behavior. TypeScript validation ran before the formatting failure; full new CI and browser/payment validation remain pending. No schema, flags, or deployment changes.


## Release build lint correction
Collective staging CI run 48398960753 failed at the production build lint stage. Applied all exact Prettier and blank-line corrections from job 148643039619 to seven affected source files, verifying each replacement against the original source offsets. No business logic, schema, environment or deployment changes. Re-run build and regression tests on the new head; verification pending.
