import type { ConsumerOrderSummary } from './types';
import { fulfillmentFromOrder } from './orderFulfillment';

export type OrderListFilter = 'all' | 'active' | 'delivered' | 'due';
export type OrderListSort = 'recent' | 'oldest' | 'amount_high';

export function orderTimestamp(order: ConsumerOrderSummary): number {
  const raw = order.order_date || order.created_at;

  if (!raw) {
    return 0;
  }
  const parsed = Date.parse(raw);

  return Number.isFinite(parsed) ? parsed : 0;
}

export function isOrderDelivered(order: ConsumerOrderSummary): boolean {
  if (order.fulfillment_status) {
    return order.fulfillment_status.toUpperCase() === 'DELIVERED';
  }
  const status = String(order.order_status || order.status_label || '').toLowerCase();

  return /deliver/.test(status);
}

export function isOrderActive(order: ConsumerOrderSummary): boolean {
  const status = String(order.order_status || order.status_label || '').toLowerCase();

  return !isOrderDelivered(order) && !/cancel|reject|return|refund/.test(status);
}

/**
 * docs/fiza-my-orders-payment-presentation-v1.md:
 * Source is backend-verified order provenance, NEVER fulfillment or payment mode.
 * Missing evidence stays unlabeled rather than guessing POS for older orders.
 */
export function orderSourceLabel(order: ConsumerOrderSummary): string {
  switch (order.order_source) {
    case 'DARZEE_POS':
      return 'In-store · POS';
    case 'STOREFRONT':
      return 'Storefront';
    case 'FIZA_AI':
      return 'Fiza AI';
    default:
      return '';
  }
}

export function orderFulfilmentLabel(order: ConsumerOrderSummary): string {
  const fulfilment = String(order.fulfilment_type || '')
    .trim()
    .toLowerCase();

  if (/delivery|ship/.test(fulfilment)) {
    return 'Delivery';
  }

  if (/pickup|pick.up/.test(fulfilment)) {
    return 'Pickup';
  }

  return '';
}

export function selectVisibleOrders(
  orders: ConsumerOrderSummary[],
  filters: {
    text: string;
    business: string;
    status: OrderListFilter;
    sort: OrderListSort;
  }
): ConsumerOrderSummary[] {
  const query = filters.text.trim().toLowerCase();

  return orders
    .filter((order) => {
      if (filters.business && order.business?.username !== filters.business) {
        return false;
      }

      if (filters.status === 'due' && Number(order.pending_amount || 0) <= 0.009) {
        return false;
      }

      if (filters.status === 'active' && !isOrderActive(order)) {
        return false;
      }

      if (filters.status === 'delivered' && !isOrderDelivered(order)) {
        return false;
      }

      if (!query) {
        return true;
      }
      const searchText = [
        order.order_id,
        order.boutique_order_id,
        order.business?.name,
        order.business?.username,
        order.order_status,
        order.status_label,
        fulfillmentFromOrder(order).label,
      ]
        .filter((v) => v != null)
        .join(' ')
        .toLowerCase();

      return searchText.includes(query);
    })
    .sort((a, b) => {
      if (filters.sort === 'amount_high') {
        return (
          Number(b.total_amount || 0) - Number(a.total_amount || 0) ||
          orderTimestamp(b) - orderTimestamp(a)
        );
      }
      const dates = orderTimestamp(b) - orderTimestamp(a);
      const order = dates || b.order_id - a.order_id;

      return filters.sort === 'oldest' ? -order : order;
    });
}
