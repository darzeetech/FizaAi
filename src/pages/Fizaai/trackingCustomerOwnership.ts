import { getValueFromLocalStorage } from '../../utils/common';
import { commerceEnvironment } from '../../features/commerce/api/commerceEnvironment';

export type TrackingVerifiedContext = {
  order_id: number;
  first_name?: string | null;
  last_name?: string | null;
  gender?: string | null;
  age?: number | null;
  can_preview_review: boolean;
};

export type TrackingLinkResult = {
  state: 'linked' | 'pending_merchant_approval' | 'invalid_code';
  method?: 'verified_phone' | 'private_claim' | 'merchant_approval';
  attempts_left?: number;
};

export function trackingIdentityErrorMessage(status: number, detail: string): string {
  if (status === 404 && /No static resource|No handler found/i.test(detail)) {
    return 'Customer order linking is not deployed on this Darzee server yet. Your review remains unpublished.';
  }

  if (status === 404) {
    return 'This Fiza account could not be matched to this Darzee order. Sign in with the customer phone or ask the business to verify the order.';
  }

  if (status === 401 || status === 403) {
    return 'Your Fiza customer session has expired. Sign in again to continue.';
  }

  if (status === 409) {
    return 'The customer account or order is already linked elsewhere, or has an unresolved claim. Please contact the business.';
  }

  if (status === 410) {
    return 'Your private order claim code has expired. Ask the business for a new one.';
  }

  if (status === 429) {
    return 'Too many incorrect claim codes. Ask the business to issue a new code.';
  }

  return detail || `Darzee could not verify this customer order (HTTP ${status}).`;
}

/**
 * Customer-only tracking access. Never forward merchant/POS x-boutique-id or
 * read arbitrary customer/boutique ID from the URL. A public tracking URL is
 * context only; the server independently verifies the OTP Bearer identity.
 */
async function requestTrackingCustomer<T>(
  trackingId: string,
  operation: 'review-context' | 'link',
  claimCode?: string
): Promise<T> {
  if (!trackingId.trim()) {
    throw new Error('The tracking link is incomplete.');
  }
  const raw = getValueFromLocalStorage('userToken') || getValueFromLocalStorage('token');
  const token = typeof raw === 'string' ? raw.trim() : '';

  if (!token) {
    throw new Error('Verify your phone with Fiza AI to continue.');
  }

  const base = String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');

  if (!commerceEnvironment(base)) {
    throw new Error(
      'Customer tracking verification is not configured for an approved Darzee environment.'
    );
  }

  const response = await fetch(
    `${base}/customer/tracking/${encodeURIComponent(trackingId)}/${operation}`,
    {
      method: operation === 'link' ? 'POST' : 'GET',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${token}`,
        ...(operation === 'link' ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(operation === 'link'
        ? {
            body: JSON.stringify(claimCode ? { claim_code: claimCode } : {}),
          }
        : {}),
    }
  );
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = String(payload?.detail || payload?.message || '');
    throw new Error(trackingIdentityErrorMessage(response.status, detail));
  }

  if (!payload || typeof payload !== 'object') {
    throw new Error('Darzee returned an invalid customer verification response.');
  }

  return payload as T;
}

export function linkTrackingCustomerOrder(trackingId: string, claimCode?: string) {
  return requestTrackingCustomer<TrackingLinkResult>(trackingId, 'link', claimCode);
}

export function getTrackingVerifiedContext(trackingId: string) {
  return requestTrackingCustomer<TrackingVerifiedContext>(trackingId, 'review-context');
}
