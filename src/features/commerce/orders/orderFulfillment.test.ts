import {
  fulfillmentFromOrder,
  fulfillmentFromDetail,
  fulfillmentProgress,
} from './orderFulfillment';
import type { ConsumerOrderSummary } from './types';

const order: ConsumerOrderSummary = {
  order_id: 1624,
  order_status: 'Accepted',
  status_label: 'Accepted',
};

describe('Fiza item-derived fulfillment', () => {
  it('uses backend DELIVERED even when merchant order is still Accepted', () => {
    const derived = fulfillmentFromOrder({
      ...order,
      fulfillment_status: 'DELIVERED',
      fulfillment_status_label: 'Delivered',
      total_items: 1,
      delivered_items: 1,
    });
    expect(derived.label).toBe('Delivered');
    expect(fulfillmentProgress(derived)).toBe('1 of 1 items delivered');
  });

  it('shows partially delivered rather than fully delivered', () => {
    const derived = fulfillmentFromOrder({
      ...order,
      fulfillment_status: 'PARTIALLY_DELIVERED',
      total_items: 3,
      delivered_items: 2,
    });
    expect(derived.label).toBe('Partially delivered');
    expect(fulfillmentProgress(derived)).toBe('2 of 3 items delivered');
  });

  it('uses secure detail item statuses while older staging only returns stored Accepted', () => {
    const detail = fulfillmentFromDetail(
      {
        items: [
          { id: 1, status: 'Delivered' },
          { id: 2, status: 'In Transit' },
          { id: 3, status: 'Completed' },
        ],
      },
      order
    );
    expect(detail.label).toBe('Partially delivered');
    expect(detail.totalItems).toBe(3);
    expect(detail.deliveredItems).toBe(1);
  });

  it('shows completed, in transit, and avoids claiming delivery before all items are delivered', () => {
    expect(fulfillmentFromDetail({ items: [{ id: 1, status: 'Completed' }] }, order).key).toBe(
      'COMPLETED'
    );
    expect(fulfillmentFromDetail({ items: [{ id: 1, status: 'In transit' }] }, order).key).toBe(
      'IN_TRANSIT'
    );
    expect(
      fulfillmentFromDetail(
        {
          items: [
            { id: 1, status: 'Accepted' },
            { id: 2, status: 'Delivered' },
          ],
        },
        order
      ).key
    ).toBe('PARTIALLY_DELIVERED');
  });

  it('falls back to stored status only if item detail and derived data are absent', () => {
    expect(fulfillmentFromDetail({ items: [] }, order).label).toBe('Accepted');
  });
});
