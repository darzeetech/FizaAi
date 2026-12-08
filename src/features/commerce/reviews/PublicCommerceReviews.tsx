import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import VerifiedReviewEngagementActions from '../collective/VerifiedReviewEngagementActions';

/** Shared public rating/review presentation for Explore, Collective, commerce and checkout. */
type Kind = 'product' | 'service';
export type ReviewRating = { count: number; average: number | null };
type Review = {
  id: number;
  rating: number;
  reviewText?: string;
  merchantReply?: string;
  createdAt?: string;
  reviewerName?: string;
  reviewerAvatarUrl?: string | null;
  businessName?: string;
  purchasedItemName?: string | null;
  media?: Array<{ id: number; type: 'PHOTO' | 'VIDEO'; url: string; status?: string }>;
};
type Page = { content?: Review[]; totalElements?: number };
type Scope = 'business' | 'purchased-items';

const base = () => String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');
const validUsername = (value: string) => /^[a-zA-Z0-9_-]{1,60}$/.test(value);
const ratingCache = new Map<string, { until: number; promise: Promise<ReviewRating> }>();
const CACHE_MS = 90_000;

function ratingUrl(username: string, path: string) {
  return `${base()}/customer/commerce/${encodeURIComponent(username)}/reviews/${path}/rating`;
}

/** Deduplicates concurrent reads across cards, item detail, cart and checkout. */
export function readReviewRating(username: string, path: string): Promise<ReviewRating> {
  const url = ratingUrl(username, path);
  const cached = ratingCache.get(url);

  if (cached && cached.until > Date.now()) {
    return cached.promise;
  }
  const promise = fetch(url, { headers: { Accept: 'application/json' } })
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      const count = Number(data?.count);
      const average = data?.average == null ? null : Number(data.average);

      if (
        !Number.isSafeInteger(count) ||
        count < 0 ||
        (average !== null && (!Number.isFinite(average) || average < 1 || average > 5))
      ) {
        throw new Error('Invalid rating summary');
      }

      return { count, average: count === 0 ? null : average };
    })
    .catch((error) => {
      ratingCache.delete(url);
      throw error;
    });
  ratingCache.set(url, { until: Date.now() + CACHE_MS, promise });

  return promise;
}

function reviewDate(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) {
    return '';
  }

  // Backend currently exposes a timezone-less LocalDateTime: preserve recorded clock time.
  return `${value.slice(0, 10)} · ${value.slice(11, 16)}`;
}

function avatar(name: string) {
  return name === 'Verified customer' ? '✓' : name.slice(0, 1).toUpperCase();
}

