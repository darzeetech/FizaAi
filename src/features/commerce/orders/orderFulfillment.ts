import type { ConsumerOrderSummary } from './types';
import type { CustomerOrderDetail } from './customerOrderDetail';

export type FulfillmentDisplay = {
  key: string;
  label: string;
  totalItems: number | null;
  deliveredItems: number | null;
};

const numberOrNull = (value: unknown): number | null =>
  Number.isSafeInteger(value) && Number(value) >= 0 ? Number(value) : null;

const labelFor = (status: string): string => {
  const labels: Record<string, string> = {
    DELIVERED: 'Delivered',
    PARTIALLY_DELIVERED: 'Partially delivered',
    IN_TRANSIT: 'In transit',
    COMPLETED: 'Completed',
    IN_PROGRESS: 'In progress',
    ACCEPTED: 'Accepted',
  };

  return labels[status] || 'In progress';
};

export function fulfillmentFromOrder(order: ConsumerOrderSummary): FulfillmentDisplay {
  const status = String(order.fulfillment_status || '').toUpperCase();
  const legacy = order.status_label || order.order_status || 'Order';
  const total = numberOrNull(order.total_items);
  const delivered = numberOrNull(order.delivered_items);

  return {
    key: status || String(order.order_status || '').toUpperCase(),
    label: status ? order.fulfillment_status_label || labelFor(status) : legacy,
    totalItems: total,
    deliveredItems: delivered,
  };
}

/** When older staging lacks summary fields, derive only the currently fetched
 * detail's display from its known item states. Never change review eligibility. */
export function fulfillmentFromDetail(
  detail: CustomerOrderDetail,
  fallback: ConsumerOrderSummary
): FulfillmentDisplay {
  const backendKey = String(detail.fulfillment_status || '').toUpperCase();

  if (backendKey) {
    return {
      key: backendKey,
      label: detail.fulfillment_status_label || labelFor(backendKey),
      totalItems: numberOrNull(detail.total_items),
      deliveredItems: numberOrNull(detail.delivered_items),
    };
  }
  const states = (detail.items || []).map((item) =>
    String(item.status || '')
      .trim()
      .toUpperCase()
      .replace(/[ -]+/g, '_')
  );

  if (!states.length || states.some((status) => !status)) {
    return fulfillmentFromOrder(fallback);
  }
  const total = states.length;
  const delivered = states.filter((status) => status === 'DELIVERED').length;
  const complete = states.filter((status) =>
    ['DELIVERED', 'IN_TRANSIT', 'COMPLETED', 'READY_FOR_PICKUP', 'READY_TO_SHIP'].includes(status)
  ).length;
  const transit = states.filter((status) => status === 'IN_TRANSIT').length;
  const key =
    delivered === total
      ? 'DELIVERED'
      : delivered > 0
        ? 'PARTIALLY_DELIVERED'
        : transit === total
          ? 'IN_TRANSIT'
          : complete === total
            ? 'COMPLETED'
            : complete > 0 ||
                states.some((status) => /IN_PROGRESS|CUTTING|STITCHING|FINISHING/.test(status))
              ? 'IN_PROGRESS'
              : 'ACCEPTED';

  return { key, label: labelFor(key), totalItems: total, deliveredItems: delivered };
}

export function fulfillmentProgress(display: FulfillmentDisplay): string | null {
  if (display.totalItems == null || display.totalItems <= 0 || display.deliveredItems == null) {
    return null;
  }

  return `${display.deliveredItems} of ${display.totalItems} items delivered`;
}
