import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  getPublicVerifiedReview,
  type VerifiedCollectiveReview,
} from './collectiveVerifiedReviews';
import { collectiveSocialToken } from './collectiveSocialAuth';

/** Saved verified reviews are a separate typed favorite, never a fake feed ID. */
export default function SavedVerifiedReviewFavorites({
  onPresence,
  emptyState = false,
  previewLimit,
  onViewAll,
}: {
  onPresence?: (hasReviews: boolean) => void;
  emptyState?: boolean;
  previewLimit?: number;
  onViewAll?: () => void;
}) {
  const [allIds, setAllIds] = useState<number[]>([]);
  const [reviews, setReviews] = useState<VerifiedCollectiveReview[]>([]);
  const [limit, setLimit] = useState(previewLimit || 12);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let live = true;
    const load = async () => {
      const token = collectiveSocialToken();

      if (!token) {
        onPresence?.(false);

        return;
      }
      const base = String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');
      setLoading(true);
      try {
        const response = await fetch(`${base}/api/collective/reviews/favorites`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });

        if (!response.ok) {
          throw new Error('Cannot load saved reviews.');
        }
        const ids: unknown = await response.json();
        const clean = Array.isArray(ids)
          ? (ids.filter((x: unknown) => Number.isSafeInteger(x) && Number(x) > 0) as number[])
          : [];

        if (!live) {
          return;
        }
        setAllIds(clean);
        onPresence?.(clean.length > 0);
      } catch (reason: any) {
        if (live) {
          setError(reason?.message || 'Unable to load saved reviews.');
        }
      } finally {
        if (live) {
          setLoading(false);
        }
      }
    };
    void load();
    const changed = (event: Event) => {
      const data = (event as CustomEvent<{ id: number; status: { favorited: boolean } }>).detail;

      if (data?.status?.favorited === false) {
        setAllIds((items) => items.filter((id) => id !== data.id));
        setReviews((items) => items.filter((review) => review.id !== data.id));
      }
    };
    window.addEventListener('fiza:review-engagement', changed);

    return () => {
      live = false;
      window.removeEventListener('fiza:review-engagement', changed);
    };
  }, []); // Fetch once when opening Favorites; saved reviews are refreshed upon next visit.

  useEffect(() => {
    let live = true;
    const subset = allIds.slice(0, limit);

    if (!subset.length) {
      setReviews([]);

      return;
    }
    void Promise.all(subset.map((id) => getPublicVerifiedReview(id).catch(() => null))).then(
      (items) => {
        if (live) {
          setReviews(items.filter((x): x is VerifiedCollectiveReview => x !== null));
        }
      }
    );

    return () => {
      live = false;
    };
  }, [allIds, limit]);

  if (!allIds.length && !loading && !error && !emptyState) {
    return null;
  }

  return (
    <section className="mx-auto mb-6 max-w-[1400px]" aria-label="Saved customer reviews">
      <h3 className="mb-3 text-base font-extrabold text-[#281D2B]">Saved customer reviews</h3>
      {loading && <p className="text-xs text-[#817785]">Loading saved reviews…</p>}
      {error && (
        <p role="alert" className="text-xs text-[#A53E54]">
          {error}
        </p>
      )}
      {emptyState && !loading && allIds.length === 0 && !error && (
        <p className="rounded-2xl border border-dashed border-[#E3D8E7] bg-white px-5 py-12 text-center text-sm text-[#817785]">
          No saved reviews yet. Save a verified customer review to find it here.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {reviews.map((review) => (
          <Link
            to={`/reviews/${review.id}`}
            key={review.id}
            className="overflow-hidden rounded-2xl border border-[#E6DEE9] bg-white"
          >
            <div className="aspect-[4/5] overflow-hidden bg-[#F2EDF3]">
              {review.media.find((m) => m.type === 'PHOTO')?.url ? (
                <img
                  src={review.media.find((m) => m.type === 'PHOTO')?.url}
                  loading="lazy"
                  alt={review.itemName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="grid h-full place-items-center text-xs text-[#817785]">
                  Video review
                </div>
              )}
            </div>
            <div className="space-y-1 p-3">
              <p className="truncate text-sm font-bold">{review.itemName}</p>
              <p className="text-[11px] text-[#817785]">
                ★ {review.rating}/5 · {review.businessName}
              </p>
              <p className="line-clamp-2 text-xs">
                {review.reviewText || 'Verified customer review'}
              </p>
            </div>
          </Link>
        ))}
      </div>
      {previewLimit && onViewAll && allIds.length > previewLimit && (
        <button type="button" onClick={onViewAll} className="mt-4 text-sm font-bold text-[#5F3055]">
          See all saved reviews
        </button>
      )}
      {limit < allIds.length && !previewLimit && (
        <button
          type="button"
          onClick={() => setLimit((v) => v + 12)}
          className="mt-4 rounded-xl border border-[#DED5E0] px-4 py-2 text-sm font-bold text-[#5F3055]"
        >
          More saved reviews
        </button>
      )}
    </section>
  );
}
