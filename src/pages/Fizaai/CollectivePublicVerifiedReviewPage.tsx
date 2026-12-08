import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import PublicShareHeader from './PublicShareHeader';
import { CollectiveVerifiedReviewCard as ReviewCard } from '../../features/commerce/collective/CollectiveVerifiedReviewViews';
import CollectiveReviewDetailsSheet from '../../features/commerce/collective/CollectiveReviewDetailsSheet';
import CollectiveReviewShopSheet from '../../features/commerce/collective/CollectiveReviewShopSheet';
import {
  getPublicVerifiedReview,
  type VerifiedCollectiveReview,
} from '../../features/commerce/collective/collectiveVerifiedReviews';

/** Public permalink; never reveals buyer order metadata or private media storage keys. */
export default function CollectivePublicVerifiedReviewPage() {
  const { reviewId } = useParams();
  const id = Number(reviewId);
  const [review, setReview] = useState<VerifiedCollectiveReview | null>(null);
  const [details, setDetails] = useState<VerifiedCollectiveReview | null>(null);
  const [shop, setShop] = useState<VerifiedCollectiveReview | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    setReview(null);
    setError('');
    void getPublicVerifiedReview(id)
      .then((value) => {
        if (live) {
          setReview(value);
        }
      })
      .catch((reason) => {
        if (live) {
          setError(reason?.message || 'Review unavailable');
        }
      });

    return () => {
      live = false;
    };
  }, [id]);
  const business = (username: string) => {
    if (/^[a-zA-Z0-9_-]{1,60}$/.test(username)) {
      window.location.assign(`/designer/${encodeURIComponent(username)}`);
    }
  };

  return (
    <main className="min-h-dvh bg-[#F8F9FB] text-[#302339]">
      <PublicShareHeader section="Verified customer review" />
      <div className="mx-auto w-full max-w-2xl p-4 md:pt-8">
        <div className="mx-auto max-w-2xl">
          {error && (
            <p role="alert" className="rounded-xl bg-white p-6">
              {error}
            </p>
          )}
          {!review && !error && <p role="status">Loading verified review…</p>}
          {review && (
            <ReviewCard
              review={review}
              onDetails={setDetails}
              onShop={setShop}
              onBusiness={business}
            />
          )}
        </div>
      </div>
      <CollectiveReviewDetailsSheet
        review={details}
        onClose={() => setDetails(null)}
        onBusiness={business}
        onShop={setShop}
      />
      <CollectiveReviewShopSheet review={shop} onClose={() => setShop(null)} />
    </main>
  );
}
