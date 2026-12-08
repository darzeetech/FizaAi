import { normalizeReviewRewardOpportunities } from './reviewOpportunities';

describe('Fiza reward opportunity header', () => {
  const four = {
    earning_enabled: true,
    eligible_item_count: 4,
    max_earnable_coins: 40,
    max_coins_per_item: 10,
    items: [
      {
        order_id: 70,
        item_id: 300,
        boutique_order_id: 15,
        business_name: 'Diamond Boutique',
        business_username: null,
        item_name: 'Suit',
        remaining_coins: 10,
        previously_awarded_coins: 0,
      },
    ],
  };

  it('shows 4 verified outstanding items as up to 40 Coins', () => {
    const result = normalizeReviewRewardOpportunities(four);
    expect(result?.max_earnable_coins).toBe(40);
    expect(result?.eligible_item_count).toBe(4);
  });

  it('counts only the remaining five after photo Coins were already credited', () => {
    const result = normalizeReviewRewardOpportunities({
      ...four,
      eligible_item_count: 1,
      max_earnable_coins: 5,
      items: [{ ...four.items[0], previously_awarded_coins: 5, remaining_coins: 5 }],
    });
    expect(result?.max_earnable_coins).toBe(5);
    expect(result?.items[0].remaining_coins).toBe(5);
  });

  it('never shows a promotion when backend media payouts are disabled', () => {
    expect(normalizeReviewRewardOpportunities({ ...four, earning_enabled: false })).toBeNull();
    expect(normalizeReviewRewardOpportunities(null)).toBeNull();
  });

  it('does not trust impossible claim values or fake item IDs', () => {
    expect(
      normalizeReviewRewardOpportunities({
        ...four,
        max_earnable_coins: 50,
      })
    ).toBeNull();
    const res = normalizeReviewRewardOpportunities({
      ...four,
      items: [{ ...four.items[0], order_id: -1 }],
    });
    expect(res?.items).toHaveLength(0);
  });

  it('supports photo-only rewards capped at 5 per delivered item', () => {
    const res = normalizeReviewRewardOpportunities({
      ...four,
      max_coins_per_item: 5,
      max_earnable_coins: 20,
      items: [{ ...four.items[0], remaining_coins: 5 }],
    });
    expect(res?.max_earnable_coins).toBe(20);
  });
});
