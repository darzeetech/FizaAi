import { assertOriginalRecoveryOffer } from './checkoutRecoveryOffer';
import type { MerchantCheckoutRecovery } from './checkoutRecovery';
import type { PreparedCustomerCheckout } from './customerCheckoutApi';

const original: MerchantCheckoutRecovery = {
  idempotencyKey: 'original-key',
  checkoutSessionId: 'chk_original',
  itemLineIds: ['one', 'two', 'three'],
  createdAt: 100,
};

function prepared(): PreparedCustomerCheckout {
  return {
    checkout_session_id: 'chk_original',
    status: 'PAYMENT_PENDING',
    provider: 'RAZORPAY',
    currency: 'INR',
    amount: 12500,
    items_subtotal: 12500,
    items_total: 12500,
    tax_total: 0,
    shipping_charge: 0,
    line_items: [
      { item_index: 0, quantity: 1, amount_before_tax: 8100, tax_amount: 0, total: 8100 },
      { item_index: 1, quantity: 1, amount_before_tax: 2400, tax_amount: 0, total: 2400 },
      { item_index: 2, quantity: 1, amount_before_tax: 2000, tax_amount: 0, total: 2000 },
    ],
    razorpay: { key_id: 'rzp_test_123', razorpay_order_id: 'order_original' },
  };
}

describe('Interrupted original Razorpay checkout safety', () => {
  it('allows only verified original session/quote/test gateway to reopen', () => {
    expect(() => assertOriginalRecoveryOffer(original, prepared())).not.toThrow();
  });
  it('rejects a different checkout session and live provider key', () => {
    expect(() =>
      assertOriginalRecoveryOffer(original, {
        ...prepared(),
        checkout_session_id: 'chk_new',
      })
    ).toThrow(/original payment session/i);
    expect(() =>
      assertOriginalRecoveryOffer(original, {
        ...prepared(),
        razorpay: { key_id: 'rzp_live_wrong', razorpay_order_id: 'order_original' },
      })
    ).toThrow(/original payment session/i);
  });
  it('rejects wrong amount and missing immutable line price details', () => {
    expect(() =>
      assertOriginalRecoveryOffer(original, {
        ...prepared(),
        amount: 10,
      })
    ).toThrow();
    expect(() =>
      assertOriginalRecoveryOffer(original, {
        ...prepared(),
        line_items: [],
      })
    ).toThrow();
  });
  it('allows only original TEST Stripe PaymentIntent details', () => {
    const intent: PreparedCustomerCheckout = {
      ...prepared(),
      provider: 'STRIPE',
      currency: 'USD',
      razorpay: undefined,
      stripe: {
        payment_intent_id: 'pi_original',
        client_secret: 'pi_original_secret_test',
        stripe_account_id: 'acct_original',
        publish_key: 'pk_test_123',
      },
    };
    expect(() => assertOriginalRecoveryOffer(original, intent)).not.toThrow();
    expect(() =>
      assertOriginalRecoveryOffer(original, {
        ...intent,
        stripe: { ...intent.stripe!, publish_key: 'pk_live_123' },
      })
    ).toThrow();
  });
  it('rejects missing original or status other than PAYMENT_PENDING', () => {
    expect(() =>
      assertOriginalRecoveryOffer(
        {
          ...original,
          checkoutSessionId: undefined,
        },
        prepared()
      )
    ).toThrow();
    expect(() =>
      assertOriginalRecoveryOffer(original, {
        ...prepared(),
        status: 'COMPLETED',
      })
    ).toThrow();
  });
});
