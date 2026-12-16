/** Prevent malformed backend hosts when REACT_APP_BASE_API_URL omits a slash.
 * Preserve absolute URLs and same-origin relative requests.
 */
export function resolveApiUrl(baseUrl: string, endpoint: string): string {
  if (/^https?:\/\//i.test(endpoint)) {
    return endpoint;
  }

  if (!baseUrl) {
    return endpoint;
  }

  return `${baseUrl.replace(/\/+$/, '')}/${endpoint.replace(/^\/+/, '')}`;
}

const AUTH_ROUTES = /^\/?api\/v1\/auth\/user\/(generate_otp|verify_otp|refresh_token)$/;
const DARZEE_API_HOST = /^backend(?:\.stage)?\.darzeeapp\.com$/;

/**
 * docs/fiza-modern-marketplace-pwa-integration-v1.md — local mobile QA only.
 * Proxy only customer OTP/refresh calls, never checkout or approval writes.
 * Callers must explicitly enable it in a development build with the expected stage API.
 */
export function resolveDevelopmentAuthApiUrl(
  baseUrl: string,
  endpoint: string,
  enabled: boolean
): string {
  if (enabled && AUTH_ROUTES.test(endpoint)) {
    try {
      const target = new URL(baseUrl);

      if (
        target.protocol === 'https:' &&
        DARZEE_API_HOST.test(target.hostname) &&
        !target.port &&
        (target.pathname === '/' || target.pathname === '')
      ) {
        return `/__fiza_dev_api/${endpoint.replace(/^\/+/, '')}`;
      }
    } catch {
      // Do not route requests to the proxy for an invalid or relative backend.
    }
  }

  return resolveApiUrl(baseUrl, endpoint);
}
