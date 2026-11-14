/**
 * docs/fiza-public-preview-frontend-pass-a.md
 * Only backend-issued, publication-gated Fiza preview routes may be resolved.
 * Never rewrite direct S3 or signed URLs to guessed CloudFront paths.
 */
export function resolvePublishedPreviewUrl(path: unknown, apiBase: string): string {
  if (
    typeof path !== 'string' ||
    !/^\/fiza\/collective\/public-preview\/[1-9]\d*\/(?:0|[1-9]\d*)\/(?:480|960)\.jpg$/.test(path)
  ) {
    return '';
  }

  const base = String(apiBase || '').replace(/\/+$/, '');

  if (!/^https:\/\//i.test(base)) {
    return '';
  }

  return base + path;
}
