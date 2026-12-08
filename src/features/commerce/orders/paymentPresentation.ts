import type { CustomerPaymentActivity } from './customerOrderDetail';

/**
 * docs/fiza-my-orders-payment-presentation-v1.md:
 * Only the Darzee ledger payment_mode / saved method describe HOW payment
 * was received. Checkout source describes WHERE it was initiated.
 * Do not guess from the order's fulfillment, currency or payment amount.
 */
export function paymentMethodLabel(payment: CustomerPaymentActivity): string {
  const mode = Number(payment.payment_mode);

  // The existing Darzee enum uses ordinal 6=STRIPE and 7=RAZORPAY.
  if (mode === 6) {
    return 'Stripe';
  }

  if (mode === 7) {
    return 'Razorpay';
  }

  const snapshot = String(payment.payment_method_name_snapshot || '').trim();

  if (snapshot && !/^payment$/i.test(snapshot)) {
    return snapshot;
  }

  const legacy: Record<number, string> = {
    1: 'Cash',
    2: 'Bank transfer',
    3: 'Card',
    4: 'UPI',
    5: 'Other',
  };

  return legacy[mode] || 'Payment';
}

export function paymentOriginLabel(payment: CustomerPaymentActivity): string {
  switch (payment.confirmation_source) {
    case 'FIZA_AI':
      return 'Online payment · Fiza AI';
    case 'STOREFRONT':
      return 'Online payment · Storefront';
    case 'DARZEE_POS':
    case 'MANUAL':
      return 'Recorded by merchant';
    default:
      // Unknown and legacy customer checkout sources remain unattributed.
      return '';
  }
}
