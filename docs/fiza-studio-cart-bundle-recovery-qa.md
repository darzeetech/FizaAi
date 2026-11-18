# Studio bundled service + materials and checkout recovery regression (2026-10-20)

## Impact and user behavior
- Clicking **Buy with this business** validates the purchase-ready merchant material variants and opens the service review sheet, but does **not** add them to Fiza's persistent cart.
- **Add to cart** atomically adds/updates the service and its purchased material product variants. Material lines remain separate Darzee catalog products with real merchant IDs/variant IDs, never invented prices. Bundle membership ties newly added material lines to their service so updating/removing the service replaces/removes those materials, leaving independently selected products untouched.
- **Quick checkout** freezes a temporary group containing the service + material variants. It never modifies the permanent cart, and the checkout's provider/amount comes from the existing server prepare.
- Stale pre-prepare browser-only recovery pointers with **no checkout session and no payment evidence** can be retired before a new checkout. Any saved session, paid flag or payment reference remains protected.
- Existing old cart entries from earlier preview sessions are not silently deleted. The user can remove them manually.
- Cart AI preview labels now distinguish order-reference design IDs from client-side preview uploads.

## Security and release
No database, payment provider, API schema, checkout idempotency semantics for started sessions, or backend code changes.
Test single service, two materials, quick checkout sum, permanent cart untouched, no duplicates after add/update, removal, cross-merchant rejection, retry an unstarted pointer, and previous paid-session recovery.
Targeted tests: `studioBundleSelection.test.ts`, `checkoutRecovery.test.ts`, plus existing `customerCheckoutApi.test.ts`, `studioCartMaterials.test.ts`. Build needs TypeScript and normal CI.
