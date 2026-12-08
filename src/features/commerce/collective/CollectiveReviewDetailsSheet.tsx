import VerifiedReviewEngagementActions from './VerifiedReviewEngagementActions';
import { createPortal } from 'react-dom';
import { useEffect, useState } from 'react';
import { FaStore, FaStar, FaTimes, FaCheckCircle } from 'react-icons/fa';
import type { VerifiedCollectiveReview } from './collectiveVerifiedReviews';
import { hasShoppableCatalogItem } from './collectiveReelPresentation';
import { readReviewRating, type ReviewRating } from '../reviews/PublicCommerceReviews';
import { useReviewedCatalogPrice } from './reviewCatalogPrice';

function recordedDate(value: string): string {
  // Spring LocalDateTime has no timezone; don't infer an absolute instant.
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)
    ? value.slice(0, 10) + ' · ' + value.slice(11, 16) + ' (recorded)'
    : /^\d{4}-\d{2}-\d{2}/.test(value)
      ? value.slice(0, 10)
      : '';
}

/** Secondary review context: the feed post is authored by the CUSTOMER. */
export default function CollectiveReviewDetailsSheet({
  review,
  onClose,
  onBusiness,
  onShop,
}: {
  review: VerifiedCollectiveReview | null;
  onClose: () => void;
  onBusiness: (username: string) => void;
  onShop: (review: VerifiedCollectiveReview) => void;
}) {
  const author = review?.demo
    ? 'Local catalog preview'
    : review?.reviewerName || 'Verified customer';
  const logo =
    review?.businessLogoUrl && /^https:\/\//i.test(review.businessLogoUrl)
      ? review.businessLogoUrl
      : '';
  const canShop = review ? hasShoppableCatalogItem(review) : false;
  const currentPrice = useReviewedCatalogPrice(review, Boolean(review));
  const [businessRating, setBusinessRating] = useState<ReviewRating | null>(null);
  useEffect(() => {
    let active = true;
    setBusinessRating(null);

    if (!review || !/^[a-zA-Z0-9_-]{1,60}$/.test(review.businessUsername)) {
      return;
    }
    void readReviewRating(review.businessUsername, 'business')
      .then((data) => {
        if (active) {
          setBusinessRating(data);
        }
      })
      .catch(() => {
        if (active) {
          setBusinessRating(null);
        }
      });

    return () => {
      active = false;
    };
  }, [review?.businessUsername]);

  if (!review) {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[400] flex items-end justify-center bg-black/45 md:items-stretch md:justify-end"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Post details"
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[26px] bg-white shadow-xl md:h-dvh md:max-h-dvh md:max-w-[470px] md:rounded-none"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b px-5 py-4">
          <div>
            <h2 className="text-base font-extrabold text-[#302339]">Post details</h2>
            <p className="mt-0.5 text-xs text-[#817585]">
              {review.demo ? 'Local catalog preview' : 'Verified customer post'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close post details"
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-full bg-[#F5EFF6] text-[#5F3055]"
          >
            <FaTimes size={15} />
          </button>
        </header>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-[#F2E9F3] font-bold text-[#5F3055]">
              {review.reviewerAvatarUrl && /^https:\/\//i.test(review.reviewerAvatarUrl) ? (
                <img src={review.reviewerAvatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                author.charAt(0).toUpperCase()
              )}
            </span>
            <div className="min-w-0">
              <strong className="block truncate text-sm text-[#332539]">{author}</strong>
              <p className="mt-0.5 text-xs text-[#817585]">
                {review.demo ? 'Not a customer review' : 'Verified purchase'}
                {recordedDate(review.createdAt) ? ` · ${recordedDate(review.createdAt)}` : ''}
              </p>
            </div>
          </div>
          {!review.demo && (
            <div className="flex items-center gap-2 text-sm text-[#643E64]">
              <FaCheckCircle aria-hidden="true" className="text-[#23886C]" />
              Verified purchase
              <span className="ml-auto flex items-center gap-1 font-bold">
                <FaStar aria-hidden="true" />
                {review.rating}/5
              </span>
            </div>
          )}
          {review.reviewText && !review.demo && (
            <p className="whitespace-pre-wrap text-sm leading-6 text-[#3C3140]">
              {review.reviewText}
            </p>
          )}
          {!review.demo && <VerifiedReviewEngagementActions review={review} />}
          {!review.demo && review.media.length > 1 && (
            <div className="flex flex-wrap gap-2" aria-label="More verified review media">
              {review.media.map((entry, index) => (
                <div
                  key={entry.id}
                  className="h-24 w-20 shrink-0 snap-start overflow-hidden rounded-xl bg-[#F8F5F9]"
                >
                  {entry.type === 'PHOTO' ? (
                    <img
                      src={entry.url}
                      alt={`Customer result ${index + 1}`}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <video
                      src={entry.url}
                      controls
                      playsInline
                      preload="metadata"
                      aria-label={`Customer result video ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
              ))}
            </div>
          )}
          {review.merchantReply && !review.demo && (
            <div className="rounded-xl bg-[#F8F4F8] p-3 text-sm text-[#4D4051]">
              <strong className="mb-1 block text-xs text-[#5F3055]">
                Reply from {review.businessName}
              </strong>
              {review.merchantReply}
            </div>
          )}
          <div className="rounded-2xl border border-[#EAE1EC] p-4">
            <p className="mb-3 text-xs font-extrabold uppercase tracking-wide text-[#807486]">
              Made by
            </p>
            <div className="flex items-center gap-3">
              <span className="relative grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#F2EAF3] text-[#5F3055]">
                <FaStore size={18} />
                {logo && (
                  <img src={logo} alt="" className="absolute inset-0 h-full w-full object-cover" />
                )}
              </span>
              <div className="min-w-0">
                <strong className="block truncate text-sm text-[#302339]">
                  {review.businessName}
                </strong>
                <span className="block text-[11px] text-[#807486]">
                  {businessRating?.count && businessRating.average !== null
                    ? `Business rating: ★ ${businessRating.average?.toFixed(1)} (${
                        businessRating.count
                      })`
                    : 'No business rating available'}
                </span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#FAF7FA] px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#302339]">{review.itemName}</p>
                <p className="text-[11px] text-[#807486]">
                  {review.demo ? 'Merchant catalog preview' : 'Original verified purchased item'}
                </p>
              </div>
              {currentPrice && canShop && (
                <span
                  className="shrink-0 text-xs font-extrabold text-[#5F3055]"
                  title="Current merchant catalog price; not necessarily the amount paid"
                >
                  {currentPrice}
                </span>
              )}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onBusiness(review.businessUsername)}
                className="rounded-xl border border-[#E2D5E5] px-3 py-3 text-xs font-bold text-[#5F3055]"
              >
                View business
              </button>
              {canShop ? (
                <button
                  type="button"
                  onClick={() => onShop(review)}
                  className="rounded-xl bg-[#5F3055] px-3 py-3 text-xs font-bold text-white"
                >
                  View item
                </button>
              ) : (
                <div className="flex items-center justify-center rounded-xl bg-[#F7F3F8] px-3 py-2 text-center text-[11px] text-[#817585]">
                  Offline item · No catalog link
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>,
    document.body
  );
}
