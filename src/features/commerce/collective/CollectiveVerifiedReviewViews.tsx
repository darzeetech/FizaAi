import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  FaArrowUp,
  FaPlay,
  FaVolumeMute,
  FaVolumeUp,
  FaTimes,
  FaStore,
  FaRegHeart,
  FaRegStar,
  FaRegComment,
  FaShareAlt,
} from 'react-icons/fa';
import type { VerifiedCollectiveReview } from './collectiveVerifiedReviews';
import { collectiveFeedCardWidth, collectiveDesignMediaHeight } from './collectiveFeedSizing';
import CollectivePostFooter from './CollectivePostFooter';
import VerifiedReviewEngagementActions from './VerifiedReviewEngagementActions';
import {
  hasShoppableCatalogItem as hasCatalogLink,
  reelPriceLabel,
} from './collectiveReelPresentation';
import { useReviewedCatalogPrice } from './reviewCatalogPrice';

type ReviewActions = {
  onShop: (review: VerifiedCollectiveReview) => void;
  onBusiness: (username: string) => void;
  onDetails: (review: VerifiedCollectiveReview) => void;
};

/** Review posts use the SAME width, image treatment, author/footer and actions as other Collective posts. */
export function CollectiveVerifiedReviewCard({
  review,
  onShop,
  onDetails,
}: { review: VerifiedCollectiveReview } & ReviewActions) {
  const name = review.demo ? 'Local catalog preview' : review.reviewerName || 'Verified customer';
  const image = review.demo
    ? review.demoCoverUrl
    : review.media.find((m) => m.type === 'PHOTO')?.url;
  const caption = review.demo
    ? review.itemName
    : review.reviewText.trim().split('\n')[0] || review.itemName;
  const cardRef = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [mediaIndex, setMediaIndex] = useState(0);
  const [unavailableMedia, setUnavailableMedia] = useState<number[]>([]);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const lastSwipe = useRef(0);
  const price = useReviewedCatalogPrice(review, visible);
  const displayPrice = review.demo ? reelPriceLabel(review) : price;
  const canShop = hasCatalogLink(review);

  useEffect(() => {
    const card = cardRef.current;

    if (!card || typeof IntersectionObserver === 'undefined') {
      setVisible(true);

      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
        }
      },
      { rootMargin: '180px', threshold: 0.05 }
    );
    observer.observe(card);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setMediaIndex(0);
    setUnavailableMedia([]);
  }, [review.id]);

  const changeMedia = (step: number) => {
    setMediaIndex((current) => Math.max(0, Math.min(review.media.length - 1, current + step)));
  };
  const startSwipe = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];

    if (touch) {
      touchStart.current = { x: touch.clientX, y: touch.clientY };
    }
  };
  const endSwipe = (event: TouchEvent<HTMLDivElement>) => {
    const start = touchStart.current;
    const touch = event.changedTouches[0];
    touchStart.current = null;

    if (!start || !touch) {
      return;
    }
    const dx = touch.clientX - start.x,
      dy = touch.clientY - start.y;

    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      changeMedia(dx < 0 ? 1 : -1);
      lastSwipe.current = Date.now();
    }
  };
  const media = review.media[Math.min(mediaIndex, Math.max(0, review.media.length - 1))];

  return (
    <article
      ref={cardRef}
      className={`${collectiveFeedCardWidth} overflow-hidden rounded-[28px] border border-[#E6DEE9] bg-white p-3 shadow-sm md:p-5`}
      aria-label={review.demo ? 'Local catalog preview' : 'Verified customer post'}
    >
      <div className="relative">
        <div className="flex justify-center overflow-hidden rounded-2xl bg-[#F8F9FB]">
          {review.demo && review.demoVideoUrl ? (
            <video
              controls
              muted
              playsInline
              preload="metadata"
              poster={review.demoCoverUrl || undefined}
              src={review.demoVideoUrl}
              className={`w-full object-contain ${collectiveDesignMediaHeight}`}
            />
          ) : review.demo ? (
            <div className={`relative w-full ${collectiveDesignMediaHeight}`}>
              {image && (
                <img
                  src={image}
                  alt={review.itemName}
                  loading="lazy"
                  className="h-full w-full object-contain"
                />
              )}
              <span className="absolute left-3 top-3 rounded-lg bg-black/75 px-2 py-1 text-[10px] font-bold text-white">
                LOCAL CATALOG PREVIEW · NOT A REVIEW
              </span>
            </div>
          ) : (
            <div
              className={`relative w-full overflow-hidden ${collectiveDesignMediaHeight}`}
              onTouchStart={startSwipe}
              onTouchEnd={endSwipe}
            >
              {media?.type === 'VIDEO' ? (
                <video
                  key={media.id}
                  src={media.url}
                  controls
                  playsInline
                  preload="metadata"
                  className="absolute inset-0 h-full w-full object-contain"
                  aria-label={`Customer video ${mediaIndex + 1}`}
                />
              ) : media?.type === 'PHOTO' ? (
                <button
                  type="button"
                  onClick={() => {
                    if (Date.now() - lastSwipe.current > 450) {
                      onDetails(review);
                    }
                  }}
                  aria-label={`View full post by ${name}`}
                  className="absolute inset-0 h-full w-full"
                >
                  {unavailableMedia.includes(media.id) ? (
                    <span className="grid h-full w-full place-items-center px-5 text-center text-sm font-semibold text-[#817685]">
                      Review photo unavailable
                    </span>
                  ) : (
                    <img
                      key={media.id}
                      src={media.url}
                      alt={`Customer photo ${mediaIndex + 1}`}
                      loading="lazy"
                      className="h-full w-full object-contain"
                      onError={() => {
                        // docs/fiza-public-scroll-modern-share-qa-20261118.md:
                        // Keep public-media authorization intact and show a safe fallback.
                        console.warn('FIZA_PUBLIC_REVIEW_MEDIA_UNAVAILABLE');
                        setUnavailableMedia((current) =>
                          current.includes(media.id) ? current : [...current, media.id]
                        );
                      }}
                    />
                  )}
                </button>
              ) : null}
              {review.media.length > 1 && (
                <>
                  <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/60 px-2 py-1 text-[11px] text-white">
                    {mediaIndex + 1}/{review.media.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => changeMedia(-1)}
                    disabled={mediaIndex === 0}
                    aria-label="Previous customer media"
                    className="absolute left-3 top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-black/35 px-3 py-2 text-white disabled:opacity-30 md:block"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => changeMedia(1)}
                    disabled={mediaIndex >= review.media.length - 1}
                    aria-label="Next customer media"
                    className="absolute right-3 top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-black/35 px-3 py-2 text-white disabled:opacity-30 md:block"
                  >
                    ›
                  </button>
                  <div className="pointer-events-none absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 md:hidden">
                    {review.media.map((entry, index) => (
                      <span
                        key={entry.id}
                        aria-hidden="true"
                        className={`rounded-full shadow ${
                          index === mediaIndex ? 'h-2 w-2 bg-white' : 'h-1.5 w-1.5 bg-white/60'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
        {!review.demo && (
          <div className="mt-2 flex justify-center">
            <span className="rounded-full bg-[#EAF9F2] px-3 py-1 text-[10px] font-bold text-[#238266]">
              ✓ Verified purchase
            </span>
          </div>
        )}
      </div>
      <CollectivePostFooter
        title={caption.slice(0, 120)}
        onTitleClick={() => onDetails(review)}
        creatorName={name}
        creatorAvatarUrl={review.reviewerAvatarUrl}
        creatorType={
          review.demo
            ? 'Local sample only'
            : `Verified purchase${review.createdAt ? ' · ' + review.createdAt.slice(0, 10) : ''}`
        }
        socialActions={<VerifiedReviewEngagementActions review={review} />}
        reviews={
          !review.demo ? (
            <button
              type="button"
              onClick={() => onDetails(review)}
              className="flex items-center gap-2 text-left text-xs text-[#5F3055]"
            >
              <span className="font-bold">
                {'★'.repeat(Math.max(0, Math.min(5, review.rating)))}
                <span className="ml-1 text-[#807486]">{review.rating}/5 · Customer rating</span>
              </span>
              <span className="text-[#807486]">· {review.itemName}</span>
            </button>
          ) : null
        }
        commerce={
          canShop && displayPrice
            ? {
                description: `Current catalog · ${review.itemName} · ${displayPrice}`,
                actionLabel: 'View options',
                onAction: () => onShop(review),
              }
            : undefined
        }
      />
    </article>
  );
}

/** Optional Reviews filter only; no heading, separate styling or local samples in All. */
export function CollectiveVerifiedReviewCards({
  reviews,
  loading,
  error,
  more,
  onMore,
  onShop,
  onBusiness,
  onDetails,
}: {
  reviews: VerifiedCollectiveReview[];
  loading: boolean;
  error: string;
  more: boolean;
  onMore: () => void;
} & ReviewActions) {
  return (
    <section aria-label="Customer posts" className="space-y-4">
      {reviews.map((review) => (
        <CollectiveVerifiedReviewCard
          key={review.id}
          review={review}
          onShop={onShop}
          onBusiness={onBusiness}
          onDetails={onDetails}
        />
      ))}
      {loading && (
        <p role="status" className="py-4 text-center text-sm text-[#76677C]">
          Loading customer posts…
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-white p-4 text-sm text-[#9A5969]">
          {error}
        </p>
      )}
      {!loading && !error && reviews.length === 0 && (
        <p className="py-8 text-center text-sm text-[#827287]">
          No verified customer photo or video posts yet.
        </p>
      )}
      {more && (
        <button
          type="button"
          disabled={loading}
          onClick={onMore}
          className="w-full rounded-xl border border-[#E2D5E5] bg-white p-3 text-xs font-bold text-[#5F3055]"
        >
          Load more customer posts
        </button>
      )}
    </section>
  );
}

function SpotlightSlide({
  review,
  onShop,
  onBusiness,
  onDetails,
  suspended,
}: { review: VerifiedCollectiveReview; suspended: boolean } & ReviewActions) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const slideRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  // docs/fiza-spotlight-sound-v1.md — try audible playback after opening
  // Spotlight, but fall back to muted autoplay if a browser disallows sound.
  const [muted, setMuted] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const livePrice = useReviewedCatalogPrice(review, inView);
  useEffect(() => {
    const slide = slideRef.current;

    if (!slide || typeof IntersectionObserver === 'undefined') {
      setInView(true);

      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        setInView(Boolean(entries[0]?.isIntersecting && entries[0].intersectionRatio > 0.55));
      },
      { threshold: [0, 0.55, 0.8] }
    );
    observer.observe(slide);

    return () => observer.disconnect();
  }, []);
  const video =
    review.demo && review.demoVideoUrl
      ? { url: review.demoVideoUrl }
      : review.media.find((media) => media.type === 'VIDEO');

  useEffect(() => {
    const player = videoRef.current;

    if (!player) {
      return;
    }

    if (suspended || commentsOpen) {
      player.pause();

      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && entries[0].intersectionRatio > 0.6 && !userPaused) {
          void player.play().catch((error) => {
            if (error?.name === 'NotAllowedError') {
              // Browser autoplay restriction: continue visually and offer unmute.
              player.muted = true;
              setMuted(true);
              void player.play().catch(() => {
                /* Wait for explicit play tap. */
              });
            }
          });
        } else {
          player.pause();
        }
      },
      { threshold: [0, 0.6, 0.9] }
    );
    observer.observe(player);

    return () => {
      observer.disconnect();
      player.pause();
    };
  }, [video?.url, suspended, userPaused, commentsOpen]);

  const togglePlayback = () => {
    if (suspended || commentsOpen) {
      return;
    }

    if (!video) {
      setUserPaused((previous) => !previous);

      return;
    }
    const player = videoRef.current;

    if (!player) {
      return;
    }

    if (player.paused) {
      setUserPaused(false);
      void player.play().catch(() => {});
    } else {
      setUserPaused(true);
      player.pause();
    }
  };
  const canOpenItem = hasCatalogLink(review);
  const price = review.demo ? reelPriceLabel(review) : livePrice;
  const author = review.demo ? 'Local catalog preview' : review.reviewerName || 'Verified customer';

  if (!video && !review.demo) {
    return null;
  }

  return (
    <section
      ref={slideRef}
      className="relative mx-auto h-full w-full max-w-[490px] snap-start overflow-hidden bg-[#171219]"
    >
      {review.demo && (
        <div className="absolute inset-0 overflow-hidden">
          <style>{`@keyframes fizaDemoMotion {
            0% {transform: scale(1.04) translate(-1%, 0);}
            100% {transform: scale(1.20) translate(2%, -1%);}
          }`}</style>
          {review.demoCoverUrl ? (
            <img
              src={review.demoCoverUrl}
              alt={`Merchant catalog photograph of ${review.itemName}; this is a local preview, not a customer review`}
              className="h-full w-full object-cover"
              style={{
                animation: 'fizaDemoMotion 10s ease-in-out infinite alternate',
                animationPlayState: suspended || userPaused ? 'paused' : 'running',
              }}
            />
          ) : (
            <div className="grid h-full w-full place-items-center bg-gradient-to-br from-[#38273D] to-[#68506C]">
              <FaStore className="text-6xl text-white/40" />
            </div>
          )}
        </div>
      )}
      {video && (
        <video
          ref={videoRef}
          src={video.url}
          loop
          playsInline
          muted={muted}
          preload="metadata"
          controls={false}
          onClick={togglePlayback}
          aria-label={
            review.demo
              ? `Catalog video preview of ${review.itemName}; tap to pause or play`
              : `Verified video review of ${review.itemName}; tap to pause or play`
          }
          className="absolute inset-0 h-full w-full object-contain"
        />
      )}
      {!video && review.demo && (
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={userPaused ? 'Resume catalog preview' : 'Pause catalog preview'}
          className="absolute inset-0 z-[1] w-full"
        />
      )}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[32%] bg-gradient-to-b from-black/70 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[50%] bg-gradient-to-t from-black/90 via-black/45 to-transparent" />

      <div className="absolute left-4 right-4 top-[max(5rem,env(safe-area-inset-top))] z-10 flex items-start justify-between gap-3 text-white">
        <button
          type="button"
          onClick={() => onDetails(review)}
          aria-label={`View post by ${author}`}
          className="flex min-w-0 items-center gap-2 rounded-full bg-black/45 py-1.5 pl-1.5 pr-3 text-left backdrop-blur-sm"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full border border-white/40 bg-[#5F3055]/80 font-bold">
            {review.reviewerAvatarUrl && /^https:\/\//i.test(review.reviewerAvatarUrl) ? (
              <img
                src={review.reviewerAvatarUrl}
                alt=""
                className="h-full w-full rounded-full object-cover"
              />
            ) : (
              author.slice(0, 1).toUpperCase()
            )}
          </span>
          <span className="min-w-0">
            <strong className="block truncate text-xs">{author}</strong>
            <span className="block text-[10px] text-white/80">
              {review.demo ? 'Not a customer review' : 'Verified purchase'}
            </span>
          </span>
        </button>
        {price && (
          <button
            type="button"
            onClick={() => onShop(review)}
            aria-label={`View ${review.itemName}, ${price}`}
            className="max-w-[48%] shrink-0 rounded-full bg-white px-3 py-2.5 text-xs font-extrabold text-[#39263E] shadow-md"
          >
            {price}
          </button>
        )}
      </div>

      <div className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-4 right-16 z-10 text-white">
        {review.demo && (
          <span className="mb-2 inline-block rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold">
            LOCAL CATALOG PREVIEW · NOT A REVIEW
          </span>
        )}
        {!review.demo && (
          <span className="mb-2 inline-block rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold">
            ✓ Verified purchase · ★ {review.rating}/5
          </span>
        )}
        <button
          type="button"
          onClick={() => onDetails(review)}
          className="block max-w-full text-left text-lg font-extrabold leading-tight hover:underline"
          aria-label={`View post details for ${review.itemName}`}
        >
          {review.reviewText && !review.demo
            ? review.reviewText.trim().split('\n')[0].slice(0, 95)
            : review.itemName}
        </button>
        {review.reviewText && !review.demo && (
          <p className="mt-2 line-clamp-2 text-xs leading-5 text-white/90">{review.itemName}</p>
        )}
      </div>

      <div className="absolute right-3 top-[39%] z-10 flex flex-col items-center gap-2.5 text-white">
        <VerifiedReviewEngagementActions
          review={review}
          mode="reel"
          onCommentsOpen={setCommentsOpen}
        />
        <button
          type="button"
          onClick={() => onBusiness(review.businessUsername)}
          aria-label={`Open ${review.businessName} business profile`}
          className="relative grid h-10 w-10 place-items-center overflow-hidden rounded-full border border-white/50 bg-black/50"
        >
          <FaStore size={17} />
          {review.businessLogoUrl && /^https:\/\//i.test(review.businessLogoUrl) && (
            <img
              src={review.businessLogoUrl}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
        </button>
        {video && (
          <button
            type="button"
            aria-label={muted ? 'Unmute video' : 'Mute video'}
            onClick={() => setMuted((old) => !old)}
            className="grid h-10 w-10 place-items-center rounded-full bg-black/50"
          >
            {muted ? <FaVolumeMute /> : <FaVolumeUp />}
          </button>
        )}
      </div>
    </section>
  );
}

export function CollectiveSpotlight({
  open,
  suspended = false,
  reviews,
  loading,
  error,
  more,
  onMore,
  onClose,
  onShop,
  onBusiness,
  onDetails,
}: {
  open: boolean;
  suspended?: boolean;
  reviews: VerifiedCollectiveReview[];
  loading: boolean;
  error: string;
  more: boolean;
  onMore: () => void;
  onClose: () => void;
} & ReviewActions) {
  useEffect(() => {
    if (!open || suspended) {
      return;
    }
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handler);

    return () => document.removeEventListener('keydown', handler);
  }, [open, suspended, onClose]);

  if (!open) {
    return null;
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Spotlight verified customer videos"
      aria-hidden={suspended}
      className={`fixed inset-0 z-[350] bg-[#171219] text-white ${
        suspended ? 'pointer-events-none' : ''
      }`}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent p-3">
        <div className="pointer-events-auto">
          <p className="text-base font-extrabold">Spotlight</p>
          <p className="text-[11px] text-white/80">
            {reviews.every((review) => review.demo)
              ? 'Local samples · Live merchant catalog · Swipe to shop'
              : 'Real customers · Shop the result'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Spotlight"
          className="pointer-events-auto grid h-10 w-10 place-items-center rounded-full bg-white/20"
        >
          <FaTimes />
        </button>
      </div>
      <div
        className="h-dvh snap-y snap-mandatory overflow-y-auto overscroll-contain scroll-smooth"
        aria-label="Swipe vertically between verified customer videos"
      >
        {reviews.map((review) => (
          <div key={review.id} className="h-dvh snap-start">
            <SpotlightSlide
              review={review}
              onShop={onShop}
              onBusiness={onBusiness}
              onDetails={onDetails}
              suspended={suspended}
            />
          </div>
        ))}
        {!reviews.length && (
          <div className="grid h-dvh place-items-center p-8 text-center">
            <div>
              <FaPlay className="mx-auto mb-4 text-3xl text-white/60" />
              <h2 className="text-lg font-bold">Verified customer videos</h2>
              <p className="mt-2 max-w-xs text-sm text-white/70">
                {loading
                  ? 'Loading videos…'
                  : error || 'No verified public videos yet. Customer results will appear here.'}
              </p>
            </div>
          </div>
        )}
        {more && (
          <div className="flex h-40 snap-start items-center justify-center">
            <button
              type="button"
              onClick={onMore}
              disabled={loading}
              className="rounded-xl bg-white px-5 py-3 text-xs font-bold text-[#432444] disabled:opacity-60"
            >
              {loading ? 'Loading…' : 'Load more videos'}
            </button>
          </div>
        )}
      </div>
      {reviews.length > 0 && (
        <span className="pointer-events-none absolute right-3 top-20 z-10 text-[10px] text-white/70">
          {reviews.every((review) => review.demo)
            ? 'Swipe through 4 sample items'
            : 'Swipe up for the next video'}
          <FaArrowUp className="ml-1 inline" />
        </span>
      )}
    </div>,
    document.body
  );
}
