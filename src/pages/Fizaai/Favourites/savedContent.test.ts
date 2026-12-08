import {
  isSavedCatalogPost,
  matchesSavedSearch,
  partitionSavedPosts,
  savedPageHasMore,
  shouldAutoPageSaved,
  SAVED_TABS,
} from './savedContent';
import type { CollectiveItem } from '../CollectiveCard';

const item = (id: number, extra: Record<string, unknown> = {}): CollectiveItem => ({
  id,
  data: '',
  version: 1,
  parentId: null,
  createdAt: '2026-11-01T00:00:00Z',
  images: [],
  userId: 1,
  collective: true,
  likeCount: 0,
  likeByCurrentUser: false,
  prof_pic: '',
  ...extra,
});

describe('unified Saved categories', () => {
  it('shows all agreed sections in the user-facing order', () => {
    expect(SAVED_TABS.map((tab) => tab.label)).toEqual([
      'All',
      'Designs',
      'Shop Items',
      'Reviews',
      'Businesses',
    ]);
  });

  it('separates saved catalog posts from saved AI designs', () => {
    const result = partitionSavedPosts([
      item(1),
      item(2, { postKind: 'CATALOG_PRODUCT', catalogItemId: 55 }),
      item(3, { postKind: 'CATALOG_SERVICE', catalogItemId: 12 }),
      item(4, { postKind: 'CATALOG_SERVICE' }),
      item(2),
    ]);
    expect(result.designs.map((row) => row.id)).toEqual([1, 4]);
    expect(result.shop.map((row) => row.id)).toEqual([2, 3]);
    expect(isSavedCatalogPost(item(8, { postKind: 'CATALOG_PRODUCT', catalogItemId: -1 }))).toBe(
      false
    );
  });

  it('searches stored display fields without requiring exact matching', () => {
    const row = item(1, {
      dressInfo: { selectedOutfit: '3 Piece Mens Suit' },
      userInfo: { fullName: 'Kajal Studio' },
    });
    expect(matchesSavedSearch(row, 'piece')).toBe(true);
    expect(matchesSavedSearch(row, 'KAJAL')).toBe(true);
    expect(matchesSavedSearch(row, 'sofa')).toBe(false);
  });

  it('checks additional saved feed pages for All and filtered tabs within a bounded cap', () => {
    expect(shouldAutoPageSaved('shop', 0, 0, false, false)).toBe(true);
    expect(shouldAutoPageSaved('designs', 7, 6, false, false)).toBe(true);
    expect(shouldAutoPageSaved('shop', 1, 7, false, false)).toBe(false);
    expect(shouldAutoPageSaved('all', 0, 0, false, false)).toBe(true);
    expect(shouldAutoPageSaved('all', 3, 6, false, false)).toBe(true);
    expect(shouldAutoPageSaved('all', 4, 0, false, false)).toBe(false);
    expect(shouldAutoPageSaved('all', 0, 7, false, false)).toBe(false);
    expect(shouldAutoPageSaved('shop', 0, 0, true, false)).toBe(false);
    expect(shouldAutoPageSaved('shop', 0, 0, false, true)).toBe(false);
  });

  it('handles backend isLastPage as well as older lastPage response fields', () => {
    expect(savedPageHasMore({ isLastPage: false, totalPages: 5 }, 0)).toBe(true);
    expect(savedPageHasMore({ isLastPage: true, totalPages: 5 }, 0)).toBe(false);
    expect(savedPageHasMore({ lastPage: false }, 0)).toBe(true);
    expect(savedPageHasMore({ totalPages: 2 }, 1)).toBe(false);
  });
});
