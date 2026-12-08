import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../../../utils/apiRequest';
import { getPublicCommerce } from '../api/publicCommerceRead';
import { commerceApiPaths } from '../api/paths';
import {
  resolveCommerceBusiness,
  type CommerceBusinessResolution,
} from '../business/resolveCommerceBusiness';
import { normalizeCustomerCommerceDetail } from '../item/normalizeCustomerCommerceDetail';
import FizaCommerceItemSheet from '../item/FizaCommerceItemSheet';
import type { VerifiedCollectiveReview } from './collectiveVerifiedReviews';

type OpenItem = { item: any; merchant: CommerceBusinessResolution; businessName: string };

export default function CollectiveReviewShopSheet({
  review,
  onClose,
}: {
  review: VerifiedCollectiveReview | null;
  onClose: () => void;
}) {
  const [opened, setOpened] = useState<OpenItem | null>(null);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setOpened(null);
    setError('');
    setExpanded(false);

    if (!review) {
      return;
    }
    const id = review.catalogItemId;
    const type = review.catalogItemType;
    let cancelled = false;

    if (!id || !type) {
      setError('This verified order item has no public product or service listing.');

      return;
    }
    const run = async () => {
      try {
        const [profile, detail] = await Promise.all([
          api.getRequest(
            `portfolio/fetch-by-username?username=${encodeURIComponent(review.businessUsername)}`
          ),
          getPublicCommerce(
            type === 'product'
              ? commerceApiPaths.customerProductDetails(review.businessUsername, id, 'COLLECTIVE')
              : commerceApiPaths.customerServiceDetails(review.businessUsername, id, 'COLLECTIVE')
          ),
        ]);

        if (!profile?.status) {
          throw new Error('Merchant profile is unavailable.');
        }
        const business = profile.data || profile;
        const merchant = resolveCommerceBusiness(business, review.businessUsername);

        if (!merchant.customerSafe || !merchant.commerceEnabled || !merchant.boutiqueId) {
          throw new Error('This business has not enabled customer checkout yet.');
        }
        const item = normalizeCustomerCommerceDetail(
          { id, name: review.itemName, type },
          detail.data,
          type
        );

        if (!cancelled) {
          setOpened({
            item: { ...item, currency: merchant.currency || '' },
            merchant,
            businessName: review.businessName,
          });
        }
      } catch (reason: any) {
        if (!cancelled) {
          setError(reason?.message || 'Unable to open the actual catalog item.');
        }
      }
    };
    void run();

    return () => {
      cancelled = true;
    };
  }, [review]);

  if (!review) {
    return null;
  }

  if (opened) {
    // Approved real service review photos only: no demos/videos/products.
    const selectedPhoto =
      review.catalogItemType === 'service' && !review.demo
        ? review.media.find((media) => media.type === 'PHOTO')
        : undefined;

    // Portal into the same document layer as Spotlight, above its overlay.
    // This avoids ancestor stacking contexts hiding the existing commerce sheet.
    return createPortal(
      <FizaCommerceItemSheet
        item={opened.item}
        merchant={opened.merchant}
        businessName={opened.businessName}
        previewEnabled={false}
        reviewPhotoReference={
          selectedPhoto
            ? {
                reviewId: review.id,
                mediaId: selectedPhoto.id,
                imageUrl: selectedPhoto.url,
              }
            : undefined
        }
        presentation="collective"
        aboveSpotlight
        expanded={expanded}
        onExpand={() => setExpanded(true)}
        onCollapse={() => setExpanded(false)}
        onClose={onClose}
      />,
      document.body
    );
  }

  return createPortal(
    <div className="fixed inset-0 z-[410] flex items-end justify-center bg-black/55 p-3 md:items-center">
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Shop reviewed item"
        className="w-full max-w-md rounded-[24px] bg-white p-5 shadow-xl"
      >
        <div className="flex items-center justify-between gap-3">
          <strong className="text-base text-[#332239]">{review.itemName}</strong>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close item"
            className="rounded-full border px-3 py-2"
          >
            ×
          </button>
        </div>
        <p role={error ? 'alert' : 'status'} className="mt-3 text-sm text-[#806F82]">
          {error || 'Loading the verified merchant’s live catalog item and options…'}
        </p>
        {error && /^[a-zA-Z0-9_-]{1,60}$/.test(review.businessUsername) && (
          <a
            href={`/designer/${encodeURIComponent(review.businessUsername)}`}
            className="mt-4 block rounded-xl bg-[#5F3055] px-4 py-3 text-center text-sm font-bold text-white"
          >
            Browse this business's products and services
          </a>
        )}
      </section>
    </div>,
    document.body
  );
}
