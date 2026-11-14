import { api } from '../../../utils/apiRequest';
import {
  classifyDiscoveryServices,
  discoverySearchTerms,
  normalizeDiscoveryBusiness,
  type DiscoveryPreferences,
  type DiscoveryResult,
  type DiscoveryService,
} from './studioDiscovery';

export type GlobalStudioServicePage = {
  results: DiscoveryResult[];
  totalItems: number;
  hasMore: boolean;
};

/**
 * docs/fiza-studio-global-service-search-frontend-qa-v2.md
 * Read only eligible published public service-name summaries, never POS data.
 */
export async function searchGlobalStudioServices(
  filters: DiscoveryPreferences,
  page: number
): Promise<GlobalStudioServicePage> {
  const terms = discoverySearchTerms(filters.idea);
  if (!terms.length) throw new Error('A service name is needed for global search.');
  const response = await api.getRequest(
    'public/commerce/discovery/search?terms=' +
      encodeURIComponent(terms.join('|')) +
      '&page=' + page + '&size=24',
    {},
    { silent: true }
  );
  const data = response?.data;
  if (!response?.status || !Array.isArray(data?.content)) {
    throw new Error('Global public service search is unavailable.');
  }
  const results: DiscoveryResult[] = data.content.flatMap((hit: any) => {
    const business = normalizeDiscoveryBusiness(hit?.business);
    const service = hit?.service as DiscoveryService | undefined;
    if (!business || !service || service.type !== 'service' ||
      !Number.isSafeInteger(Number(service.id)) || Number(service.id) <= 0) return [];
    if (filters.city.trim() &&
      !(business.city || '').toLowerCase().includes(filters.city.trim().toLowerCase())) {
      return [];
    }
    return classifyDiscoveryServices(business, [service], filters);
  });
  const unique = Array.from(new Map(results.map((result) => [
    result.business.userName + ':' + result.service?.id, result,
  ] as const)).values());
  const totalPages = Number(data.totalPages);
  const hasMore = data.isLastPage === false || data.lastPage === false ||
    (Number.isFinite(totalPages) && totalPages > 0 && page + 1 < totalPages);
  return {
    results: unique,
    totalItems: Number(data.totalItems || 0),
    hasMore,
  };
}
