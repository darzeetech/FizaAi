import { consumerHistoryGet } from '../identity/consumerHistoryRead';

export type RewardOpportunityItem = {
  order_id: number;
  item_id: number;
  boutique_order_id: number | null;
  business_name: string;
  business_username: string | null;
  item_name: string;
  remaining_coins: number;
  previously_awarded_coins: number;
};

export type ReviewRewardOpportunities = {
  earning_enabled: boolean;
  eligible_item_count: number;
  max_earnable_coins: number;
  max_coins_per_item: number;
  items: RewardOpportunityItem[];
};

const MAX_SAFE_COUNT = 100000;

export function normalizeReviewRewardOpportunities(
  input: Partial<ReviewRewardOpportunities> | null
): ReviewRewardOpportunities | null {
  if (!input || input.earning_enabled !== true) return null;
  const count = Number(input.eligible_item_count);
  const coins = Number(input.max_earnable_coins);
  const perItem = Number(input.max_coins_per_item);
  if (!Number.isSafeInteger(count) || count <= 0 || count > MAX_SAFE_COUNT ||
      !Number.isSafeInteger(coins) || coins <= 0 ||
      (perItem !== 5 && perItem !== 10) || coins > count * perItem) {
    return null;
  }

  const items = Array.isArray(input.items) ? input.items : [];
  return {
    earning_enabled: true,
    eligible_item_count: count,
    max_earnable_coins: coins,
    max_coins_per_item: perItem,
    items: items.filter(item => item && Number.isSafeInteger(Number(item.order_id)) &&
      Number(item.order_id) > 0 && Number.isSafeInteger(Number(item.item_id)) &&
      Number(item.item_id) > 0 && Number(item.remaining_coins) > 0 &&
      Number(item.remaining_coins) <= perItem).slice(0, 8),
  };
}

/**
 * Media flags and already-paid ledger balances are enforced on the backend.
 * A 404 / disabled server simply means the header stays Top Up only.
 * This GET NEVER transfers Fiza Coins or authorizes a media upload.
 */
export async function loadReviewRewardOpportunities(): Promise<ReviewRewardOpportunities | null> {
  const result = await consumerHistoryGet<Partial<ReviewRewardOpportunities>>(
    '/consumer/review-opportunities'
  );
  return normalizeReviewRewardOpportunities(result);
}
