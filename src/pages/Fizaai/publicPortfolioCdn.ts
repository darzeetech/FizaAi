/**
 * docs/fiza-public-preview-frontend-pass-a.md
 * Rewrite ONLY public, unsigned staging portfolio objects; never private or
 * signed media. CloudFront already has the corresponding viewer-request rewrite.
 */
export function resolvePublicPortfolioCdnUrl(url: unknown): string {
  if (typeof url !== 'string' || !url.trim()) {
    return '';
  }

  // URL parsing normalizes dot segments; reject them first.
  if (/(?:^|\/)\.{1,2}(?:\/|$)/.test(url)) {
    return '';
  }

  try {
    const parsed = new URL(url);

    if (
      parsed.protocol !== 'https:' ||
      parsed.username ||
      parsed.password ||
      parsed.search ||
      parsed.hash
    ) {
      return '';
    }

    const prefix = '/darzee.portfolio.stage/';
    const isPathStyle =
      parsed.hostname === 's3.us-east-1.amazonaws.com' &&
      parsed.pathname.startsWith(prefix);
    const isVirtualHost =
      parsed.hostname === 'darzee.portfolio.stage.s3.us-east-1.amazonaws.com';

    if (!isPathStyle && !isVirtualHost) {
      return '';
    }

    const key = isPathStyle
      ? parsed.pathname.slice(prefix.length)
      : parsed.pathname.replace(/^\//, '');

    if (
      !key ||
      key.startsWith('/') ||
      key.split('/').some((segment) => !segment || segment === '.' || segment === '..') ||
      /%(?:2f|5c|2e)/i.test(key) ||
      key.includes('\\')
    ) {
      return '';
    }

    return `https://d3rt4i6p2dy1jp.cloudfront.net/stage/portfolio/${key}`;
  } catch {
    return '';
  }
}

export function publicPortfolioImageSrc(url: string | null | undefined): string {
  return resolvePublicPortfolioCdnUrl(url) || url || '';
}

/** Browser image fallback; never makes an authenticated URL public. */
export function fallbackPublicPortfolioImage(
  element: HTMLImageElement,
  original: string | null | undefined
): void {
  if (
    original &&
    resolvePublicPortfolioCdnUrl(original) &&
    !element.dataset.portfolioCdnFallback
  ) {
    element.dataset.portfolioCdnFallback = '1';
    element.src = original;
    console.warn('[Fiza CDN] public portfolio image unavailable; using original');
  }
}
