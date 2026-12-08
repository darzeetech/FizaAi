/** docs/fiza-image-delivery-performance-20261208.md
 * Trust only backend-issued current public directory preview routes, never
 * infer a public CDN URL from a private or signed image reference.
 */
export function resolvePublicDirectoryCardPreview(
  value: unknown,
  portfolioId: number,
  kind: 'avatar' | 'cover'
): string {
  if (typeof value !== 'string' || !Number.isSafeInteger(portfolioId) || portfolioId <= 0) {
    return '';
  }

  const url = value.trim();
  const pattern =
    /^https:\/\/backend(?:\.stage)?\.darzeeapp\.com\/portfolio\/public-card-preview\/([1-9]\d*)\/(avatar|cover)\/[a-f0-9]{24}\.jpg$/;
  const match = url.match(pattern);

  return match && match[1] === String(portfolioId) && match[2] === kind ? url : '';
}
