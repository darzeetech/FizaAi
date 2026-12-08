/**
 * docs/fiza-explore-shop-filters-qa-v2.md
 * Match user-entered country/city fragments, not just first-page options.
 */
export function matchesExploreLocation(value: string | null | undefined, input: string): boolean {
  const query = input.trim().toLocaleLowerCase();

  return (
    !query ||
    String(value || '')
      .toLocaleLowerCase()
      .includes(query)
  );
}
