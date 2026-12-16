import { getValueFromLocalStorage } from '../../../utils/common';
import { commerceEnvironment } from '../api/commerceEnvironment';

export type ApprovedManualMethod = {
  display_name: string;
  payment_mode?: string | null;
  provider_label?: string | null;
  country_code?: string | null;
  payment_identifier?: string | null;
  payment_link?: string | null;
  qr_preview_url?: string | null;
  preferred_instruction?: string | null;
};

export type ExistingOrderManualMethods = {
  order_id: number;
  balance_due: number;
  currency?: string | null;
  online_payment_enabled: boolean;
  requires_merchant_confirmation: boolean;
  manual_methods: ApprovedManualMethod[];
};

/**
 * docs/fiza-existing-order-manual-methods-v1.md:
 * Only authenticated, order-scoped customer reads. Merchant's POS method API
 * must never be called from Fiza and no payment is confirmed by this request.
 */
export async function loadExistingOrderManualMethods(
  username: string,
  orderId: number
): Promise<ExistingOrderManualMethods | null> {
  if (!username.trim() || !Number.isSafeInteger(orderId) || orderId <= 0) {
    return null;
  }
  const saved = getValueFromLocalStorage('userToken') || getValueFromLocalStorage('token');
  const token = typeof saved === 'string' ? saved.trim() : '';

  if (!token) {
    return null;
  }

  const base = String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');

  if (
    !/^https:\/\//.test(base) ||
    !['backend.stage.darzeeapp.com', 'backend.darzeeapp.com'].includes(new URL(base).hostname)
  ) {
  if (!commerceEnvironment(base)) {
    return null;
  }

  const response = await fetch(
    `${base}/customer/commerce/${encodeURIComponent(
      username
    )}/orders/${orderId}/balance-payment/methods`,
    {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
    }
  );

  // Existing staging can lag the optional backend contract. Never display
  // unverified payment instructions or fall back to merchant-only endpoints.
  if (
    response.status === 404 ||
    response.status === 401 ||
    response.status === 403 ||
    response.status === 409
  ) {
    return null;
  }

  if (!response.ok) {
    throw new Error('Receiving methods are temporarily unavailable.');
  }
  const data = await response.json();

  if (
    !data ||
    data.order_id !== orderId ||
    !Array.isArray(data.manual_methods) ||
    !Number.isFinite(Number(data.balance_due)) ||
    data.requires_merchant_confirmation !== true
  ) {
    return null;
  }

  return data as ExistingOrderManualMethods;
}
