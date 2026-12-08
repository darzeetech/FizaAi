import { assertCheckoutPriceReview } from './checkoutPriceReview';
import type { PreparedCustomerCheckout } from './customerCheckoutApi';

const invoice: PreparedCustomerCheckout = {
  checkout_session_id: 'chk_stage_1',
  status: 'PAYMENT_PENDING',
  provider: 'STRIPE',
  currency: 'USD',
  amount: 21.49,
  shipping_charge: 1.5,
  items_subtotal: 18.99,
  tax_total: 1,
  items_total: 19.99,
  line_items: [
    {
      item_index: 0,
      name: 'Product',
      quantity: 1,
      amount_before_tax: 18.99,
      tax_amount: 1,
      total: 19.99,
      tax_components: [{ name: 'Sales Tax', rate_percent: 5.27, amount: 1 }],
    },
  ],
};

describe('server-authoritative checkout tax review', () => {
  it('accepts a consistent USD decimal tax and shipping breakup', () => {
    expect(assertCheckoutPriceReview(invoice, 1)).toEqual({
      subtotal: 18.99,
      tax: 1,
      itemsTotal: 19.99,
      shipping: 1.5,
      amount: 21.49,
    });
  });

  it('stops payment when the backend tax breakdown is not yet deployed', () => {
    expect(() => assertCheckoutPriceReview({ ...invoice, line_items: undefined }, 1)).toThrow(
      'not ready'
    );
  });

  it('stops payment on a mismatched final charge', () => {
    expect(() => assertCheckoutPriceReview({ ...invoice, amount: 1 }, 1)).toThrow(
      'did not reconcile'
    );
  });

  it('stops payment on a mismatched line tax', () => {
    expect(() =>
      assertCheckoutPriceReview(
        {
          ...invoice,
          line_items: [{ ...invoice.line_items![0], tax_amount: 100 }],
        },
        1
      )
    ).toThrow('item tax breakdown');
  });
});
