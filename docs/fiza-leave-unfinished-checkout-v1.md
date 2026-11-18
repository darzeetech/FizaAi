# Fiza Leave Without Paying / Provider-Aware Cancellation

Date: 2026-10-21

## Incident and scope
A Razorpay TEST payment attempt had provider status `created`; after refreshing
Fiza the cart was empty but an original customer checkout remained recoverable.
`Cancel previous checkout` couldn't verify remote cancellation, so its yellow
reminder stayed visible and the shopper felt forced to complete a payment.

We must distinguish leaving the shopping UI from cancelling a payment.
Razorpay does not offer a general gateway order cancel API. Never assume
`created` means definitively voided or release checkout stock on UI dismissal.

## Frontend behavior and function references
- `checkoutRecovery.setCheckoutRecoveryReminderHidden`: changes an existing
  browser recovery's presentation flag without removing its session code,
  payment reference, idempotency key or purchased-line identifiers.
- `FizaCartSurface.leaveUnfinishedCheckout`: closes the cart and collapses
  its yellow recovery warning. It **does not** claim payment cancellation.
- `FizaCartSurface.showUnfinishedCheckout`: reopens the original and runs
  authenticated provider reconciliation via `checkPreviousOrder`.
- `FizaCartSurface.cancelPreviousOrder`: explains nonterminal cancellation
  outcomes accurately rather than implying the customer must pay.
- The compact saved-payment reminder remains in the cart after refresh.
- Same-merchant checkout remains guarded by the original recovery pointer.
  Merchants are not allowed a second charge until the first is reconciled.

## Comparison with existing Darzee POS
`PaymentSessionService.cancel` marks a POS web-to-phone *local payment
session* CANCELLED without checking Razorpay payment capture first.
POS documentation explicitly warns this does not cancel/refund a Razorpay
payment. `CustomerCheckoutRecoveryService.cancel` in Fiza is stricter:
it must verify provider status before returning terminal cancellation.
This fix intentionally does not copy POS's potentially ambiguous semantics.

## Schema / provider impact
**No database schema changes or migrations. No server or POS changes.**
No payment capture, refund, Razorpay credential or Stripe PaymentIntent
mutations, status transitions, session creation, or stock reservation changes.
No sensitive customer data is logged. No production changes.

## Regression and staging
Added named `checkoutRecovery.test.ts` tests confirming pointer retention,
hiding/unhiding, and no fake cancellation of browser-only records. CI should
run TypeScript checking and existing interrupted-checkout recovery suite.

Staging manual tests:
1. For an original Razorpay order with `created` payment, attempt cancellation.
   It should not claim cancellation succeeded.
2. Click Leave without paying: cart closes; reopening displays compact reminder.
3. Click Review original payment: it retrieves exact original session and quote.
4. Confirm completed payment clears the pointer and purchased lines exactly once.
5. Check Stripe cancellation still cancels eligible remote intents; pending
   payments remain recoverable. POS remains unchanged.
6. Never force an unsafe terminal state just to remove a banner.

## Limitations / future work
Cross-device and closed-tab discovery require a server-side customer checkout
history endpoint; sessionStorage is intentionally session-scoped.
Provider capture after local checkout expiry requires a support/refund
reconciliation path. The UI cannot safely guarantee a fresh same-merchant
checkout while an older Razorpay payment can still settle.
