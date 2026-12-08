import { paymentMethodLabel, paymentOriginLabel } from './paymentPresentation';

describe('My Orders ledger payment presentation', () => {
  it('names Stripe and Razorpay from Darzee payment-mode values', () => {
    expect(paymentMethodLabel({ payment_mode: 6 })).toBe('Stripe');
    expect(paymentMethodLabel({ payment_mode: 7 })).toBe('Razorpay');
    expect(
      paymentMethodLabel({
        payment_mode: 6,
        payment_method_name_snapshot: 'Payment',
      })
    ).toBe('Stripe');
  });

  it('retains saved merchant manual methods and legacy modes', () => {
    expect(
      paymentMethodLabel({
        payment_mode: 5,
        payment_method_name_snapshot: 'Venmo',
      })
    ).toBe('Venmo');
    expect(paymentMethodLabel({ payment_mode: 4 })).toBe('UPI');
    expect(paymentMethodLabel({ payment_mode: null })).toBe('Payment');
  });

  it('only attributes source when the backend recorded it', () => {
    expect(paymentOriginLabel({ confirmation_source: 'FIZA_AI' })).toBe('Online payment · Fiza AI');
    expect(paymentOriginLabel({ confirmation_source: 'STOREFRONT' })).toBe(
      'Online payment · Storefront'
    );
    expect(paymentOriginLabel({ confirmation_source: 'MANUAL' })).toBe('Recorded by merchant');
    expect(paymentOriginLabel({ confirmation_source: 'CUSTOMER_CHECKOUT' })).toBe('');
    expect(paymentOriginLabel({})).toBe('');
  });
});
