/**
 * docs/fiza-public-preview-frontend-pass-a.md
 * The backend publishes an additive, stage-only, currently-authorized business
 * profile route. Do not guess CDN paths for private backend-bucket objects.
 */
export function resolvePublicBusinessProfilePreviewUrl(value: unknown): string {
  if (typeof value !== 'string') {
    return '';
  }

  const url = value.trim();

  return /^https:\/\/backend\.stage\.darzeeapp\.com\/portfolio\/public-profile-preview\/[1-9]\d*\/[a-f0-9]{24}\.jpg$/.test(
    url
  )
    ? url
    : '';
}

export function publicBusinessProfileSrc(
  preview: unknown,
  original: string | null | undefined
): string {
  return resolvePublicBusinessProfilePreviewUrl(preview) || original || '';
}

export function fallbackPublicBusinessProfileImage(
  image: HTMLImageElement,
  preview: unknown,
  original: string | null | undefined
): void {
  if (
    original &&
    resolvePublicBusinessProfilePreviewUrl(preview) &&
    image.src !== original &&
    !image.dataset.publicBusinessProfileFallback
  ) {
    image.dataset.publicBusinessProfileFallback = '1';
    image.src = original;
    console.warn('[Fiza CDN] public business profile preview unavailable; using original');
  }
}
