import { api } from '../../utils/apiRequest';
import { readFizaCheckoutOwner } from '../commerce/checkout/checkoutOwner';

/**
 * docs/fiza-notification-direct-approval-destination-qa-v1.md
 * Resolve a historical approval from the verified customer's saved approval ID.
 * Never scan public merchants or guess a boutique from its position in a feed.
 * CHECKED_OUT approvals still open the original design popup; no automatic order redirect.
 */
export type NotificationDestination = {
  kind: 'approval';
  username: string;
  name: string;
  approvalId: number;
  status: string;
  completedOrderId: number | null;
};

export async function resolveNotificationDestination(
  approvalId: number,
  expectedBoutiqueId: number
): Promise<NotificationDestination | null> {
  if (
    !Number.isSafeInteger(approvalId) ||
    approvalId < 1 ||
    !Number.isSafeInteger(expectedBoutiqueId) ||
    expectedBoutiqueId < 1
  ) {
    return null;
  }
  const owner = readFizaCheckoutOwner();

  if (!owner?.startsWith('verified:')) {
    return null;
  }

  try {
    const response = await api.getRequest(`customer/marketplace-design-history/${approvalId}`);

    if (readFizaCheckoutOwner() !== owner || !response?.status) {
      return null;
    }
    const entry = response.data;

    // Defend the UI from stale, mismatched or unexpected server records.
    if (
      Number(entry?.approvalId) !== approvalId ||
      Number(entry?.boutiqueId) !== expectedBoutiqueId
    ) {
      return null;
    }
    const orderId = Number(entry?.completedOrderId);
    const username = String(entry?.businessUsername || '');

    if (!/^[a-zA-Z0-9._-]{1,90}$/.test(username)) {
      return null;
    }

    return {
      kind: 'approval',
      username,
      name: String(entry?.businessName || username).slice(0, 140),
      approvalId,
      status: String(entry?.approvalStatus || ''),
      completedOrderId:
        entry?.approvalStatus === 'CHECKED_OUT' && Number.isSafeInteger(orderId) && orderId > 0
          ? orderId
          : null,
    };
  } catch {
    // Wrong-owner approval, deleted merchant or unavailable backend fails closed.
    return null;
  }
}
