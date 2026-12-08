/**
 * docs/fiza-explore-shop-filters-qa-v2.md
 * Explore's public directory is not server-filtered by business name/city.
 * Continue loading a bounded set of directory pages for user-entered search
 * text or selected filters, without eagerly loading an unfiltered directory.
 */
export type ExploreDirectoryPagingState = {
  searchText: string;
  activeFilters: boolean;
  ratingsPending: boolean;
  displayedCount: number;
  loading: boolean;
  loadingMore: boolean;
  canLoadMore: boolean;
  currentPage: number;
  totalPages: number;
  lastRequestedPage: number;
};

export function shouldPrefetchExploreDirectoryPage({
  searchText,
  activeFilters,
  ratingsPending,
  displayedCount,
  loading,
  loadingMore,
  canLoadMore,
  currentPage,
  totalPages,
  lastRequestedPage,
}: ExploreDirectoryPagingState): boolean {
  if (!activeFilters && !searchText.trim()) {
    return false;
  }

  if (ratingsPending || loading || loadingMore || !canLoadMore) {
    return false;
  }

  if (displayedCount >= 8 || currentPage < 0 || currentPage >= 7) {
    return false;
  }

  if (currentPage + 1 >= totalPages || lastRequestedPage === currentPage) {
    return false;
  }

  return true;
}