export default function PublicCommerceReviews({
  username,
  type,
  itemId,
  compact = false,
  scope = 'business',
  ratingSummary,
  showEmpty = true,
}: {
  username: string;
  type?: Kind;
  itemId?: number;
  compact?: boolean;
  scope?: Scope;
  ratingSummary?: ReviewRating;
  showEmpty?: boolean;
  /** Deprecated old test-prototype controls; intentionally never render sample reviews. */
  allowLocalSampleToggle?: boolean;
  previewImageUrl?: string;
}) {
  const reviewScope = type
    ? `catalog/${type}/${itemId}`
    : scope === 'purchased-items'
      ? 'items'
      : 'business';
  const heading = type
    ? 'Item reviews'
    : scope === 'purchased-items'
      ? 'Purchased-item reviews'
      : 'Business reviews';
  const [rating, setRating] = useState<ReviewRating | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [ratingError, setRatingError] = useState(false);
  const [listError, setListError] = useState(false);
  const [listLoaded, setListLoaded] = useState(false);
  const [publicCount, setPublicCount] = useState(0);
  const [revision, setRevision] = useState(0);
  const valid = Boolean(
    base() &&
      validUsername(username) &&
      (!type || (Number.isSafeInteger(itemId) && Number(itemId) > 0))
  );

  useEffect(() => {
    const onSaved = (event: Event) => {
      const data = (event as CustomEvent<{ username?: string }>).detail;

      if (data?.username !== username) {
        return;
      }
      ratingCache.delete(ratingUrl(username, reviewScope));
      setRevision((current) => current + 1);
    };
    window.addEventListener('fiza:reviews-updated', onSaved);

    return () => window.removeEventListener('fiza:reviews-updated', onSaved);
  }, [username, reviewScope]);

  useEffect(() => {
    if (ratingSummary !== undefined) {
      setRating(ratingSummary);
      setRatingError(false);

      return;
    }
    let live = true;
    setRating(null);
    setRatingError(false);

    if (!valid) {
      return;
    }
    void readReviewRating(username, reviewScope)
      .then((value) => {
        if (live) {
          setRating(value);
        }
      })
      .catch(() => {
        if (live) {
          setRatingError(true);
        }
      });

    return () => {
      live = false;
    };
  }, [username, reviewScope, ratingSummary, revision, valid]);

  useEffect(() => {
    if (!valid || (compact && !expanded)) {
      return;
    }
    let live = true;
    setReviews([]);
    setPublicCount(0);
    setListLoaded(false);
    setListError(false);
    const url = `${base()}/customer/commerce/${encodeURIComponent(
      username
    )}/reviews/${reviewScope}?page=0&size=20`;
    void fetch(url, { cache: 'no-store', headers: { Accept: 'application/json' } })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error('Review list unavailable');
        }

        return response.json() as Promise<Page>;
      })
      .then((data) => {
        if (!live) {
          return;
        }
        const content = Array.isArray(data?.content) ? data.content : [];
        setReviews(content);
        setPublicCount(
          typeof data?.totalElements === 'number' && Number.isSafeInteger(data.totalElements)
            ? data.totalElements
            : content.length
        );
        setListLoaded(true);
      })
      .catch(() => {
        if (live) {
          setListError(true);
          setListLoaded(true);
        }
      });

    return () => {
      live = false;
    };
  }, [username, reviewScope, valid, revision, compact, expanded]);

  const count = Math.max(rating?.count ?? 0, publicCount);
  const hasRating = count > 0 && rating?.average != null;
  const emptyLabel = 'No rating available · 0 verified reviews';
  const summary = hasRating
    ? `★ ${rating!.average!.toFixed(1)} · ${count} verified review${count === 1 ? '' : 's'}`
    : count > 0
      ? `${count} verified review${count === 1 ? '' : 's'}`
      : emptyLabel;

  if (compact && count === 0 && !showEmpty) {
    return null;
  }

  return (
    <div className="min-w-0 space-y-1">
      <button
        type="button"
        disabled={!valid || (count === 0 && !ratingError)}
        onClick={(event) => {
          event.stopPropagation();
          setExpanded(true);
        }}
        aria-expanded={expanded}
        className={`text-left text-xs font-semibold ${
          count > 0 ? 'text-[#5F3055] hover:underline' : 'text-[#857A8A]'
        } disabled:cursor-default`}
      >
        {ratingError ? 'Rating temporarily unavailable' : summary}
        {!compact && count > 0 ? ' · Read reviews' : ''}
      </button>
      {!compact && count === 0 && listError && (
        <p className="text-xs text-[#857A8A]">Reviews temporarily unavailable.</p>
      )}
      {expanded &&
        createPortal(
          <div
            className="fixed inset-0 z-[360] flex items-end justify-center bg-black/45 md:items-stretch md:justify-end"
            onClick={() => setExpanded(false)}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-label={heading}
              onClick={(event) => event.stopPropagation()}
              className="flex max-h-[90dvh] w-full flex-col rounded-t-[26px] bg-white shadow-2xl md:h-screen md:max-h-screen md:max-w-[460px] md:rounded-none"
            >
              <header className="flex items-center justify-between border-b px-5 py-4">
                <div>
                  <h2 className="font-extrabold text-[#302337]">{heading}</h2>
                  <p className="text-xs text-[#817785]">
                    {reviews[0]?.businessName || username} · {count} verified review
                    {count === 1 ? '' : 's'}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close reviews"
                  className="rounded-full bg-[#F5EFF6] px-3 py-2"
                  onClick={() => setExpanded(false)}
                >
                  ✕
                </button>
              </header>
              <div className="flex-1 space-y-4 overflow-y-auto p-4">
                {!listLoaded && (
                  <p role="status" className="text-sm text-[#827785]">
                    Loading reviews…
                  </p>
                )}
                {listError && (
                  <p role="status" className="text-sm text-[#827785]">
                    Reviews temporarily unavailable.
                  </p>
                )}
                {reviews.map((review) => {
                  const name = review.reviewerName?.trim() || 'Verified customer';
                  const picture = review.reviewerAvatarUrl;
                  const safePicture = picture && /^https:\/\//i.test(picture) ? picture : null;

                  return (
                    <article
                      key={review.id}
                      className="rounded-2xl border border-[#EAE1EC] bg-white p-4 text-sm"
                    >
                      <div className="flex items-start gap-3">
                        {safePicture ? (
                          <img
                            src={safePicture}
                            alt=""
                            className="h-10 w-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#F2EAF3] font-bold text-[#5F3055]">
                            {avatar(name)}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <strong className="block truncate text-[#302337]">{name}</strong>
                          <span className="text-xs text-[#807486]">✓ Verified purchase</span>
                          {reviewDate(review.createdAt) && (
                            <p className="text-[11px] text-[#807486]">
                              {reviewDate(review.createdAt)} · recorded time
                            </p>
                          )}
                        </div>
                        <strong
                          className="shrink-0 text-[#5F3055]"
                          aria-label={`${review.rating} out of 5 stars`}
                        >
                          {'★'.repeat(Math.max(0, Math.min(5, review.rating)))}
                        </strong>
                      </div>
                      {review.reviewText && (
                        <p className="mt-3 whitespace-pre-wrap leading-6 text-[#3B303F]">
                          {review.reviewText}
                        </p>
                      )}
                      {Array.isArray(review.media) && review.media.length > 0 && (
                        <div
                          className="mt-3 flex snap-x gap-2 overflow-x-auto pb-2"
                          aria-label="Verified review media"
                        >
                          {review.media
                            .filter(
                              (media) =>
                                media.id > 0 &&
                                media.url === `/customer/commerce/reviews/media/${media.id}` &&
                                (media.type === 'PHOTO' || media.type === 'VIDEO')
                            )
                            .map((media) => (
                              <div
                                key={media.id}
                                className="w-48 shrink-0 snap-start overflow-hidden rounded-xl bg-[#F6F2F7]"
                              >
                                {media.type === 'PHOTO' ? (
                                  <img
                                    src={`${base()}${media.url}`}
                                    loading="lazy"
                                    alt="Customer photo of purchased item"
                                    className="h-56 w-full object-contain"
                                  />
                                ) : (
                                  <video
                                    src={`${base()}${media.url}`}
                                    controls
                                    playsInline
                                    preload="metadata"
                                    className="h-56 w-full object-contain"
                                    aria-label="Customer review video"
                                  />
                                )}
                              </div>
                            ))}
                        </div>
                      )}
                      {(review.purchasedItemName || review.businessName) && (
                        <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#F8F5F9] p-3">
                          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-white text-[#6D5270]">
                            ▧
                          </div>
                          <div className="min-w-0">
                            {review.purchasedItemName && (
                              <p className="truncate text-xs font-bold text-[#302337]">
                                {review.purchasedItemName}
                              </p>
                            )}
                            {review.businessName && (
                              <p className="truncate text-[11px] text-[#807486]">
                                From {review.businessName}
                              </p>
                            )}
                            {review.purchasedItemName && (
                              <p className="text-[10px] text-[#867A89]">Verified purchased item</p>
                            )}
                          </div>
                        </div>
                      )}
                      {Array.isArray(review.media) && review.media.length > 0 && (
                        <div className="mt-3">
                          <VerifiedReviewEngagementActions
                            review={{
                              id: review.id,
                              itemName: review.purchasedItemName || 'Purchased item',
                            }}
                          />
                        </div>
                      )}
                      {review.merchantReply && (
                        <p className="mt-3 rounded-xl bg-[#F6F1F7] p-3 text-xs">
                          <strong>Business reply:</strong> {review.merchantReply}
                        </p>
                      )}
                    </article>
                  );
                })}
                {listLoaded && !listError && reviews.length === 0 && (
                  <p className="text-sm text-[#827785]">{emptyLabel}</p>
                )}
                {listLoaded && publicCount > reviews.length && (
                  <p className="text-xs text-[#827785]">
                    Showing first {reviews.length} of {publicCount} reviews.
                  </p>
                )}
              </div>
            </section>
          </div>,
          document.body
        )}
    </div>
  );
}
