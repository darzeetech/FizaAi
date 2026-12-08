import { getValueFromLocalStorage } from '../../../utils/common';

/**
 * Global consumer history uses only the OTP Bearer token as identity.
 * Do not use the generic POS API client, which can add x-boutique-id.
 * Do not send a phone number, customer ID or boutique ID.
 */
export async function consumerHistoryGet<T>(
  path: '/consumer/orders' | '/consumer/addresses' | '/consumer/review-opportunities',
  params?: {
    page?: number;
    size?: number;
    search?: string;
    business?: string;
    status?: string;
    due_only?: boolean;
  }
): Promise<T> {
  const raw = getValueFromLocalStorage('userToken') || getValueFromLocalStorage('token');
  const token = typeof raw === 'string' ? raw.trim() : '';

  if (!token) {
    throw new Error('Sign in to Fiza with OTP to view your records.');
  }
  const base = String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');

  if (!/^https?:\/\//.test(base)) {
    throw new Error('Fiza customer account API is not configured.');
  }

  // Isolated customer-commerce experiment. Do not access production APIs.
  if (new URL(base).hostname !== 'backend.stage.darzeeapp.com') {
    throw new Error('Fiza customer history is available for staging testing only.');
  }
  const query =
    path === '/consumer/orders'
      ? `?page=${Math.max(0, Math.floor(Number(params?.page || 0)))}&size=${Math.min(
          50,
          Math.max(1, Math.floor(Number(params?.size || 50)))
        )}`
      : '';
  const filteredQuery =
    path === '/consumer/orders'
      ? query +
        (params?.search ? '&search=' + encodeURIComponent(params.search) : '') +
        (params?.business ? '&business=' + encodeURIComponent(params.business) : '') +
        (params?.status && params.status !== 'all'
          ? '&status=' + encodeURIComponent(params.status)
          : '') +
        (params?.due_only ? '&due_only=true' : '')
      : query;
  const response = await fetch(`${base}${path}${filteredQuery}`, {
    method: 'GET',
    cache: 'no-store',
    headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
  });
  const payload = await response.json().catch(() => null);

  if (response.status === 401 || response.status === 403) {
    throw new Error('Your verified Fiza session has expired. Please sign in again.');
  }

  if (response.status === 404) {
    throw new Error('Customer history is not deployed on Darzee staging yet.');
  }

  if (response.status === 409) {
    throw new Error(
      'Darzee found duplicate customer records for this verified account. Please contact support to resolve them.'
    );
  }

  if (!response.ok) {
    throw new Error(
      payload?.message || `Unable to load customer history (HTTP ${response.status})`
    );
  }

  return payload as T;
}
