import { consumerHistoryGet } from '../identity/consumerHistoryRead';

/**
 * docs/fiza-earned-coin-wallet-v1.md: rewards shown only when the authenticated
 * backend confirms eligibility and prior awards, never from a guessed item count.
 */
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
  earned_review_coins: number;
  rewardable_coins_total: number;
  items: RewardOpportunityItem[];
};

const MAX_SAFE_COUNT = 100000;

export function normalizeReviewRewardOpportunities(
  input: Partial<ReviewRewardOpportunities> | null
): ReviewRewardOpportunities | null {
  if (!input || input.earning_enabled !== true) {
    return null;
  }

  const count = Number(input.eligible_item_count);
  const remaining = Number(input.max_earnable_coins);
  const perItem = Number(input.max_coins_per_item);
  const earned = Number(input.earned_review_coins ?? 0);
  const capacity = Number(input.rewardable_coins_total ?? earned + remaining);

  if (
    !Number.isSafeInteger(count) ||
    count < 0 ||
    count > MAX_SAFE_COUNT ||
    !Number.isSafeInteger(remaining) ||
    remaining < 0 ||
    (perItem !== 5 && perItem !== 10) ||
    remaining > count * perItem ||
    !Number.isSafeInteger(earned) ||
    earned < 0 ||
    !Number.isSafeInteger(capacity) ||
    capacity !== earned + remaining
  ) {
    return null;
  }

  const incoming = Array.isArray(input.items) ? input.items : [];
  const items = incoming
    .filter(
      (item) =>
        item &&
        Number.isSafeInteger(Number(item.order_id)) &&
        Number(item.order_id) > 0 &&
        Number.isSafeInteger(Number(item.item_id)) &&
        Number(item.item_id) > 0 &&
        Number.isSafeInteger(Number(item.remaining_coins)) &&
        Number(item.remaining_coins) > 0 &&
        Number(item.remaining_coins) <= perItem &&
        Number.isSafeInteger(Number(item.previously_awarded_coins)) &&
        Number(item.previously_awarded_coins) >= 0 &&
        Number(item.previously_awarded_coins) <= 10
    )
    .slice(0, 100);

  return {
    earning_enabled: true,
    eligible_item_count: count,
    max_earnable_coins: remaining,
    max_coins_per_item: perItem,
    earned_review_coins: earned,
    rewardable_coins_total: capacity,
    items,
  };
}

/** Never credits a coin. On 404/disabled API the wallet safely shows Buy only. */
export async function loadReviewRewardOpportunities(): Promise<ReviewRewardOpportunities | null> {
  const result = await consumerHistoryGet<Partial<ReviewRewardOpportunities>>(
    '/consumer/review-opportunities'
  );

  return normalizeReviewRewardOpportunities(result);
}
