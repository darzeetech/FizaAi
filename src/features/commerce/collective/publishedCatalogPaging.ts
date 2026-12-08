/**
 * docs/fiza-shop-pagination-inbox-poll-qa-v1.md
 * The published Shop API returns `lastPage` (Spring page contract). Older
 * builds used `isLastPage`. Both must enable incremental loading correctly.
 */
export function publishedHasMorePages(payload: any, requestedPage: number): boolean {
  const data = payload?.data && typeof payload.data === 'object' ? payload.data : payload;
  const lastPage = data?.lastPage ?? data?.isLastPage ?? payload?.lastPage ?? payload?.isLastPage;

  if (typeof lastPage === 'boolean') {
    return !lastPage;
  }

  // Fallback for pagination envelopes that expose counts but no flag.
  const totalPages = Number(data?.totalPages ?? payload?.totalPages);
  const currentPage = Number(data?.currentPage ?? payload?.currentPage ?? requestedPage);

  return (
    Number.isSafeInteger(totalPages) &&
    Number.isSafeInteger(currentPage) &&
    currentPage >= 0 &&
    totalPages > currentPage + 1
  );
}
