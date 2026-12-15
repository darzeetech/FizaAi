import { assertPaymentInitializationMatchesQuote } from './checkoutPaymentStart';
import type { PreparedCustomerCheckout } from './customerCheckoutApi';

const quote: PreparedCustomerCheckout = {
  checkout_session_id: 'chk_saved',
  status: 'READY_TO_PAY',
  provider: 'RAZORPAY',
  currency: 'INR',
  amount: 12500,
  items_subtotal: 12500,
  items_total: 12500,
  shipping_charge: 0,
  tax_total: 0,
  line_items: [
    { item_index: 0, quantity: 1, amount_before_tax: 8100, tax_amount: 0, total: 8100 },
    { item_index: 1, quantity: 1, amount_before_tax: 2400, tax_amount: 0, total: 2400 },
    { item_index: 2, quantity: 1, amount_before_tax: 2000, tax_amount: 0, total: 2000 },
  ],
};
const payment: PreparedCustomerCheckout = {
  ...quote,
  status: 'PAYMENT_PENDING',
  razorpay: { key_id: 'rzp_test_abc', razorpay_order_id: 'order_original' },
};

describe('Deferred payment initialization', () => {
  it.each(['rzp_test_abc', 'rzp_live_abc'])(
    'accepts backend-issued Razorpay key %s without payment mode metadata',
    (key) => {
      expect(() =>
        assertPaymentInitializationMatchesQuote(quote, {
          ...payment,
          razorpay: { key_id: key, razorpay_order_id: 'order_original' },
        })
      ).not.toThrow();
    }
  );

  it('does not gate payment on quote/start mode metadata', () => {
    expect(() =>
      assertPaymentInitializationMatchesQuote(
        { ...quote, payment_mode: 'TEST' },
        {
          ...payment,
          payment_mode: 'LIVE',
          razorpay: { key_id: 'rzp_live_abc', razorpay_order_id: 'order_original' },
        }
      )
    ).not.toThrow();
  });

  it('rejects changed total, merchant quote or checkout session', () => {
    expect(() =>
      assertPaymentInitializationMatchesQuote(quote, { ...payment, amount: 12400 })
    ).toThrow();
    expect(() =>
      assertPaymentInitializationMatchesQuote(quote, {
        ...payment,
        checkout_session_id: 'chk_wrong',
      })
    ).toThrow();
    expect(() =>
      assertPaymentInitializationMatchesQuote(quote, { ...payment, line_items: [] })
    ).toThrow();
  });

  it('rejects a missing Razorpay key', () => {
    expect(() =>
      assertPaymentInitializationMatchesQuote(quote, {
        ...payment,
        razorpay: { key_id: '', razorpay_order_id: 'order_original' },
      })
    ).toThrow('configuration is incomplete');
  });

  it.each(['pk_live_abc', 'pk_test_abc'])(
    'accepts backend-issued Stripe key %s without mode metadata',
    (key) => {
      const stripeQuote: PreparedCustomerCheckout = {
        ...quote,
        provider: 'STRIPE',
        currency: 'USD',
      };

      expect(() =>
        assertPaymentInitializationMatchesQuote(stripeQuote, {
          ...stripeQuote,
          status: 'PAYMENT_PENDING',
          stripe: {
            stripe_account_id: 'acct_123',
            publish_key: key,
            payment_intent_id: 'pi_abc',
            client_secret: 'pi_abc_secret_123',
          },
        })
      ).not.toThrow();
    }
  );

  it('rejects missing Stripe gateway fields', () => {
    const stripeQuote: PreparedCustomerCheckout = { ...quote, provider: 'STRIPE', currency: 'USD' };

    expect(() =>
      assertPaymentInitializationMatchesQuote(stripeQuote, {
        ...stripeQuote,
        status: 'PAYMENT_PENDING',
        stripe: {
          stripe_account_id: 'acct_123',
          publish_key: '',
          payment_intent_id: 'pi_abc',
          client_secret: 'pi_abc_secret_123',
        },
      })
    ).toThrow('configuration is incomplete');
  });

  it('rejects a different previously started gateway payment', () => {
    expect(() =>
      assertPaymentInitializationMatchesQuote(payment, {
        ...payment,
        razorpay: { ...payment.razorpay!, razorpay_order_id: 'order_different' },
      })
    ).toThrow();
  });
});
