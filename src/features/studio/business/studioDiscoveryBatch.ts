import { api } from '../../../utils/apiRequest';
import type { DiscoveryService } from './studioDiscovery';

/**
 * docs/fiza-studio-discovery-batch-qa-v1.md
 * One bounded public service-summary lookup for a page of eight businesses.
 * Only customer-visible catalog summaries, never POS or merchant-owned data.
 */
const TTL_MS = 90_000;
const cache = new Map<string, { expiresAt: number; result: Record<string, DiscoveryService[]> }>();
const inFlight = new Map<string, Promise<Record<string, DiscoveryService[]>>>();

export function clearStudioDiscoveryCache(): void {
  cache.clear();
}

export async function loadGroupedStudioServices(
  usernames: string[]
): Promise<Record<string, DiscoveryService[]>> {
  const names = Array.from(new Set(usernames));

  if (
    !names.length ||
    names.length > 8 ||
    names.some((name) => !/^[a-zA-Z0-9_-]{1,60}$/.test(name))
  ) {
    throw new Error('Expected 1–8 valid public business usernames.');
  }
  const key = names.join(',');
  const cached = cache.get(key);

  if (cached && cached.expiresAt > Date.now()) {
    return cached.result;
  }
  const existing = inFlight.get(key);

  if (existing) {
    return existing;
  }

  const load = async () => {
    const response = await api.getRequest(
      `public/commerce/discovery/services?usernames=${names.map(encodeURIComponent).join(',')}`,
      {},
      { silent: true }
    );
    const payload = response?.data;

    if (!response?.status || !payload || typeof payload !== 'object' || Array.isArray(payload)) {
      throw new Error('Grouped public service discovery is unavailable.');
    }
    const result: Record<string, DiscoveryService[]> = {};
    for (const username of names) {
      const rows = payload[username];

      if (rows !== undefined && !Array.isArray(rows)) {
        throw new Error('Invalid grouped service discovery response.');
      }
      result[username] = (rows || [])
        .filter(
          (row: any) =>
            row?.type === 'service' && Number.isSafeInteger(Number(row?.id)) && Number(row.id) > 0
        )
        .slice(0, 72);
    }
    cache.set(key, { expiresAt: Date.now() + TTL_MS, result });

    return result;
  };
  const request = load().finally(() => inFlight.delete(key));
  inFlight.set(key, request);

  return request;
}
