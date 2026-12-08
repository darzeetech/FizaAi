import { api } from '../../../utils/apiRequest';
import {
  normalizeDiscoveryBusiness,
  type DiscoveryBusiness,
  type DiscoveryService,
} from './studioDiscovery';

export type GlobalStudioServiceHit = {
  business: DiscoveryBusiness;
  service: DiscoveryService;
};

/**
 * docs/fiza-studio-global-service-search-frontend-qa-v1.md
 * Public, paginated service-name index across all eligible merchants.
 * Never returns private POS items or guesses business identity.
 */
export async function loadGlobalStudioServicePage(
  terms: string[],
  page: number
): Promise<{ hits: GlobalStudioServiceHit[]; lastPage: boolean }> {
  if (
    !terms.length ||
    terms.length > 8 ||
    terms.some((term) => !/^[a-z0-9]{2,30}$/.test(term)) ||
    !Number.isSafeInteger(page) ||
    page < 0 ||
    page > 200
  ) {
    throw new Error('Invalid public Studio service search.');
  }
  const url = `public/commerce/discovery/search?terms=${encodeURIComponent(
    terms.join('|')
  )}&page=${page}&size=24`;
  const response = await api.getRequest(url, {}, { silent: true });

  if (!response?.status || !Array.isArray(response?.data?.content)) {
    throw new Error('Public Studio service search is unavailable.');
  }
  const content = response.data.content as unknown[];
  const hits: GlobalStudioServiceHit[] = content.slice(0, 24).flatMap((entry: any) => {
    const business = normalizeDiscoveryBusiness(entry?.business);
    const service = entry?.service;

    if (
      !business ||
      service?.type !== 'service' ||
      !Number.isSafeInteger(Number(service.id)) ||
      Number(service.id) < 1
    ) {
      return [];
    }

    return [{ business, service: service as DiscoveryService }];
  });
  const lastPage = Boolean(
    response.data.lastPage ?? response.data.isLastPage ?? content.length < 24
  );

  return { hits, lastPage };
}
