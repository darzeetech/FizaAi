import { shouldPrefetchExploreDirectoryPage } from './exploreDirectoryPaging';

const baseline = {
  searchText: '',
  activeFilters: false,
  ratingsPending: false,
  displayedCount: 0,
  loading: false,
  loadingMore: false,
  canLoadMore: true,
  currentPage: 0,
  totalPages: 30,
  lastRequestedPage: -1,
};

describe('Explore public-directory discovery paging', () => {
  it('checks another page for business-name search even without a selected filter', () => {
    expect(
      shouldPrefetchExploreDirectoryPage({ ...baseline, searchText: 'kajal' })
    ).toBe(true);
    expect(
      shouldPrefetchExploreDirectoryPage({ ...baseline, searchText: '  @kajal  ' })
    ).toBe(true);
  });

  it('does not preload pages for unfiltered Explore browsing', () => {
    expect(shouldPrefetchExploreDirectoryPage(baseline)).toBe(false);
    expect(
      shouldPrefetchExploreDirectoryPage({ ...baseline, searchText: '  ' })
    ).toBe(false);
  });

  it('continues for location/reviews filters but waits for verified ratings', () => {
    expect(
      shouldPrefetchExploreDirectoryPage({ ...baseline, activeFilters: true })
    ).toBe(true);
    expect(
      shouldPrefetchExploreDirectoryPage({
        ...baseline,
        activeFilters: true,
        ratingsPending: true,
      })
    ).toBe(false);
  });

  it('respects page limits, sufficient results, final page, and duplicate requests', () => {
    const searching = { ...baseline, searchText: 'suit' };
    expect(
      shouldPrefetchExploreDirectoryPage({ ...searching, displayedCount: 8 })
    ).toBe(false);
    expect(
      shouldPrefetchExploreDirectoryPage({ ...searching, currentPage: 7 })
    ).toBe(false);
    expect(
      shouldPrefetchExploreDirectoryPage({
        ...searching,
        currentPage: 4,
        totalPages: 5,
      })
    ).toBe(false);
    expect(
      shouldPrefetchExploreDirectoryPage({ ...searching, lastRequestedPage: 0 })
    ).toBe(false);
    expect(
      shouldPrefetchExploreDirectoryPage({ ...searching, canLoadMore: false })
    ).toBe(false);
  });

  it('does not issue overlapping directory requests', () => {
    const searching = { ...baseline, searchText: 'tailor' };
    expect(
      shouldPrefetchExploreDirectoryPage({ ...searching, loading: true })
    ).toBe(false);
    expect(
      shouldPrefetchExploreDirectoryPage({ ...searching, loadingMore: true })
    ).toBe(false);
  });
});
