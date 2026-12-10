# Fiza backend-owned checkout payment keys — 2026-12-11

## Impact analysis

Remove browser TEST/LIVE validation from quote-to-payment initialization
and shared Razorpay/Stripe launch. Use backend-issued key_id or publish_key
unchanged, including when payment_mode metadata is missing or differs.
Applies to marketplace checkout and AI approval payments using the shared
gateway. Preserve official HTTPS API origin protection, required gateway
fields, immutable checkout session/provider/amount/currency/priced lines,
original payment references, existing confirmation and recovery. Gateway
and backend remain authoritative for credentials and settlement.

## Database and configuration

No schema, migration, data change, new environment variable, domain,
backend code or credential change. Fiza frontend only. No live payment
attempted. Supersedes frontend mode checks from PR #110.

## Developer references and validation

commerceEnvironment.ts, checkoutPaymentStart.ts, paymentGateways.ts.
FIZA_BACKEND_PAYMENT_KEY_USED logs provider only; never keys or secrets.
Updated quote-start tests for both key modes, missing keys, differing
metadata and preserved quote/identity checks. Source review only; CI
TypeScript, Prettier, Jest, build and browser QA pending. Verify ordinary
checkout and AI approval payment start/recovery on existing qa.fizaai.com
without changing API configuration. Existing gateway outcome handling
unchanged. No deployment performed by the feature commit.
