# Fiza AI checkout — resume the original provider payment after refresh

## Impact analysis
For a customer-accepted design quotation with an advance, Fiza AI now discovers the existing checkout using read-only `GET /customer/commerce/{username}/design-approvals/{id}/checkout-session` before showing the Pay action. Merely viewing or refreshing the page **never creates or starts a new provider order**. If the original payment is absent or READY_TO_PAY, the existing direct Pay advance flow remains available. A pending session is reconciled against Razorpay/Stripe by the existing `/checkout/{sessionId}/recover` API.

When provider recovery returns `RESUME_ORIGINAL`, Fiza shows **Resume original payment** and rechecks provider status immediately before opening the **same** Razorpay order/Stripe PaymentIntent, without calling start-payment or creating a new checkout. `AUTHORIZATION_PENDING`, unknown, captured-needing-support, and failed/unavailable verifications cannot begin a second charge. A completed session shows the existing Darzee order. A customer can explicitly request safe checkout cancellation; the backend will refuse to label an authorized/uncertain provider payment unpaid. A safely closed checkout remains in history, and the merchant may cancel/reissue a new approval using the same design. This does not reset any provider session.

## Functions and developer logging
- `existingAiApprovalCheckout` is a read-only, owner-scoped API call; route added to the stage-only allowlist
- `FizaAiApprovalPanel` automatic effect inspects an original payment on reopening without gateway side effects
- `checkExisting`, `checkPayment`, `resumeOriginal`, `closeOriginal` use the original checkout session and verify owner before state mutation
- `originalCheckoutAction` makes unknown gateway outcomes non-payable by default
- No customer identity tokens, payment credentials, addresses, or provider IDs added to frontend logs. Backend existing structured provider reconciliation logs remain the developer diagnostic channel.

## Validation report
Pure regression tests added for missing/ready session, provider-verified resumable status, pending authorization, provider-captured/manual support and terminal close/complete. CI focused Jest, TS, ESLint and stage build pending; end-to-end stage Request #17 interrupted Razorpay/Stripe tests pending. Do not attempt a second real payment during validation.

## Database schema impact
**None.** Fiza AI changes only client behavior/API use; the unique checkout session-to-approval constraint remains.

## Deferred
Merchant-set shipping fees, Shiprocket changes and global address/postal-code changes.

## First CI validation and correction
The dedicated Fiza AI approval CI passed **3 Jest suites / 21 tests** and TypeScript before its scoped lint flagged an unused `getCheckoutStatus` import in the edited panel. The import is removed in this follow-up; the original provider recovery API remains unchanged. Broad Fiza Collective CRA CI also contains unrelated repository-wide lint issues. Fresh focused stage-build and lint results required.
