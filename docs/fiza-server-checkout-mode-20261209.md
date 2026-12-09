# Fiza server-authorized checkout mode — December 9, 2026

## Impact analysis
The stage hostname is backed by a production-profile backend and production database. The former hostname-only payment check rejects live merchant public keys. Consume additive payment_mode from backend PR #990 on the existing prepared checkout; enforce it during quote-to-payment initialization and again immediately before the gateway SDK opens. Only official HTTPS API origins are allowed. For an older backend which omits the field, retain strict original hostname-based checks; an explicit unknown/null mode fails closed. A mode change between reviewed quote and payment start is rejected and the original recovery path remains necessary. No change to payment amount, account ID, provider references, confirmation, retry or recovery. Do not deploy before backend #990 is available and test both providers with approved merchant accounts.

## Database schema/configuration impact
None. No new frontend settings, API origins, secrets or DB schema changes. Backend profile properties define TEST/LIVE. No frontend hostname override.

## Validation and developer references
commerceEnvironment.ts, checkoutPaymentStart.ts, paymentGateways.ts and customerCheckoutApi.ts. Tests cover old backend fallback, official origin, both live keys on stage with explicit LIVE, mismatched provider/mode, malformed or null mode, immutable quote mode and prior payment ID. FIZA_CHECKOUT_PAYMENT_MODE_MISMATCH logs provider classification only; never key, token, customer or payment secret. Focused tests, TypeScript, Prettier and build required. Existing unrelated tracking build format blocker is addressed by PR #108; integrate #108 and #109 before final build. Live end-to-end validation pending; no payment created.

## Integration revalidation — December 9, 2026

Rebased the single feature commit onto main after tracking CI fix #108 merged. Prior TypeScript and quote/recovery tests passed; focused Prettier failed on the environment test and the integration build failed on pre-existing tracking formatting. Simplified the untrusted-origin test expression without changing its assertion. Fresh CI required before merge. No schema or runtime configuration changes.
