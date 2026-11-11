import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CollectiveVerifiedReviewCard as ReviewCard } from '../../features/commerce/collective/CollectiveVerifiedReviewViews';
import CollectiveReviewDetailsSheet from '../../features/commerce/collective/CollectiveReviewDetailsSheet';
import CollectiveReviewShopSheet from '../../features/commerce/collective/CollectiveReviewShopSheet';
import { getPublicVerifiedReview, type VerifiedCollectiveReview } from '../../features/commerce/collective/collectiveVerifiedReviews';

/** Public permalink; never reveals buyer order metadata or private media storage keys. */
export default function CollectivePublicVerifiedReviewPage() {
  const {reviewId} = useParams();
  const id = Number(reviewId);
  const [review, setReview] = useState<VerifiedCollectiveReview | null>(null);
  const [details, setDetails] = useState<VerifiedCollectiveReview | null>(null);
  const [shop, setShop] = useState<VerifiedCollectiveReview | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let live = true;
    setReview(null);setError('');
    void getPublicVerifiedReview(id).then(value => {
      if (live) setReview(value);
    }).catch(reason => {
      if (live) setError(reason?.message || 'Review unavailable');
    });
    return () => {live = false;};
  }, [id]);
  const business = (username: string) => {
    if (/^[a-zA-Z0-9_-]{1,60}$/.test(username)) {
      window.location.assign(`/designer/${encodeURIComponent(username)}`);
    }
  };
  return <main className="min-h-dvh bg-[#F8F9FB] p-4 text-[#302339]">
    <header className="mx-auto mb-6 flex max-w-2xl items-center justify-between">
      <strong>Fiza AI · Verified customer review</strong>
      <Link to="/" className="text-sm font-bold text-[#5F3055]">Explore Fiza AI</Link>
    </header>
    <div className="mx-auto max-w-2xl">
      {error && <p role="alert" className="rounded-xl bg-white p-6">{error}</p>}
      {!review && !error && <p role="status">Loading verified review…</p>}
      {review && <ReviewCard review={review} onDetails={setDetails}
        onShop={setShop} onBusiness={business}/>}
    </div>
    <CollectiveReviewDetailsSheet review={details}
      onClose={() => setDetails(null)} onBusiness={business} onShop={setShop}/>
    <CollectiveReviewShopSheet review={shop} onClose={() => setShop(null)}/>
  </main>;
}
