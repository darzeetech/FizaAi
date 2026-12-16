/** docs/fiza-explore-back-navigation-v1.md: only explicit directory search supplies query. */
export function exploreDirectoryUrl(page: number, size: number, search: string): string {
  const base = `portfolio/fetch-all?pageNo=${page}&pageSize=${size}`;
  const query = search.trim();

  return query ? `${base}&query=${encodeURIComponent(query)}` : base;
}
