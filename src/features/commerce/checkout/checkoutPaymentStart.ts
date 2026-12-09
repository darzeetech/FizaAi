import { commercePaymentKeyAllowed } from '../api/commerceEnvironment';
import type { PreparedCustomerCheckout } from './customerCheckoutApi';
import { assertCheckoutPriceReview } from './checkoutPriceReview';

/** A provider may add only payment identifiers to the immutable priced quote. */
export function assertPaymentInitializationMatchesQuote(
  reviewed: PreparedCustomerCheckout,
  started: PreparedCustomerCheckout,
  apiBase = process.env.REACT_APP_BASE_API_URL || ''
): void {
  if (
    !reviewed.checkout_session_id ||
    reviewed.checkout_session_id !== started.checkout_session_id ||
    reviewed.provider !== started.provider ||
    reviewed.payment_mode !== started.payment_mode ||
    reviewed.currency !== started.currency ||
    reviewed.amount !== started.amount ||
    reviewed.items_subtotal !== started.items_subtotal ||
    reviewed.items_total !== started.items_total ||
    reviewed.tax_total !== started.tax_total ||
    reviewed.shipping_charge !== started.shipping_charge ||
    JSON.stringify(reviewed.line_items || []) !== JSON.stringify(started.line_items || []) ||
    started.status !== 'PAYMENT_PENDING'
  ) {
    throw new Error('Checkout changed after review. Do not pay; check original order.');
  }

  if (
    started.provider === 'RAZORPAY' &&
    (!started.razorpay?.razorpay_order_id ||
      !commercePaymentKeyAllowed(
        'RAZORPAY',
        started.razorpay?.key_id,
        apiBase,
        started.payment_mode
      ))
  ) {
    throw new Error('Razorpay payment was not safely initialized for the configured environment.');
  }

  if (
    started.provider === 'STRIPE' &&
    (!started.stripe?.payment_intent_id ||
      !started.stripe?.client_secret ||
      !commercePaymentKeyAllowed(
        'STRIPE',
        started.stripe?.publish_key,
        apiBase,
        started.payment_mode
      ))
  ) {
    throw new Error('Stripe payment was not safely initialized for the configured environment.');
  }

  // Existing pending recovery must never be replaced with a new provider order.
  if (
    reviewed.razorpay?.razorpay_order_id &&
    reviewed.razorpay.razorpay_order_id !== started.razorpay?.razorpay_order_id
  ) {
    throw new Error('Original Razorpay order changed; do not pay.');
  }

  if (
    reviewed.stripe?.payment_intent_id &&
    reviewed.stripe.payment_intent_id !== started.stripe?.payment_intent_id
  ) {
    throw new Error('Original Stripe PaymentIntent changed; do not pay.');
  }
  assertCheckoutPriceReview(started, (reviewed.line_items || []).length);
}
