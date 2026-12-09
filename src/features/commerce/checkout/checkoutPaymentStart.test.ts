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

const stage = 'https://backend.stage.darzeeapp.com/';
const production = 'https://backend.darzeeapp.com/';

describe('Deferred payment initialization', () => {
  it('accepts same quote with only new TEST gateway identifiers', () => {
    expect(() => assertPaymentInitializationMatchesQuote(quote, payment, stage)).not.toThrow();
  });
  it('rejects changed total, merchant quote or checkout session', () => {
    expect(() =>
      assertPaymentInitializationMatchesQuote(quote, { ...payment, amount: 12400 }, stage)
    ).toThrow();
    expect(() =>
      assertPaymentInitializationMatchesQuote(
        quote,
        { ...payment, checkout_session_id: 'chk_wrong' },
        stage
      )
    ).toThrow();
    expect(() =>
      assertPaymentInitializationMatchesQuote(quote, { ...payment, line_items: [] }, stage)
    ).toThrow();
  });
  it('never allows test checkout to initialize a live payment', () => {
    expect(() =>
      assertPaymentInitializationMatchesQuote(
        quote,
        {
          ...payment,
          razorpay: { key_id: 'rzp_live_abc', razorpay_order_id: 'order_original' },
        },
        stage
      )
    ).toThrow();
  });
  it('accepts server-authorized LIVE on the staging hostname without changing the quote', () => {
    const reviewed: PreparedCustomerCheckout = { ...quote, payment_mode: 'LIVE' };
    const started: PreparedCustomerCheckout = {
      ...payment,
      payment_mode: 'LIVE',
      razorpay: { key_id: 'rzp_live_abc', razorpay_order_id: 'order_original' },
    };

    expect(() => assertPaymentInitializationMatchesQuote(reviewed, started, stage)).not.toThrow();
    expect(() =>
      assertPaymentInitializationMatchesQuote(reviewed, { ...payment, payment_mode: 'LIVE' }, stage)
    ).toThrow();
    expect(() =>
      assertPaymentInitializationMatchesQuote(reviewed, { ...started, payment_mode: 'TEST' }, stage)
    ).toThrow();
    expect(() => assertPaymentInitializationMatchesQuote(quote, started, stage)).toThrow();
  });

  it('accepts a live Razorpay key on the production API', () => {
    const live = {
      ...payment,
      razorpay: { key_id: 'rzp_live_abc', razorpay_order_id: 'order_original' },
    };

    expect(() => assertPaymentInitializationMatchesQuote(quote, live, production)).not.toThrow();
    expect(() => assertPaymentInitializationMatchesQuote(quote, payment, production)).toThrow();
  });

  it('accepts a live Stripe intent on the production API', () => {
    const stripeQuote: PreparedCustomerCheckout = { ...quote, provider: 'STRIPE', currency: 'USD' };
    const started: PreparedCustomerCheckout = {
      ...stripeQuote,
      status: 'PAYMENT_PENDING',
      stripe: {
        stripe_account_id: 'acct_123',
        publish_key: 'pk_live_abc',
        payment_intent_id: 'pi_abc',
        client_secret: 'pi_abc_secret_123',
      },
    };

    expect(() =>
      assertPaymentInitializationMatchesQuote(stripeQuote, started, production)
    ).not.toThrow();
    expect(() => assertPaymentInitializationMatchesQuote(stripeQuote, started, stage)).toThrow();
  });

  it('accepts Stripe with same original snapshot and TEST intent', () => {
    const stripeQuote: PreparedCustomerCheckout = { ...quote, provider: 'STRIPE', currency: 'USD' };
    expect(() =>
      assertPaymentInitializationMatchesQuote(
        stripeQuote,
        {
          ...stripeQuote,
          status: 'PAYMENT_PENDING',
          stripe: {
            stripe_account_id: 'acct_123',
            publish_key: 'pk_test_abc',
            payment_intent_id: 'pi_abc',
            client_secret: 'pi_abc_secret_123',
          },
        },
        stage
      )
    ).not.toThrow();
  });
  it('rejects a different previously started gateway payment', () => {
    expect(() =>
      assertPaymentInitializationMatchesQuote(
        payment,
        {
          ...payment,
          razorpay: { ...payment.razorpay!, razorpay_order_id: 'order_different' },
        },
        stage
      )
    ).toThrow();
  });
});
