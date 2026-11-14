import { isReviewItemDelivered, previewRewardCoins } from './trackingReviewRules';

describe('Fiza tracking review preview rules', () => {
  test.each([
    [0, 0, 0],
    [1, 0, 5],
    [3, 0, 5],
    [10, 0, 5],
    [0, 1, 10],
    [3, 1, 10],
    [3, 4, 10],
  ])('%s photos and %s videos -> %s total coins', (photos, videos, expected) => {
    expect(previewRewardCoins(photos, videos)).toBe(expected);
  });

  test('only delivered items can be reviewed', () => {
    expect(isReviewItemDelivered({ status: 'Delivered' })).toBe(true);
    expect(isReviewItemDelivered({ status_ordinal: 5 })).toBe(true);
    expect(isReviewItemDelivered({ status: 'Completed' })).toBe(false);
    expect(isReviewItemDelivered({ status: 'In Progress', status_ordinal: 6 })).toBe(false);
  });
});
