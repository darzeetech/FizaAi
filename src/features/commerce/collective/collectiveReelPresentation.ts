import type { VerifiedCollectiveReview } from './collectiveVerifiedReviews';

/**
 * A commerce action always needs the original persisted merchant catalog link.
 * The item title and price are never allowed to construct a new product ID.
 */
export function hasShoppableCatalogItem(review: VerifiedCollectiveReview): boolean {
  return (
    (review.catalogItemType === 'product' || review.catalogItemType === 'service') &&
    Number.isSafeInteger(Number(review.catalogItemId)) &&
    Number(review.catalogItemId) > 0 &&
    /^[a-zA-Z0-9_-]{1,60}$/.test(review.businessUsername)
  );
}

/** Only show a merchant-provided catalog price; absence is not a free item. */
export function reelPriceLabel(review: VerifiedCollectiveReview): string | null {
  if (!hasShoppableCatalogItem(review)) {
    return null;
  }
  const value = review.catalogPriceLabel?.trim() || '';

  if (!value || /unavailable/i.test(value) || value.length > 70) {
    return null;
  }

  return value;
}
