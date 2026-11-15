# Fiza checkout against working Darzee POS gateway architecture

## Cross-verification (Darzee_web main, OrderSummary.tsx vs Fiza)

Existing Darzee web POS cart `src/pages/CreateOrder/components/OrderSummary.tsx`
does not create a Razorpay order during cart/tax preview. In `handleCheckout`
the clerk explicitly clicks Checkout, then the POS calls
`order-cart/razorpay/order`, opens Razorpay, and passes the captured
`razorpay_order_id` and `razorpay_payment_id` into `order-cart/checkout`.
Stripe has the same explicit click prerequisite via
`stripe/payment/create_payment_request_for_order` before final order.

Existing Fiza `checkout/prepare` created an actual provider order/intent
during "Review final taxes and total", and stored PAYMENT_PENDING. The
customer could close without ever clicking Pay and become stranded behind
gateway reconciliation. This is why Fiza (not POS) exhibited the sticky cart.

## Paired quote-first contract

Backend PR #471 starts READY_TO_PAY with no gateway order and only creates
payment via authenticated, locked `start-payment` on explicit Pay.

This Fiza branch:
- reads the authoritative merchant quote and displays line item/tax totals;
- does not start Razorpay or Stripe while displaying review;
- explicitly starts the provider after the shopper clicks Pay;
- verifies unchanged checkout_session_id, provider, currency, items, taxes,
  shipping, total and TEST provider key after start;
- on refresh recover READY_TO_PAY via REVIEW_QUOTE, returning to the
  original quote rather than direct gateway;
- on provider-started sessions maintains original Razorpay/Stripe
  status reconciliation and payment idempotency;
- cancelling an unused quote is safe and immediately frees the cart.

Do not call the POS endpoints from Fiza; they require merchant-staff
authorization, not OTP customer identity. Reuse the underlying provider
service and explicit payment timing, not the merchant authority.

## QA / release

No production deploy. Verify existing old-session recovery separately,
real TEST Razorpay and TEST Stripe create/cancel/refresh, merchant isolation,
expiry, quote amount tampering and item/image bundle. The branch is stacked
on existing unmerged Fiza checkout PR #57; merge order is relevant.
