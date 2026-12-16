/** docs/fiza-image-delivery-performance-20261208.md
 * Trust only backend-issued current public directory preview routes, never
 * infer a public CDN URL from a private or signed image reference.
 */
import { commerceEnvironment } from '../../features/commerce/api/commerceEnvironment';

export function resolvePublicDirectoryCardPreview(
  value: unknown,
  portfolioId: number,
  kind: 'avatar' | 'cover',
  apiBase = process.env.REACT_APP_BASE_API_URL || ''
): string {
  if (typeof value !== 'string' || !Number.isSafeInteger(portfolioId) || portfolioId <= 0) {
    return '';
  }

  const url = value.trim();

  try {
    const candidate = new URL(url);
    const base = String(apiBase).replace(/\/+$/, '');
    const configured = new URL(base);
    const match = candidate.pathname.match(
      /^\/portfolio\/public-card-preview\/([1-9]\d*)\/(avatar|cover)\/[a-f0-9]{24}\.jpg$/
    );

    return commerceEnvironment(base) &&
      candidate.origin === configured.origin &&
      !candidate.username &&
      !candidate.password &&
      !candidate.search &&
      !candidate.hash &&
      match &&
      match[1] === String(portfolioId) &&
      match[2] === kind
      ? url
      : '';
  } catch {
    return '';
  }
}
