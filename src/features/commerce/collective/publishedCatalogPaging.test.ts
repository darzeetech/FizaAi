import { publishedHasMorePages } from './publishedCatalogPaging';

describe('published Shop paging contract', () => {
  test('loads further pages for the staging Spring response', () => {
    expect(
      publishedHasMorePages(
        { currentPage: 0, pageSize: 24, totalItems: 1141, totalPages: 48, lastPage: false },
        0
      )
    ).toBe(true);
  });

  test('stops after the final page', () => {
    expect(publishedHasMorePages({ currentPage: 47, totalPages: 48, lastPage: true }, 47)).toBe(
      false
    );
  });

  test('accepts older isLastPage responses and nested envelopes', () => {
    expect(publishedHasMorePages({ isLastPage: false }, 1)).toBe(true);
    expect(publishedHasMorePages({ data: { isLastPage: true } }, 1)).toBe(false);
    expect(publishedHasMorePages({ data: { lastPage: false } }, 1)).toBe(true);
  });

  test('uses totalPages fallback and fails closed when metadata is missing', () => {
    expect(publishedHasMorePages({ currentPage: 0, totalPages: 2 }, 0)).toBe(true);
    expect(publishedHasMorePages({ currentPage: 1, totalPages: 2 }, 1)).toBe(false);
    expect(publishedHasMorePages({ content: [] }, 0)).toBe(false);
  });
});
