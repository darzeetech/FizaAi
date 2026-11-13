import { orderFulfilmentLabel, orderSourceLabel, selectVisibleOrders } from './orderPresentation';
import type { ConsumerOrderSummary } from './types';

const orders: ConsumerOrderSummary[] = [
  {
    order_id: 1,
    boutique_order_id: 947,
    order_date: '2024-04-07',
    order_status: 'Accepted',
    pending_amount: 2000,
    total_amount: 2000,
    business: { username: 'diamond', name: 'Diamond Boutique' },
  },
  {
    order_id: 2,
    boutique_order_id: 1695,
    order_date: '2026-10-03',
    order_status: 'Accepted',
    pending_amount: 0,
    total_amount: 9232.84,
    business: { username: 'diamond', name: 'Diamond Boutique' },
  },
  {
    order_id: 3,
    boutique_order_id: 1600,
    order_date: '2025-03-31',
    order_status: 'Delivered',
    pending_amount: 10100,
    total_amount: 10500,
    business: { username: 'darzee', name: 'Darzee' },
  },
];

const select = (
  options: Partial<{
    text: string;
    business: string;
    status: 'all' | 'active' | 'delivered' | 'due';
    sort: 'recent' | 'oldest' | 'amount_high';
  }> = {}
) =>
  selectVisibleOrders(orders, {
    text: '',
    business: '',
    status: 'all',
    sort: 'recent',
    ...options,
  });

describe('Fiza unified orders filters', () => {
  it('shows most recent orders first, even when API results are out of order', () => {
    expect(select().map((order) => order.order_id)).toEqual([2, 3, 1]);
    expect(select({ sort: 'oldest' }).map((order) => order.order_id)).toEqual([1, 3, 2]);
  });
  it('filters due and delivered independently', () => {
    expect(select({ status: 'due' }).map((order) => order.order_id)).toEqual([3, 1]);
    expect(select({ status: 'delivered' }).map((order) => order.order_id)).toEqual([3]);
  });
  it('filters specific merchants and searches order numbers', () => {
    expect(select({ business: 'diamond', text: '1695' }).map((order) => order.order_id)).toEqual([
      2,
    ]);
    expect(select({ text: 'darzee' }).map((order) => order.order_id)).toEqual([3]);
  });
  it('uses item-derived delivered status instead of legacy Accepted in My Orders', () => {
    const deliveredItemOrder: ConsumerOrderSummary = {
      order_id: 42,
      order_status: 'Accepted',
      status_label: 'Accepted',
      fulfillment_status: 'DELIVERED',
      fulfillment_status_label: 'Delivered',
      total_items: 1,
      delivered_items: 1,
    };
    const visible = (status: 'active' | 'delivered') =>
      selectVisibleOrders([deliveredItemOrder], { text: '', business: '', status, sort: 'recent' });
    expect(visible('delivered')).toHaveLength(1);
    expect(visible('active')).toHaveLength(0);
  });

  it('uses backend order provenance without mistaking delivery for a sale channel', () => {
    expect(orderSourceLabel({ order_id: 10, fulfilment_type: 'DELIVERY' })).toBe('');
    expect(orderSourceLabel({ order_id: 11, order_source: 'DARZEE_POS' })).toBe('In-store · POS');
    expect(orderSourceLabel({ order_id: 12, order_source: 'STOREFRONT' })).toBe('Storefront');
    expect(orderSourceLabel({ order_id: 13, order_source: 'FIZA_AI' })).toBe('Fiza AI');
    expect(orderFulfilmentLabel({ order_id: 14, fulfilment_type: 'DELIVERY' })).toBe('Delivery');
    expect(orderFulfilmentLabel({ order_id: 15, fulfilment_type: 'PICKUP' })).toBe('Pickup');
  });
});
