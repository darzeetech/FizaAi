import { useCallback, useEffect, useState } from 'react';
import { FaRegHeart, FaHeart, FaRegStar, FaStar, FaRegComment, FaShareAlt } from 'react-icons/fa';
import { CollectivePostSocialActions } from './CollectivePostFooter';
import CollectiveCommentsSheet from './CollectiveCommentsSheet';
import type { VerifiedCollectiveReview } from './collectiveVerifiedReviews';
import { collectiveSocialToken } from './collectiveSocialAuth';
import { publicShareSignupHref } from '../../../pages/Fizaai/publicShareAuth';
import {
  isReviewEngagementStatus,
  readReviewEngagement,
  rememberReviewEngagement,
  type ReviewEngagementStatus,
} from './reviewEngagementBatch';

type Status = ReviewEngagementStatus;
const empty: Status = { likes: 0, favorites: 0, comments: 0, liked: false, favorited: false };
const base = () => String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');
const userToken = collectiveSocialToken;
const sameStatus = isReviewEngagementStatus;

export function reviewPublicLink(id: number): string {
  return `${window.location.origin}/reviews/${id}`;
}

export default function VerifiedReviewEngagementActions({
  review,
  mode = 'bar',
  onCommentsOpen,
}: {
  review: Pick<VerifiedCollectiveReview, 'id' | 'itemName'> & { demo?: boolean };
  mode?: 'bar' | 'reel';
  onCommentsOpen?: (open: boolean) => void;
}) {
  const [status, setStatus] = useState<Status | null>(null);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const id = review.id;
  // docs/fiza-collective-engagement-batch-qa-v1.md: shared page-level status reads.
  const updateFromServer = useCallback(
    async (force = false) => {
      if (review.demo) {
        return;
      }
      const payload = await readReviewEngagement(id, force);

      if (payload) {
        setStatus(payload);
        window.dispatchEvent(
          new CustomEvent('fiza:review-engagement', {
            detail: { id, status: payload },
          })
        );
      }
    },
    [id, review.demo]
  );

  useEffect(() => {
    setStatus(null);
    void updateFromServer();
    const sync = (event: Event) => {
      const detail = (event as CustomEvent<{ id: number; status: Status }>).detail;

      if (detail?.id === id && sameStatus(detail.status)) {
        setStatus(detail.status);
      }
    };
    const authChanged = () => {
      setStatus(null);
      void updateFromServer();
    };
    window.addEventListener('fiza:review-engagement', sync);
    window.addEventListener('fiza:auth-changed', authChanged);

    return () => {
      window.removeEventListener('fiza:review-engagement', sync);
      window.removeEventListener('fiza:auth-changed', authChanged);
    };
  }, [id, updateFromServer]);

  const toggle = async (kind: 'likes' | 'favorites') => {
    if (review.demo || busy) {
      return;
    }
    const token = userToken();

    if (!token) {
      // docs/fiza-public-share-navigation-qa-20261118.md: return to this review after WhatsApp login.
      window.location.assign(publicShareSignupHref());

      return;
    }

    if (!status) {
      setMessage('Review engagement is unavailable.');

      return;
    }
    const selected = kind === 'likes' ? current.liked : current.favorited;
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch(`${base()}/api/collective/reviews/${id}/${kind}`, {
        method: selected ? 'DELETE' : 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error(
          response.status === 401 || response.status === 403
            ? 'Sign in to continue.'
            : 'Could not update this review.'
        );
      }
      const value = await response.json();

      if (sameStatus(value)) {
        rememberReviewEngagement(id, value);
        setStatus(value);
        window.dispatchEvent(
          new CustomEvent('fiza:review-engagement', {
            detail: { id, status: value },
          })
        );
      }
    } catch (cause: any) {
      setMessage(cause?.message || 'Please try again.');
    } finally {
      setBusy(false);
    }
  };
  const openComments = () => {
    if (review.demo) {
      return;
    }
    setCommentsOpen(true);
    onCommentsOpen?.(true);
  };
  const closeComments = () => {
    setCommentsOpen(false);
    onCommentsOpen?.(false);
    void updateFromServer(true);
  };
  const share = async () => {
    if (review.demo) {
      return;
    }
    const link = reviewPublicLink(id);
    setMessage('');
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ title: `Verified review · ${review.itemName}`, url: link });
      } else {
        await navigator.clipboard.writeText(link);
        setMessage('Review link copied.');
      }
    } catch (cause: any) {
      if (cause?.name !== 'AbortError') {
        setMessage('Unable to share review link.');
      }
    }
  };
  const current = status || empty;
  const socialRow =
    mode === 'bar' ? (
      <CollectivePostSocialActions
        liked={current.liked}
        saved={current.favorited}
        likeCount={status ? current.likes : null}
        savedCount={status ? current.favorites : null}
        commentsCount={status ? current.comments : null}
        onComments={openComments}
        onLike={() => void toggle('likes')}
        onSave={() => void toggle('favorites')}
        onShare={() => void share()}
        likeDisabled={busy || Boolean(review.demo)}
        saveDisabled={busy || Boolean(review.demo)}
        commentsDisabled={Boolean(review.demo)}
        shareDisabled={Boolean(review.demo)}
      />
    ) : (
      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          disabled={busy || Boolean(review.demo)}
          aria-label={current.liked ? 'Unlike review' : 'Like review'}
          onClick={() => void toggle('likes')}
          className="flex flex-col items-center gap-1 disabled:opacity-40"
        >
          {current.liked ? <FaHeart size={21} /> : <FaRegHeart size={21} />}
          <span className="text-[11px] font-semibold">{status ? current.likes : ''}</span>
        </button>
        <button
          type="button"
          onClick={openComments}
          disabled={Boolean(review.demo)}
          className="flex flex-col items-center gap-1 disabled:opacity-40"
          aria-label="Review comments"
        >
          <FaRegComment size={20} />
          <span className="text-[11px] font-semibold">{status ? current.comments : ''}</span>
        </button>
        <button
          type="button"
          disabled={!status || busy || Boolean(review.demo)}
          onClick={() => void toggle('favorites')}
          className="flex flex-col items-center gap-1 disabled:opacity-40"
          aria-label={current.favorited ? 'Unsave review' : 'Save review'}
        >
          {current.favorited ? <FaStar size={21} /> : <FaRegStar size={21} />}
          <span className="text-[11px] font-semibold">{status ? current.favorites : ''}</span>
        </button>
        <button
          type="button"
          disabled={Boolean(review.demo)}
          onClick={() => void share()}
          className="grid h-10 w-10 place-items-center rounded-full bg-black/50 disabled:opacity-40"
          aria-label="Share review"
        >
          <FaShareAlt size={18} />
        </button>
      </div>
    );

  return (
    <>
      {socialRow}
      {message && (
        <span
          role="status"
          className={`text-[11px] ${mode === 'reel' ? 'text-white' : 'text-[#5F3055]'}`}
        >
          {message}
        </span>
      )}
      {commentsOpen && (
        <CollectiveCommentsSheet postId={null} reviewId={id} onClose={closeComments} />
      )}
    </>
  );
}
