import type { CollectiveItem } from '../CollectiveCard';

export type SavedTab = 'all' | 'designs' | 'shop' | 'reviews' | 'businesses';

export const SAVED_TABS: { id: SavedTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'designs', label: 'Designs' },
  { id: 'shop', label: 'Shop Items' },
  { id: 'reviews', label: 'Reviews' },
  { id: 'businesses', label: 'Businesses' },
];

export function isSavedCatalogPost(item: CollectiveItem): boolean {
  const kind = String(item.postKind || '');

  return (
    (kind === 'CATALOG_PRODUCT' || kind === 'CATALOG_SERVICE') &&
    Number.isSafeInteger(Number(item.catalogItemId)) &&
    Number(item.catalogItemId) > 0
  );
}

export function partitionSavedPosts(items: CollectiveItem[]) {
  const designs: CollectiveItem[] = [];
  const shop: CollectiveItem[] = [];
  const seen = new Set<number>();
  for (const item of items) {
    if (!Number.isSafeInteger(item.id) || seen.has(item.id)) {
      continue;
    }
    seen.add(item.id);
    (isSavedCatalogPost(item) ? shop : designs).push(item);
  }

  return { designs, shop };
}

export function savedPostName(item: CollectiveItem): string {
  return String(
    isSavedCatalogPost(item)
      ? item.catalogName || item.dressInfo?.selectedOutfit || 'Shop item'
      : item.dressInfo?.selectedOutfit || 'Saved design'
  );
}

export function matchesSavedSearch(item: CollectiveItem, search: string) {
  const q = search.trim().toLowerCase();

  if (!q) {
    return true;
  }

  return [
    savedPostName(item),
    item.userInfo?.fullName,
    item.portfolioUserName,
    item.catalogCurrency,
  ].some((value) =>
    String(value || '')
      .toLowerCase()
      .includes(q)
  );
}

/** docs/fiza-saved-hub-redesign-qa-v1.md: never eagerly load every saved record. */
export function shouldAutoPageSaved(
  activeTab: SavedTab,
  visibleCount: number,
  currentPage: number,
  lastPage: boolean,
  loading: boolean
): boolean {
  // docs/fiza-saved-hub-redesign-qa-v1.md: All needs samples from both categories.
  const target = activeTab === 'all' ? 4 : 8;

  return (
    (activeTab === 'all' || activeTab === 'designs' || activeTab === 'shop') &&
    visibleCount < target &&
    !lastPage &&
    !loading &&
    currentPage >= 0 &&
    currentPage < 7
  );
}

export function savedPageHasMore(
  response: {
    lastPage?: boolean;
    isLastPage?: boolean;
    currentPage?: number;
    totalPages?: number;
  },
  requestedPage: number
): boolean {
  if (typeof response.isLastPage === 'boolean') {
    return !response.isLastPage;
  }

  if (typeof response.lastPage === 'boolean') {
    return !response.lastPage;
  }

  return requestedPage + 1 < Number(response.totalPages || 1);
}
