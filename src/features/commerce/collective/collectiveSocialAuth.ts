import { getValueFromLocalStorage } from '../../../utils/common';

/** Reuse the JSON-decoding storage contract from the rest of Fiza. */
export function collectiveSocialToken(): string {
  for (const key of ['userToken', 'token']) {
    try {
      const value: unknown = getValueFromLocalStorage(key);

      if (typeof value !== 'string') {
        continue;
      }
      const token = value.trim();

      if (token && !/[\s"']/.test(token)) {
        return token;
      }
    } catch {
      // Corrupt/legacy browser storage must not break public content.
    }
  }

  return '';
}

/** Authenticated read first for viewer state; public GET gets ONE 401 fallback.
 * Never retry mutations anonymously or remove authentication requirements.
 */
export async function fetchPublicCollectiveSocial(
  url: string,
  init: Pick<RequestInit, 'cache'> = {}
): Promise<Response> {
  const token = collectiveSocialToken();
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!token || response.status !== 401) {
    return response;
  }

  return fetch(url, init);
}
