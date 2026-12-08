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

  const response = await fetch(`${apiBase}/${path}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Unable to load Darzee catalog (HTTP ${response.status})`);
  }

  return {
    status: true,
    data: (await response.json()) as T,
    message: '',
  };
}
