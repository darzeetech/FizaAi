import { requestWithCache } from '../../fiza-data/requestCache';

/**
 * Anonymous public commerce reads for Fiza business profiles.
 * Do not attach a merchant Bearer token or x-boutique-id: these routes are
 * deliberately customer-safe, username-scoped GET endpoints.
 */
export async function getPublicCommerce<T = any>(
  path: string
): Promise<{ status: true; data: T; message: string }> {
  if (!path.startsWith('public/commerce/')) {
    throw new Error('Expected a public customer commerce endpoint');
  }

  const apiBase = String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');

  if (!apiBase) {
    throw new Error('Darzee public API URL is not configured');
  }

  const url = `${apiBase}/${path}`;
  const read = async () => {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error(`Unable to load Darzee catalog (HTTP ${response.status})`);
    }

    return response;
  };
  // docs/fiza-public-commerce-dedup-v1.md: only known public catalogue reads.
  // No resolved cache: subsequent visits must recheck availability and pricing.
  const eligible =
    /^public\/commerce\/[^/?#]+\/(?:catalog|products\/\d+|services\/\d+|service-pieces\/\d+\/(?:measurements|options))(?:\?[^#]*)?$/.test(
      path
    );
  const data = eligible
    ? (JSON.parse(
        await requestWithCache(`public-commerce:read:${url}`, async () => (await read()).text(), {
          ttlMs: 0,
        })
      ) as T)
    : ((await (await read()).json()) as T);

  // Parse per caller so mutating a returned item cannot affect another caller.
  return {
    status: true,
    data,
    message: '',
  };
}
