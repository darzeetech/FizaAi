/** Prevent malformed backend hosts when REACT_APP_BASE_API_URL omits a slash.
 * Preserve absolute URLs and same-origin relative requests.
 */
export function resolveApiUrl(baseUrl: string, endpoint: string): string {
  if (/^https?:\/\//i.test(endpoint)) return endpoint;
  if (!baseUrl) return endpoint;
  return `${baseUrl.replace(/\/+$/, '')}/${endpoint.replace(/^\/+/, '')}`;
}
