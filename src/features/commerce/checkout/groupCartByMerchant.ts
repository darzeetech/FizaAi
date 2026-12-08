import type { FizaCartDraft } from '../cart/types';
import type { FizaMerchantCheckoutGroup } from './types';

export function getFizaMerchantKey(item: FizaCartDraft): string {
  if (item.merchant.boutiqueId) {
    return `boutique:${item.merchant.boutiqueId}`;
  }

  if (item.merchant.portfolioId) {
    return `portfolio:${item.merchant.portfolioId}`;
  }

  return `username:${item.merchant.username || 'unresolved'}`;
}

/**
 * Fiza presents one cart, but V1 checkout executes one merchant group at a time.
 * This grouping is deterministic application logic; it must not be delegated
 * to an LLM/agent.
 */
export function groupFizaCartByMerchant(items: FizaCartDraft[]): FizaMerchantCheckoutGroup[] {
  const groups = new Map<string, FizaMerchantCheckoutGroup>();

  items.forEach((item) => {
    const key = getFizaMerchantKey(item);
    const current = groups.get(key);

    if (current) {
      current.items.push(item);

      return;
    }

    groups.set(key, {
      key,
      boutiqueId: item.merchant.boutiqueId,
      portfolioId: item.merchant.portfolioId,
      username: item.merchant.username,
      items: [item],
      checkoutReady: Boolean(item.merchant.boutiqueId),
    });
  });

  return Array.from(groups.values());
}
