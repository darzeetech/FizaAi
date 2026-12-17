# FizaAI verified merchant customer resolution — 2026-12-16

## Impact analysis
FizaMerchantCheckout.placeMerchantOrder ensures the authenticated user has a customer record in the active merchant's account for every fresh quote, after variant preflight and previous-session checks, before saving a new recovery pointer or creating a delivery address. Pickup, ordinary services/products and measured products share the explicit intake. Each merchant group uses its own username, never a global fan-out. The same verified user may have different customer IDs in each business. Existing quote review and payment recovery paths do not run new intake. No browser-supplied customer ID, phone or merchant token. Existing ownership errors remain fail-closed. No payment, stock, origin or order flow change.

## Database
No frontend schema/migration changes. Uses the existing backend account/ensure endpoint. Backend companion: darzeetech/shankh PR #1128; no new API required.

## Developer references
FizaMerchantCheckout.placeMerchantOrder; customerCheckoutApi.ensureMerchantCustomer; validateCurrentProductPrices; assertSameCheckoutOwner. DARZEE_FIZA_ONLINE_CUSTOMER_ENSURE_FAILED is a non-PII diagnostic; backend DARZEE_ONLINE_CUSTOMER_RESOLVED identifies the result.

## Validation
Source inspection confirms ensure precedes fresh recovery pointer creation, address creation and checkout prepare, and is scoped to the active username. Added API regression coverage for two merchant-specific ensure requests and fail-closed error. Tests/build not executed here. QA: new pickup service/product/exact product, new delivery address, two merchants, repeat customer, conflict, auth switch, payment recovery and quote review. Deployment and authenticated live repro pending.

## CI follow-up — 2026-12-16
The existing no-deployment checkout workflow now explicitly runs the new online customer resolution regression test and triggers on its changes. No runtime, database, gateway or deployment configuration changes in this follow-up. Prior quote-first suite: 23 passed; variant preflight suite: 34 passed. Server checkout validation passed TypeScript and failed formatting in checkoutPaymentStart.test.ts (identical blob on main and feature). New targeted CI execution pending; authenticated staging verification still required.

## Darzee repository reconciliation
Ported from verified QA deployment commit `d47b4e3cf86f95b90b9bee18e024c4be5903a5fa` in `Nitish0604/Darzee-Fizaai` to `darzeetech/FizaAi`. Checkout source matches deployed source exactly; existing API helper is unchanged. Ported the existing regression test and its CI registration. No deployment, backend or schema change in this PR. New CI and combined integration testing pending.
