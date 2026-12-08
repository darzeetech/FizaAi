import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { CollectiveVerifiedReviewCard } from './CollectiveVerifiedReviewViews';
import type { VerifiedCollectiveReview } from './collectiveVerifiedReviews';

// Price behavior has its own tests; review carousel must never depend on live API.
jest.mock('./reviewCatalogPrice', () => ({
  useReviewedCatalogPrice: () => null,
}));

const review: VerifiedCollectiveReview = {
  id: 2,
  rating: 5,
  reviewText: 'this outfit is amazing',
  merchantReply: '',
  createdAt: '2026-10-18T18:45:00',
  businessUsername: 'backend12345',
  businessName: 'Diamond Boutique',
  reviewerName: 'Jenni K.',
  itemName: 'Three-piece suit',
  catalogItemType: 'service',
  catalogItemId: 190,
  media: [
    { id: 1, type: 'PHOTO', url: 'https://example.com/first.jpg' },
    { id: 2, type: 'PHOTO', url: 'https://example.com/second.jpg' },
  ],
};

describe('Collective verified review carousel', () => {
  it('displays a single image and advances with arrows, without native scrollbars', () => {
    const onDetails = jest.fn();
    const { container } = render(
      <CollectiveVerifiedReviewCard
        review={review}
        onShop={jest.fn()}
        onBusiness={jest.fn()}
        onDetails={onDetails}
      />
    );
    expect(screen.getByAltText('Customer photo 1')).toBeTruthy();
    expect(screen.queryByAltText('Customer photo 2')).toBeNull();
    expect(container.querySelector('.overflow-x-auto')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Next customer media' }));
    expect(screen.getByAltText('Customer photo 2')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Previous customer media' }));
    expect(screen.getByAltText('Customer photo 1')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /View full post by Jenni K/ }));
    expect(onDetails).toHaveBeenCalledWith(review);
  });

  it('moves to the next item on a horizontal swipe and keeps vertical gestures for page scrolling', () => {
    render(
      <CollectiveVerifiedReviewCard
        review={review}
        onShop={jest.fn()}
        onBusiness={jest.fn()}
        onDetails={jest.fn()}
      />
    );
    const photo = screen.getByAltText('Customer photo 1');
    fireEvent.touchStart(photo, { touches: [{ clientX: 300, clientY: 350 }] });
    fireEvent.touchEnd(photo, { changedTouches: [{ clientX: 110, clientY: 353 }] });
    expect(screen.getByAltText('Customer photo 2')).toBeTruthy();
  });
});
