import type { MerchantCheckoutRecovery } from './checkoutRecovery';
import type { PreparedCustomerCheckout } from './customerCheckoutApi';
import { assertCheckoutPriceReview } from './checkoutPriceReview';

/** This must remain the original server-issued payment order and immutable quote. */
export function assertOriginalRecoveryOffer(
  original: MerchantCheckoutRecovery,
  prepared: PreparedCustomerCheckout
): void {
  if (
    !original.checkoutSessionId ||
    prepared.checkout_session_id !== original.checkoutSessionId ||
    prepared.status !== 'PAYMENT_PENDING' ||
    !(
      (prepared.provider === 'RAZORPAY' &&
        prepared.currency === 'INR' &&
        prepared.razorpay?.razorpay_order_id &&
        prepared.razorpay?.key_id?.startsWith('rzp_test_')) ||
      (prepared.provider === 'STRIPE' &&
        prepared.stripe?.payment_intent_id &&
        prepared.stripe?.client_secret &&
        prepared.stripe?.publish_key?.startsWith('pk_test_'))
    )
  ) {
    throw new Error('Original payment session cannot be resumed safely.');
  }
  assertCheckoutPriceReview(prepared, original.itemLineIds.length);
}
