# FizaAI merchant checkout online ordering availability — 2026-12-14

## Impact analysis
Consumes additive shankh #1075 capability in the existing merchant checkout. New order button shows temporary unavailability only when explicit false. The existing recovery code runs before the new-order guard, so previous order status and captured-payment confirmation remain accessible; quote-first new payment cannot start while paused. Cart is preserved, other merchants in multi-merchant queue unaffected, no new checkout source or gateway request, no merchant balance shown to buyers. Missing capability is compatible with older backend. No schema changes. AI design approval panel also shows an availability notice for new drafts and existing requests, using the same capability; previous payment and request lookup controls are untouched. Server remains authoritative for all mutations and idempotent retries.

## Developer references and logs
FizaMerchantCheckout.placeMerchantOrder and CTA, customerCheckoutApi.isOnlineOrderingPaused. DARZEE_FIZA_NEW_CHECKOUT_RESTRICTED logs a blocked new attempt only; no personal or gateway information. Backend remains authoritative on capability changes during checkout.

## Validation report
New helper tests cover explicit false/true, snake/camel and missing capability. Existing server checkout CI runs TypeScript, Prettier and checkout/recovery unit tests; not executed at authoring. QA still needs both merchant paths, captured/unknown recovery, reviewed quote cancellation, recharge/reopen and multi-merchant flow. No deployment, screenshots or live payments. Rollback by reverting UI commit.

## CI follow-up
Initial checkout recovery, image and quote-first workflows passed. Three workflows failed at Prettier/CRA lint (customerCheckoutApi.ts and FizaMerchantCheckout.tsx), including a pre-existing checkoutPaymentStart.test.ts formatting warning on main. Corrected the reported feature-file formatting; no business logic changed. New CI results pending.

Also wrapped the pre-existing Stripe quote test fixture to satisfy the checkout Prettier gate; assertions and fixture values unchanged.

## Approval UX follow-up
FizaAiApprovalPanel reads the existing checkout capability for selected requests and fetches it for fresh drafts; displays a generic advisory notice without disabling idempotent approval/recovery actions or exposing merchant balances. The server continues to enforce restrictions on new submission/advance/zero-advance. No change to payment initiation, confirmation or cancellation handlers. Validate fresh draft, approved quote, already completed order, existing payment recovery and business/account switch in QA. CI pending.

## Latest CI follow-up
Five workflows passed, including server checkout and isolated AI approvals. Two build jobs failed only on the new approval notice's line wrapping; corrected the exact reported Prettier issue. No behavior change. Fresh CI pending.
