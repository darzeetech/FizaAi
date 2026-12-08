import { hasShoppableCatalogItem, reelPriceLabel } from './collectiveReelPresentation';
import type { VerifiedCollectiveReview } from './collectiveVerifiedReviews';

const review = (overrides: Partial<VerifiedCollectiveReview> = {}): VerifiedCollectiveReview => ({
  id: 1,
  rating: 5,
  reviewText: '',
  merchantReply: '',
  createdAt: '',
  businessUsername: 'backend12345',
  businessName: 'Merchant',
  reviewerName: 'Verified customer',
  itemName: 'Suit',
  catalogItemType: 'service',
  catalogItemId: 190,
  media: [],
  ...overrides,
});

describe('content-first reels never invent a shop link or price', () => {
  it('opens item details only for a persisted merchant catalog identity', () => {
    expect(hasShoppableCatalogItem(review())).toBe(true);
    expect(hasShoppableCatalogItem(review({ catalogItemId: null }))).toBe(false);
    expect(hasShoppableCatalogItem(review({ catalogItemType: null }))).toBe(false);
    expect(hasShoppableCatalogItem(review({ businessUsername: '../invalid' }))).toBe(false);
  });

  it('shows a price pill only for a safe catalog-linked display price', () => {
    expect(reelPriceLabel(review({ catalogPriceLabel: 'From ₹2,300' }))).toBe('From ₹2,300');
    expect(reelPriceLabel(review({ catalogPriceLabel: 'Price unavailable' }))).toBeNull();
    expect(reelPriceLabel(review({ catalogPriceLabel: undefined }))).toBeNull();
    expect(reelPriceLabel(review({ catalogItemId: null, catalogPriceLabel: '₹2,300' }))).toBeNull();
  });
});
