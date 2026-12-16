/**
 * docs/fiza-public-preview-frontend-pass-a.md
 * The configured backend publishes an authorized business profile route.
 * Do not guess CDN paths for private backend-bucket objects.
 */
import { commerceEnvironment } from '../../features/commerce/api/commerceEnvironment';

export function resolvePublicBusinessProfilePreviewUrl(
  value: unknown,
  apiBase = process.env.REACT_APP_BASE_API_URL || ''
): string {
  if (typeof value !== 'string') {
    return '';
  }

  const url = value.trim();

  try {
    const candidate = new URL(url);
    const base = String(apiBase).replace(/\/+$/, '');
    const configured = new URL(base);

    if (
      !commerceEnvironment(base) ||
      candidate.origin !== configured.origin ||
      candidate.username ||
      candidate.password ||
      candidate.search ||
      candidate.hash
    ) {
      return '';
    }

    return /^\/portfolio\/public-profile-preview\/[1-9]\d*\/[a-f0-9]{24}\.jpg$/.test(
      candidate.pathname
    )
      ? url
      : '';
  } catch {
    return '';
  }
}

export function publicBusinessProfileSrc(
  preview: unknown,
  original: string | null | undefined,
  apiBase = process.env.REACT_APP_BASE_API_URL || ''
): string {
  return resolvePublicBusinessProfilePreviewUrl(preview, apiBase) || original || '';
}

export function fallbackPublicBusinessProfileImage(
  image: HTMLImageElement,
  preview: unknown,
  original: string | null | undefined,
  apiBase = process.env.REACT_APP_BASE_API_URL || ''
): void {
  if (
    original &&
    resolvePublicBusinessProfilePreviewUrl(preview, apiBase) &&
    image.src !== original &&
    !image.dataset.publicBusinessProfileFallback
  ) {
    image.dataset.publicBusinessProfileFallback = '1';
    image.src = original;
    console.warn('[Fiza CDN] public business profile preview unavailable; using original');
  }
}
