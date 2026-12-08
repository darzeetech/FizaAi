/**
 * docs/fiza-qa-batched-shop-ratings-explore-v1.md
 * Public Shop receives one bounded catalog-rating summary request per loaded page.
 * A short-lived per-item cache shares results across page changes and remounts.
 * Never share buyer-specific/private reviews through this public cache.
 */
export type CatalogRating = { count: number; average: number | null };
export type BatchRatingsResult = {
  ratings: Record<string, CatalogRating>;
  fallbackKeys: string[];
};

const TTL_MS = 90_000;
const MAX_BATCH = 24;
const cache = new Map<string, { until: number; rating: CatalogRating }>();
const inFlight = new Map<string, Promise<BatchRatingsResult>>();
const format = /^[a-zA-Z0-9_-]{1,60}:(product|service):[1-9]\d*$/;

export function catalogRatingKey(username: string, type: string, id: number): string {
  return `${username}:${type}:${id}`;
}

export function invalidateCatalogRatingBatch(username?: string): void {
  if (!username) {
    cache.clear();

    return;
  }
  for (const key of Array.from(cache.keys())) {
    if (key.startsWith(`${username}:`)) {
      cache.delete(key);
    }
  }
}

function validRating(input: any): CatalogRating | null {
  const count = Number(input?.count);
  const average = input?.average == null ? null : Number(input.average);

  if (
    !Number.isSafeInteger(count) ||
    count < 0 ||
    (average !== null && (!Number.isFinite(average) || average < 1 || average > 5))
  ) {
    return null;
  }

  return { count, average: count === 0 ? null : average };
}

async function requestRatingChunk(keys: string[]): Promise<BatchRatingsResult> {
  const base = String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');

  if (!base) {
    return { ratings: {}, fallbackKeys: keys };
  }
  try {
    // A missing staging endpoint (404) must gracefully retain individual ratings.
    const query = keys.map(encodeURIComponent).join(',');
    const response = await fetch(
      `${base}/customer/commerce/reviews/catalog/ratings?items=${query}`,
      { headers: { Accept: 'application/json' } }
    );

    if (!response.ok) {
      throw new Error(`Rating batch unavailable: ${response.status}`);
    }
    const json = await response.json();

    if (!json || typeof json !== 'object' || Array.isArray(json)) {
      throw new Error('Invalid rating batch response');
    }
    const ratings: Record<string, CatalogRating> = {};
    const fallbackKeys: string[] = [];
    for (const key of keys) {
      const value = validRating(json[key]);

      if (!value) {
        fallbackKeys.push(key);
      } else {
        ratings[key] = value;
        cache.set(key, { until: Date.now() + TTL_MS, rating: value });
      }
    }

    return { ratings, fallbackKeys };
  } catch {
    // Never suppress rating data simply because the backend has not rolled out.
    return { ratings: {}, fallbackKeys: keys };
  }
}

export async function loadBatchedCatalogRatings(keys: string[]): Promise<BatchRatingsResult> {
  const unique = Array.from(new Set(keys.filter((key) => format.test(key))));
  const ratings: Record<string, CatalogRating> = {};
  const pending: string[] = [];
  for (const key of unique) {
    const existing = cache.get(key);

    if (existing && existing.until > Date.now()) {
      ratings[key] = existing.rating;
    } else {
      pending.push(key);
    }
  }
  const chunks: string[][] = [];
  for (let start = 0; start < pending.length; start += MAX_BATCH) {
    chunks.push(pending.slice(start, start + MAX_BATCH));
  }
  const results = await Promise.all(
    chunks.map((chunk) => {
      const signature = chunk.join(',');
      const existing = inFlight.get(signature);

      if (existing) {
        return existing;
      }
      const request = requestRatingChunk(chunk).finally(() => inFlight.delete(signature));
      inFlight.set(signature, request);

      return request;
    })
  );
  const fallbackKeys: string[] = [];
  for (const result of results) {
    Object.assign(ratings, result.ratings);
    fallbackKeys.push(...result.fallbackKeys);
  }

  return { ratings, fallbackKeys };
}
