# Fiza AI approved design — direct advance payment

## Impact analysis
When a business requires a positive advance, a customer who has already accepted the merchant's locked quotation now sees **Pay advance securely · amount** directly. The previous intermediate **Review locked advance · No payment yet** and **Start test-mode ... payment** sequence is replaced by a single explicit Pay click. Clicking Pay calls the existing `prepare-advance` endpoint (idempotent, one session per approval), validates that returned amount, currency, merchant and revision still match the accepted quote, and only when the original session is `READY_TO_PAY` invokes `start-payment` and opens the existing test-mode Stripe/Razorpay gateway.

A `PAYMENT_PENDING`, terminal, or unknown-status existing session is never used to start another gateway. Browser errors, cancellation, network ambiguity and unverified provider outcomes route customers to **Check previous payment / Recover order**. The recovery action can also prepare/retrieve the original session after browser refresh without opening any payment gateway. No automatic payment is made when viewing or accepting a quote. Pickup and zero-advance flows are unchanged; delivery remains bound to the exact merchant-approved saved address and amount. Frontend calls and host account/staging guards remain unchanged.

## Function references and developer logging
- `FizaAiApprovalPanel.prepareLockedAdvance`: server-owned exact-quote session, no gateway side effects.
- `FizaAiApprovalPanel.pay`: one explicit Pay click invokes prepare/start/confirm in sequence with customer owner checks. If the call to start-payment may have reached the server, mark session locally as `PAYMENT_PENDING` and require recovery.
- `FizaAiApprovalPanel.checkPayment`: retrieve and recover the original session without launching a gateway.
- `advancePaymentAction`: only READY_TO_PAY permits a gateway start.
- Existing structured backend `AI_APPROVAL_PAYMENT_QUOTE_PREPARED` and `AI_APPROVAL_PAYMENT_ORDER_CONFIRMED` logs support debugging. The frontend does not log customer PII, payment secrets, phone numbers, or gateway identifiers to console.

## Verification report
Added pure regression tests covering `READY_TO_PAY` versus `PAYMENT_PENDING`, completed and failed checkout states. Existing quote-integrity and payment recovery checks remain. Dedicated Fiza approval Jest, TypeScript, scoped ESLint and staging build pending. Stage Request #16 payment attempt must use a test-mode gateway; the frontend cannot verify whether a prior payment settled without a server recovery response.

## Database schema changes
**None.** No new tables, columns, indexes, migrations, payment-session reset or data mutation in this frontend change.

## CI coverage
The dedicated stage-only Fiza customer design approvals workflow now invokes `advancePaymentAction.test.ts`, and lints the helper and its test. This ensures only READY_TO_PAY permits a gateway start, while PAYMENT_PENDING, COMPLETED, FAILED and unknown sessions route to recovery. Existing stage build, owner, token and quote tests continue.
