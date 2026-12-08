import { api } from '../../../utils/apiRequest';
import { normalizeDiscoveryBusiness, type DiscoveryBusiness } from './studioDiscovery';

/**
 * docs/fiza-studio-search-open-ux-qa-v1.md
 * Search the public portfolio directory by partial business name, username or city.
 * Only resolved, eligible directory usernames can open a merchant's actual catalog.
 */
export async function findPublicStudioBusinesses(
  input: string
): Promise<{ businesses: DiscoveryBusiness[]; hasMore: boolean }> {
  const query = input.trim().replace(/^@/, '').replace(/[%_]/g, '').slice(0, 100);

  if (query.length < 2) {
    return { businesses: [], hasMore: false };
  }
  const response = await api.getRequest(
    `portfolio/fetch-all?pageNo=0&pageSize=12&query=${encodeURIComponent(query)}`,
    {},
    { silent: true }
  );

  if (!response?.status || !Array.isArray(response?.data?.content)) {
    throw new Error('Unable to search public businesses right now.');
  }
  const normalized: DiscoveryBusiness[] = (response.data.content as unknown[])
    .map(normalizeDiscoveryBusiness)
    .filter((item): item is DiscoveryBusiness => item !== null);
  const businesses = Array.from(
    new Map<string, DiscoveryBusiness>(
      normalized.map((item) => [item.userName.toLowerCase(), item])
    ).values()
  );
  const page = response.data;

  return {
    businesses,
    hasMore: Boolean(page.lastPage === false || page.isLastPage === false),
  };
}

/** Require a unique eligible merchant; do not guess an ID from a partial name. */
export function resolveBusinessChoice(
  input: string,
  businesses: DiscoveryBusiness[]
): DiscoveryBusiness | null {
  const query = input.trim().replace(/^@/, '').toLowerCase();

  if (!query) {
    return null;
  }
  const exact = businesses.find((item) => item.userName.toLowerCase() === query);

  if (exact) {
    return exact;
  }
  const sameName = businesses.filter((item) => item.tailorName.toLowerCase() === query);

  if (sameName.length === 1) {
    return sameName[0];
  }

  // Partial suggestions always require an explicit user choice.
  return null;
}
