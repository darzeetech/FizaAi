/**
 * Prevent an empty or unchanged client-side filtered feed from consuming every
 * backend page simply because the IntersectionObserver sentinel stays visible.
 *
 * The user can still choose to fetch another page explicitly in the UI.
 */
export type CollectiveAutoPageSnapshot = { page: number; visibleCount: number };

export function canAutoPageCollective(input: {
  visibleCount: number;
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
  page: number;
  previousAutoRequest?: CollectiveAutoPageSnapshot | null;
}): boolean {
  const { visibleCount, scrollTop, scrollHeight, clientHeight, page, previousAutoRequest } = input;

  if (visibleCount === 0 || scrollTop < 24 || scrollHeight <= clientHeight + 80) {
    return false;
  }

  // A completed automatic page that did not add a visible item must not
  // automatically request the next page; the user can request more manually.
  if (
    previousAutoRequest &&
    page > previousAutoRequest.page &&
    visibleCount <= previousAutoRequest.visibleCount
  ) {
    return false;
  }

  return true;
}
