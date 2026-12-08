import React, { useEffect, useState } from 'react';
import {
  REAL_REVIEWS_ENABLED,
  REVIEW_MEDIA_ENABLED,
  REVIEW_VIDEO_ENABLED,
  getMyOrderReview,
  getMyItemReview,
  getItemReviewMedia,
  removeItemReviewMedia,
  saveCustomerReview,
  uploadItemReviewMedia,
  ReviewMedia,
} from './customerReviewsApi';

/**
 * docs/fiza-order-review-media-coins-v1.md
 * Business reviews: rating/text only on non-draft orders.
 * Delivered purchased-item reviews: rating/text plus media, max 10 Fiza AI Tokens total.
 */
export default function FizaOrderReviewSheet({
  username,
  orderId,
  itemId,
  label,
  onClose,
}: {
  username: string;
  orderId: number;
  itemId: number | null;
  label: string;
  onClose: () => void;
}) {
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [photos, setPhotos] = useState<File[]>([]);
  const [video, setVideo] = useState<File | null>(null);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [existingReviewId, setExistingReviewId] = useState<number | null>(null);
  const [existingMedia, setExistingMedia] = useState<ReviewMedia[]>([]);
  const [totalEarned, setTotalEarned] = useState(0);
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  // undefined = backend hasn't returned linkage metadata; null = confirmed offline item.
  const [catalogLink, setCatalogLink] = useState<
    { type: 'product' | 'service'; id: number } | null | undefined
  >(undefined);

  const applyCatalogLink = (review: {
    catalogItemType?: 'product' | 'service' | null;
    catalogItemId?: number | null;
  }) => {
    if (review.catalogItemType === undefined) {
      return;
    }

    if (review.catalogItemType && review.catalogItemId && review.catalogItemId > 0) {
      setCatalogLink({ type: review.catalogItemType, id: review.catalogItemId });
    } else {
      setCatalogLink(null);
    }
  };

  const isItemReview = itemId !== null;
  const hasNewMedia = isItemReview && (photos.length > 0 || video !== null);
  const canUpload = isItemReview && REAL_REVIEWS_ENABLED && REVIEW_MEDIA_ENABLED;

  useEffect(() => {
    const urls = photos.map((file) => URL.createObjectURL(file));

    if (video) {
      urls.push(URL.createObjectURL(video));
    }

    setPreviewUrls(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [photos, video]);

  useEffect(() => {
    if (!REAL_REVIEWS_ENABLED) {
      return;
    }

    let cancelled = false;

    const load = async () => {
      try {
        const saved =
          itemId === null
            ? await getMyOrderReview(username, orderId)
            : await getMyItemReview(username, orderId, itemId);

        if (!saved || cancelled) {
          return;
        }

        const summary =
          itemId !== null && canUpload ? await getItemReviewMedia(username, saved.id) : null;

        if (!cancelled) {
          setExistingReviewId(saved.id);
          applyCatalogLink(saved);
          setRating(saved.rating);
          setReviewText(saved.reviewText || '');
          setExistingMedia(summary?.media || []);
          setTotalEarned(summary?.totalRewardCoins || 0);
        }
      } catch (reason: any) {
        if (!cancelled) {
          setError(reason?.message || 'Could not load your previous review.');
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [username, orderId, itemId, canUpload]);

  const selectPhotos = (files: FileList | null) => {
    if (!files) {
      return;
    }

    const selected = Array.from(files);
    const existingCount = existingMedia.filter((entry) => entry.type === 'PHOTO').length;

    if (
      selected.length + photos.length + existingCount > 5 ||
      selected.some(
        (file) =>
          !['image/jpeg', 'image/png'].includes(file.type) ||
          file.size === 0 ||
          file.size > 10 * 1024 * 1024
      )
    ) {
      setError('Choose up to five JPEG/PNG photos, each under 10 MB.');

      return;
    }

    setError('');
    setPhotos((current) => [...current, ...selected]);
  };

  const selectVideo = (files: FileList | null) => {
    const selected = files?.[0];

    if (!selected) {
      return;
    }

    if (selected.type !== 'video/mp4' || selected.size > 25 * 1024 * 1024) {
      setError('Choose an MP4 video under 25 MB.');

      return;
    }

    setVideo(selected);
    setError('');
  };

  const removeSavedMedia = async (mediaId: number) => {
    if (!existingReviewId || removingId !== null) {
      return;
    }

    setRemovingId(mediaId);
    setError('');

    try {
      await removeItemReviewMedia(username, existingReviewId, mediaId);
      setExistingMedia((current) => current.filter((entry) => entry.id !== mediaId));
      setNotice('Media removed from the public review.');
      window.dispatchEvent(
        new CustomEvent('fiza:reviews-updated', {
          detail: { username, orderId, itemId },
        })
      );
    } catch (reason: any) {
      setError(reason?.message || 'Could not remove media.');
    } finally {
      setRemovingId(null);
    }
  };

  const submit = async () => {
    if (saving || !REAL_REVIEWS_ENABLED || rating < 1) {
      return;
    }

    if (hasNewMedia && !canUpload) {
      setError('Photo and video upload are not enabled on this build.');

      return;
    }

    if (video && (!REVIEW_VIDEO_ENABLED || existingMedia.some((m) => m.type === 'VIDEO'))) {
      setError('Video uploads are not currently available for this review.');

      return;
    }

    setSaving(true);
    setError('');
    setNotice('');

    try {
      // Only a purchased-item review can carry media and earn Fiza AI Tokens.
      const saved = await saveCustomerReview(username, orderId, itemId, rating, reviewText.trim());
      setExistingReviewId(saved.id);
      applyCatalogLink(saved);
      // The text/rating review is persisted before any optional media uploads.
      // Let already-open business and product pages refresh their public ratings.
      window.dispatchEvent(
        new CustomEvent('fiza:reviews-updated', { detail: { username, orderId, itemId } })
      );
      setNotice(
        isItemReview
          ? 'Your verified purchased-item review was saved.'
          : 'Your verified overall order review was saved.'
      );
      let credited = 0;
      const submittedPhotos = [...photos];
      let photosUploaded = 0;
      let videoUploaded = false;

      try {
        for (const photo of submittedPhotos) {
          const result = await uploadItemReviewMedia(username, saved.id, photo, 'PHOTO');

          photosUploaded++;
          credited += result.creditedNow;
        }

        if (video) {
          const result = await uploadItemReviewMedia(username, saved.id, video, 'VIDEO');

          videoUploaded = true;
          credited += result.creditedNow;
        }
      } catch (uploadError: any) {
        setPhotos(submittedPhotos.slice(photosUploaded));

        if (videoUploaded) {
          setVideo(null);
        }

        const summary = await getItemReviewMedia(username, saved.id);
        setExistingMedia(summary.media);
        setTotalEarned(summary.totalRewardCoins);

        // A partial upload can earn Coins: animate only the confirmed amount.
        if (credited > 0) {
          window.dispatchEvent(
            new CustomEvent('fiza:review-coins-credited', { detail: { amount: credited } })
          );
        }
        window.dispatchEvent(new Event('fiza:review-rewards-updated'));
        setError(
          `Your item review was saved, but some media could not upload. ${
            uploadError?.message || ''
          }`
        );

        return;
      }

      setPhotos([]);
      setVideo(null);

      if (canUpload) {
        const summary = await getItemReviewMedia(username, saved.id);
        setExistingMedia(summary.media);
        setTotalEarned(summary.totalRewardCoins);
      }

      setNotice(
        credited > 0
          ? `Your review is public. +${credited} Fiza AI Coins earned!`
          : photosUploaded > 0 || videoUploaded
            ? 'Your review and uploaded photos/videos are now public.'
            : isItemReview
              ? 'Your verified purchased-item review was saved.'
              : 'Your verified overall order review was saved.'
      );

      // docs/fiza-earned-coin-wallet-v1.md: animate only verified backend credits.
      if (credited > 0) {
        window.dispatchEvent(
          new CustomEvent('fiza:review-coins-credited', { detail: { amount: credited } })
        );
      }

      if (photosUploaded > 0 || videoUploaded) {
        window.dispatchEvent(
          new CustomEvent('fiza:reviews-updated', {
            detail: { username, orderId, itemId },
          })
        );
      }

      if (itemId !== null) {
        // No Coins are minted here; read-only header recalculates the ledger.
        window.dispatchEvent(new Event('fiza:review-rewards-updated'));
      }
    } catch (reason: any) {
      setError(reason?.message || 'Could not save your review.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isItemReview ? 'Review your delivered item' : 'Review your Darzee order'}
      className="fixed inset-0 z-[300] flex items-end justify-center bg-black/50 sm:items-center sm:p-6"
    >
      <div className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-[28px] bg-white p-5 shadow-xl sm:rounded-[28px] sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-[#8E8192]">
              {isItemReview ? 'DARZEE · Verified purchased item' : 'DARZEE · Verified order'}
            </p>
            <h3 className="mt-1 text-xl font-extrabold text-[#241F2A]">{label}</h3>
            <p className="mt-1 text-xs text-[#8B7F8E]">Order #{orderId}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close review"
            className="grid h-10 w-10 place-items-center rounded-xl border"
          >
            ×
          </button>
        </div>

        {!REAL_REVIEWS_ENABLED && (
          <p role="status" className="mt-4 rounded-xl bg-[#F8F4FA] p-3 text-xs">
            Preview only. Verified review writes are disabled until staging is ready.
          </p>
        )}

        {isItemReview && canUpload && (
          <div
            className="mt-4 rounded-xl border border-[#E7D9EC] bg-[#FBF6FC] px-4 py-3 text-xs leading-5 text-[#593052]"
            role="note"
          >
            <p className="font-extrabold">
              Earn up to 10 Fiza AI Tokens for this verified purchased-item review
            </p>
            <p className="mt-1">
              Qualifying photos earn 5 tokens total. A qualifying video brings it to 10 total.
              Multiple uploads and re-uploads cannot earn more than 10 for the same item review.
            </p>
            {totalEarned > 0 && (
              <p className="mt-1 font-bold" role="status">
                Already earned: {totalEarned} of 10 Fiza AI Tokens.
                {totalEarned >= 10
                  ? ' Maximum reward reached.'
                  : ' Only the remaining amount can be earned.'}
              </p>
            )}
          </div>
        )}
        <div className="mt-5 flex gap-1" aria-label="Star rating">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              type="button"
              key={value}
              aria-label={`Rate ${value} stars`}
              aria-pressed={rating === value}
              onClick={() => setRating(value)}
              className={`flex-1 rounded-xl py-2 text-3xl ${
                value <= rating ? 'text-amber-500' : 'text-[#D8D0DB]'
              }`}
            >
              ★
            </button>
          ))}
        </div>
        <textarea
          value={reviewText}
          onChange={(event) => setReviewText(event.target.value)}
          maxLength={3000}
          rows={4}
          aria-label="Review text"
          placeholder="Tell others about your experience (optional)"
          className="mt-3 w-full resize-y rounded-xl border p-3 text-sm"
        />

        {isItemReview && !canUpload && (
          <p className="mt-4 rounded-xl border border-[#E9E0EB] p-3 text-xs text-[#736779]">
            Photo and video reviews are being prepared for secure uploads. Ratings and text reviews
            work now; media rewards are not yet enabled.
          </p>
        )}

        {isItemReview && canUpload && (
          <section className="mt-4 space-y-3 rounded-xl border border-[#E9E0EB] p-3">
            <p className="text-sm font-bold">Share photos or a video (optional)</p>
            <p className="text-xs text-[#665A6B]">
              Photos and videos publish publicly with this verified item review when uploaded. You
              can remove them later.
            </p>
            <div className="flex flex-wrap gap-2 text-xs font-semibold text-[#5F3055]">
              <label className="cursor-pointer rounded-xl border px-3 py-2">
                Add photos
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  multiple
                  className="sr-only"
                  onChange={(event) => {
                    selectPhotos(event.target.files);
                    event.target.value = '';
                  }}
                />
              </label>
              <label className="cursor-pointer rounded-xl border px-3 py-2">
                Add video
                <input
                  type="file"
                  accept="video/mp4"
                  className="sr-only"
                  onChange={(event) => {
                    selectVideo(event.target.files);
                    event.target.value = '';
                  }}
                />
              </label>
            </div>
            {(previewUrls.length > 0 || existingMedia.length > 0) && (
              <div className="grid grid-cols-3 gap-2">
                {existingMedia.map((entry) => (
                  <div key={entry.id} className="relative overflow-hidden rounded-lg border">
                    {entry.type === 'PHOTO' ? (
                      <img
                        src={entry.url}
                        alt="Uploaded review media"
                        className="h-24 w-full object-cover"
                      />
                    ) : (
                      <video src={entry.url} controls preload="metadata" className="h-24 w-full" />
                    )}
                    <button
                      type="button"
                      disabled={removingId !== null}
                      aria-label="Remove uploaded media"
                      onClick={() => void removeSavedMedia(entry.id)}
                      className="absolute right-1 top-1 rounded-full bg-white px-2"
                    >
                      ×
                    </button>
                  </div>
                ))}
                {photos.map((file, index) => (
                  <div
                    key={`${file.name}-${index}`}
                    className="relative overflow-hidden rounded-lg border"
                  >
                    {previewUrls[index] && (
                      <img
                        src={previewUrls[index]}
                        alt={`Selected photo ${index + 1}`}
                        className="h-24 w-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      aria-label={`Remove selected photo ${index + 1}`}
                      onClick={() => setPhotos((current) => current.filter((_, i) => i !== index))}
                      className="absolute right-1 top-1 rounded-full bg-white px-2"
                    >
                      ×
                    </button>
                  </div>
                ))}
                {video && (
                  <div className="relative overflow-hidden rounded-lg border">
                    {previewUrls[photos.length] && (
                      <video
                        src={previewUrls[photos.length]}
                        controls
                        preload="metadata"
                        className="h-24 w-full object-cover"
                      />
                    )}
                    <button
                      type="button"
                      aria-label="Remove selected video"
                      onClick={() => setVideo(null)}
                      className="absolute right-1 top-1 rounded-full bg-white px-2"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            )}

            <p className="text-xs text-[#817685]">
              {canUpload
                ? REVIEW_VIDEO_ENABLED
                  ? 'Uploaded media will be public on this review.'
                  : 'Photo upload is available; video uploads are not enabled yet.'
                : 'Media preview only until secure uploads are enabled. No Coins are credited for previews.'}
            </p>
            {totalEarned > 0 && (
              <p className="text-xs font-semibold text-[#5F3055]">
                Already earned for this review: {totalEarned} of 10 Fiza AI Tokens
              </p>
            )}
          </section>
        )}

        {error && (
          <p role="alert" className="mt-3 text-xs text-red-700">
            {error}
          </p>
        )}
        {notice ? (
          <section
            role="status"
            aria-live="polite"
            className="mt-4 rounded-2xl border-2 border-[#D6E8DA] bg-white p-4 shadow-sm"
          >
            <div className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#E9F7EC] text-2xl font-bold text-[#247748]"
              >
                ✓
              </span>
              <div className="min-w-0">
                <h4 className="text-base font-extrabold text-[#243B2C]">
                  Review submitted successfully!
                </h4>
                <p className="mt-1 text-sm font-semibold text-[#356846]">{notice}</p>
                <p className="mt-2 text-xs leading-5 text-[#655B69]">
                  {isItemReview
                    ? catalogLink
                      ? `Your review is linked to the purchased ${catalogLink.type} (catalog #${catalogLink.id}) and is also visible under the business's Purchased products & services reviews. Item ratings do not change the overall business score.`
                      : catalogLink === null
                        ? "Your review is visible in the business's Reviews → Purchased products & services section. This offline item was not linked to a catalog listing, so it does not affect a product's rating."
                        : "Your review is saved as a verified purchased-item review. Check the business's Purchased products & services reviews section."
                    : 'Find this review in the business profile under Reviews. Overall order reviews contribute to the business rating.'}
                </p>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl bg-[#5F3055] px-4 py-3 text-sm font-bold text-white"
              >
                Done
              </button>
              <button
                type="button"
                onClick={() => setNotice('')}
                className="rounded-xl border border-[#E3D7E5] px-4 py-3 text-sm font-bold text-[#5F3055]"
              >
                Edit review
              </button>
            </div>
          </section>
        ) : (
          <button
            type="button"
            disabled={!REAL_REVIEWS_ENABLED || rating < 1 || saving}
            onClick={() => void submit()}
            className="mt-4 w-full rounded-xl bg-[#5F3055] p-3.5 text-sm font-bold text-white disabled:opacity-40"
          >
            {saving ? 'Saving…' : isItemReview ? 'Submit item review' : 'Submit order review'}
          </button>
        )}
      </div>
    </div>
  );
}
