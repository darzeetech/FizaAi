import { getValueFromLocalStorage } from '../../../utils/common';
import { commerceEnvironment } from '../api/commerceEnvironment';

/**
 * The merchant username + Darzee Order ID come only from the authenticated
 * /consumer/orders result. The API re-authorizes the order against the
 * verified global User and the merchant's customer mapping.
 * Never use a POS merchant token, boutique ID, phone or customer ID here.
 */
export type CustomerOrderItem = {
  id: number;
  outfit_type_name?: string | null;
  outfit_alias?: string | null;
  outfit_type?: string | null;
  custom_outfit_measurement_revision_id?: number | null;
  outfit_type_image_link?: string | null;
  item_quantity?: number | null;
  item_price_including_taxes?: number | null;
  item_price?: number | null;
  currency?: string | null;
  status?: string | null;
  delivery_date?: string | null;
  order_type?: string | null;
  special_instructions?: string | null;
  inspiration?: string | null;
  pieces?: number | null;
  cloth_image_file_details?: unknown;
  audio_file_details?: unknown;
  measurement_details?: unknown;
  order_item_stitch_options?: unknown;
  new_stitch_options_state?: unknown;
  readymade_variant_details?: unknown;
  ready_made_outfit_meta?: unknown;
  custom_outfit_meta?: unknown;
  price_breakup_summary_list?: unknown;
};

export type CustomerPaymentActivity = {
  id?: number;
  amount?: number | null;
  currency?: string | null;
  payment_date?: string | null;
  created_at?: string | null;
  payment_mode?: number | null;
  /** Server-authored payment origin; never infer from the card network. */
  confirmation_source?: string | null;
  payment_method_name_snapshot?: string | null;
  external_payment_reference?: string | null;
  payment_note?: string | null;
};

export type CustomerOrderDetail = {
  fulfillment_status?: string | null;
  fulfillment_status_label?: string | null;
  total_items?: number | null;
  delivered_items?: number | null;
  completed_items?: number | null;
  in_transit_items?: number | null;
  order?: {
    order_id?: number;
    boutique_order_id?: number;
    order_status?: string | null;
    order_amount_details?: Record<string, unknown> | null;
  };
  items?: CustomerOrderItem[];
  /** Set only when Darzee had to skip optional rich item enrichment. */
  item_details_partial?: boolean;
  payment_activity?: CustomerPaymentActivity[];
};

/**
 * docs/fiza-consumer-order-detail-route-v1.md: FIZA_AI orders use the new
 * server-authorized /consumer detail route. The Storefront-only endpoint stays
 * unchanged for WALK_IN, DARZEE_POS and STOREFRONT orders.
 */
export async function loadCustomerOrderDetail(
  username: string,
  orderId: number,
  orderSource?: 'FIZA_AI' | 'STOREFRONT' | 'DARZEE_POS' | null
): Promise<CustomerOrderDetail> {
  if (
    (orderSource !== 'FIZA_AI' && !username.trim()) ||
    !Number.isSafeInteger(orderId) ||
    orderId < 1
  ) {
    throw new Error('This business order does not have a valid detail link.');
  }

  const stored = getValueFromLocalStorage('userToken') || getValueFromLocalStorage('token');
  const token = typeof stored === 'string' ? stored.trim() : '';

  if (!token) {
    throw new Error('Sign in to Fiza with OTP to see your order details.');
  }

  const base = String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');

  if (!commerceEnvironment(base)) {
    throw new Error('Secure customer order details require an approved Darzee API environment.');
  }

  const response = await fetch(
    orderSource === 'FIZA_AI'
      ? `${base}/consumer/orders/${orderId}/details`
      : `${base}/customer/commerce/${encodeURIComponent(username)}/orders/${orderId}`,
    {
      method: 'GET',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
      },
    }
  );

  const payload = await response.json().catch(() => null);

  if (response.status === 401 || response.status === 403) {
    throw new Error('Your customer session expired. Sign in to Fiza again.');
  }

  if (response.status === 404) {
    throw new Error('This order is not available for your verified Fiza account.');
  }

  if (response.status === 409) {
    throw new Error('This business has conflicting customer records. Please contact the business.');
  }

  if (response.status >= 500) {
    throw new Error("Darzee could not load this order's details right now. Please retry shortly.");
  }

  if (!response.ok) {
    throw new Error(
      payload?.message ||
        payload?.detail ||
        `Could not load order details (HTTP ${response.status}).`
    );
  }

  if (!payload || typeof payload !== 'object') {
    throw new Error('Darzee returned an invalid order detail response.');
  }

  return payload as CustomerOrderDetail;
}
