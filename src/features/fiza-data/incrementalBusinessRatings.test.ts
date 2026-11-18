import {
  freshBusinessRatings,
  missingBusinessRatings,
  type CachedBusinessRating,
} from './incrementalBusinessRatings';

test('Explore only fetches newly discovered business ratings', () => {
  const cache = new Map<string, CachedBusinessRating<{ count: number; average: number | null }>>([
    ['one', { value: { count: 1, average: 5 }, expiresAt: 200 }],
    ['two', { value: { count: 0, average: null }, expiresAt: 200 }],
  ]);
  expect(missingBusinessRatings(['one', 'two', 'three', 'three'], cache, 100)).toEqual(['three']);
  expect(freshBusinessRatings(['one', 'two', 'three'], cache, 100)).toEqual({
    one: { count: 1, average: 5 },
    two: { count: 0, average: null },
  });
});

test('Expired ratings refetch and a review save can invalidate the cache', () => {
  const cache = new Map([['one', { value: { count: 2 }, expiresAt: 200 }]]);
  expect(missingBusinessRatings(['one'], cache, 200)).toEqual(['one']);
  cache.clear();
  expect(missingBusinessRatings(['one'], cache, 100)).toEqual(['one']);
});
