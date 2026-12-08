/**
 * docs/fiza-qa-batched-shop-ratings-explore-v1.md
 * Keep existing Explore rating summaries when new business pages arrive.
 * A short TTL permits real review changes to become visible on subsequent loads.
 */
export type CachedBusinessRating<T> = { value: T; expiresAt: number };

export function missingBusinessRatings<T>(
  usernames: string[],
  cache: ReadonlyMap<string, CachedBusinessRating<T>>,
  now: number
): string[] {
  return Array.from(new Set(usernames)).filter((username) => {
    const existing = cache.get(username);

    return !existing || existing.expiresAt <= now;
  });
}

export function freshBusinessRatings<T>(
  usernames: string[],
  cache: ReadonlyMap<string, CachedBusinessRating<T>>,
  now: number
): Record<string, T> {
  const result: Record<string, T> = {};
  for (const username of Array.from(new Set(usernames))) {
    const existing = cache.get(username);

    if (existing && existing.expiresAt > now) {
      result[username] = existing.value;
    }
  }

  return result;
}
