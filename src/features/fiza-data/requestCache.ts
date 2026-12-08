type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

type RequestCacheOptions = {
  ttlMs?: number;
  force?: boolean;
};

const resolvedCache = new Map<string, CacheEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();

/**
 * De-duplicates identical in-flight reads and optionally keeps successful
 * responses in a short-lived memory cache.
 *
 * Important:
 * - Mutations (POST/PUT/DELETE) must never use this helper.
 * - User-specific feeds should normally use ttlMs: 0 so only simultaneous
 *   duplicate reads are collapsed.
 * - Pull-to-refresh should pass force: true when a resolved cache is used.
 */
export async function requestWithCache<T>(
  key: string,
  loader: () => Promise<T>,
  options: RequestCacheOptions = {}
): Promise<T> {
  const { ttlMs = 0, force = false } = options;

  // Even a forced refresh should join an identical request already in flight.
  const existingRequest = inFlightRequests.get(key) as Promise<T> | undefined;

  if (existingRequest) {
    return existingRequest;
  }

  if (!force && ttlMs > 0) {
    const cached = resolvedCache.get(key) as CacheEntry<T> | undefined;

    if (cached && cached.expiresAt > Date.now()) {
      return cached.value;
    }

    if (cached) {
      resolvedCache.delete(key);
    }
  }

  const request = loader()
    .then((value) => {
      if (ttlMs > 0) {
        resolvedCache.set(key, {
          value,
          expiresAt: Date.now() + ttlMs,
        });
      }

      return value;
    })
    .finally(() => {
      inFlightRequests.delete(key);
    });

  inFlightRequests.set(key, request);

  return request;
}

export function invalidateRequestCache(prefix?: string) {
  if (!prefix) {
    resolvedCache.clear();

    return;
  }

  Array.from(resolvedCache.keys()).forEach((key) => {
    if (key.startsWith(prefix)) {
      resolvedCache.delete(key);
    }
  });
}
