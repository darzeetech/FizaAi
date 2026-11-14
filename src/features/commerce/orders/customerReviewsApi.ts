import { getValueFromLocalStorage } from '../../../utils/common';

/** docs/fiza-verified-order-review-contract-v1.md
 * Customer-only review writes; never authorize with a tracking link or merchant token.
 * Backend: darzeetech/shankh PR #438.
 */
export const REAL_REVIEWS_ENABLED = process.env.REACT_APP_FIZA_REAL_REVIEWS === 'true';

export type CustomerReview = {
  id: number;
  orderId: number;
  orderItemId: number | null;
  // Buyer-only metadata; public review lists never return purchased order IDs.
  catalogItemType?: 'product' | 'service' | null;
  catalogItemId?: number | null;
  rating: number;
  reviewText: string | null;
  moderationStatus: string;
  merchantReply?: string | null;
  createdAt?: string | null;
};

export async function saveCustomerReview(
  username: string,
  orderId: number,
  itemId: number | null,
  rating: number,
  reviewText: string
): Promise<CustomerReview> {
  if (!REAL_REVIEWS_ENABLED) {
    throw new Error('Verified reviews are not enabled on this build.');
  }

  if (
    !/^[a-zA-Z0-9_-]{1,60}$/.test(username) ||
    !Number.isSafeInteger(orderId) ||
    orderId < 1 ||
    (itemId !== null && (!Number.isSafeInteger(itemId) || itemId < 1)) ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5 ||
    reviewText.length > 3000
  ) {
    throw new Error('Invalid review details.');
  }

  const base = String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');

  if (!/^https:\/\//.test(base) || new URL(base).hostname !== 'backend.stage.darzeeapp.com') {
    throw new Error('Review submissions are restricted to approved staging.');
  }

  const token = getValueFromLocalStorage('userToken') || getValueFromLocalStorage('token');

  if (typeof token !== 'string' || !token.trim()) {
    throw new Error('Sign in with your verified Fiza AI customer account.');
  }

  const target =
    itemId === null ? `orders/${orderId}/review` : `orders/${orderId}/items/${itemId}/review`;
  const response = await fetch(
    `${base}/customer/commerce/${encodeURIComponent(username)}/${target}`,
    {
      method: 'POST',
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ rating, reviewText }),
    }
  );

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('Only the verified purchaser can submit this review.');
    }

    if (response.status === 404) {
      throw new Error('This order or purchased item could not be verified.');
    }

    if (response.status === 409) {
      throw new Error('Draft orders and undelivered items cannot be reviewed.');
    }
    throw new Error(`Review could not be saved (HTTP ${response.status}).`);
  }

  return response.json() as Promise<CustomerReview>;
}

/** Delivered-item review media and Coins only; backend upload flags remain OFF until approved. */
export const REVIEW_MEDIA_ENABLED = process.env.REACT_APP_FIZA_ITEM_REVIEW_MEDIA === 'true';
export const REVIEW_VIDEO_ENABLED = process.env.REACT_APP_FIZA_ITEM_REVIEW_VIDEO === 'true';

export type ReviewMedia = {
  id: number;
  type: 'PHOTO' | 'VIDEO';
  url: string;
};
export type ReviewMediaSummary = {
  media: ReviewMedia[];
  totalRewardCoins: number;
};
export type ReviewMediaUpload = {
  media: ReviewMedia;
  status: string;
  totalRewardCoins: number;
  creditedNow: number;
};

function reviewMediaAuth(username: string, requireMedia = true): { base: string; token: string } {
  if (!REAL_REVIEWS_ENABLED || (requireMedia && !REVIEW_MEDIA_ENABLED)) {
    throw new Error('Item review media is not enabled.');
  }

  if (!/^[a-zA-Z0-9_-]{1,60}$/.test(username)) {
    throw new Error('Invalid business username.');
  }

  const base = String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');

  if (!/^https:\/\//.test(base) || new URL(base).hostname !== 'backend.stage.darzeeapp.com') {
    throw new Error('Review media is restricted to approved staging.');
  }

  const token = getValueFromLocalStorage('userToken') || getValueFromLocalStorage('token');

  if (typeof token !== 'string' || !token.trim()) {
    throw new Error('Sign in with your verified customer account.');
  }

  return { base, token };
}

export async function getMyOrderReview(
  username: string,
  orderId: number
): Promise<CustomerReview | null> {
  if (!REAL_REVIEWS_ENABLED) {
    return null;
  }

  const { base, token } = reviewMediaAuth(username, false);
  const res = await fetch(
    `${base}/customer/commerce/${encodeURIComponent(username)}/orders/${orderId}/review/mine`,
    {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    }
  );

  if (res.status === 404) {
    return null;
  }

  if (!res.ok) {
    throw new Error(`Could not load existing review (HTTP ${res.status}).`);
  }

  return res.json() as Promise<CustomerReview>;
}

export async function getMyItemReview(
  username: string,
  orderId: number,
  itemId: number
): Promise<CustomerReview | null> {
  if (!REAL_REVIEWS_ENABLED) {
    return null;
  }

  if (!Number.isSafeInteger(orderId) || !Number.isSafeInteger(itemId) || itemId <= 0) {
    throw new Error('Invalid purchased item.');
  }

  const { base, token } = reviewMediaAuth(username, false);
  const res = await fetch(
    `${base}/customer/commerce/${encodeURIComponent(
      username
    )}/orders/${orderId}/items/${itemId}/review/mine`,
    {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    }
  );

  if (res.status === 404) {
    return null;
  }

  if (!res.ok) {
    throw new Error(`Could not load item review (HTTP ${res.status}).`);
  }

  return res.json() as Promise<CustomerReview>;
}

export async function getItemReviewMedia(
  username: string,
  reviewId: number
): Promise<ReviewMediaSummary> {
  const { base, token } = reviewMediaAuth(username);
  const res = await fetch(
    `${base}/customer/commerce/${encodeURIComponent(username)}/reviews/${reviewId}/media`,
    {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    }
  );

  if (!res.ok) {
    throw new Error(`Could not load review photos (HTTP ${res.status}).`);
  }

  const summary = (await res.json()) as ReviewMediaSummary;

  return {
    ...summary,
    media: summary.media.map((attachment) => ({
      ...attachment,
      url: new URL(attachment.url, `${base}/`).toString(),
    })),
  };
}

/** docs/fiza-collective-staging-integration.md: preserve verified review-media contract. */
export async function uploadItemReviewMedia(
  username: string,
  reviewId: number,
  file: File,
  type: 'PHOTO' | 'VIDEO'
): Promise<ReviewMediaUpload> {
  const { base, token } = reviewMediaAuth(username);

  if (!Number.isSafeInteger(reviewId) || reviewId <= 0) {
    throw new Error('Upload requires your verified purchased-item review.');
  }

  const photo = type === 'PHOTO';

  if (
    photo &&
    (!['image/jpeg', 'image/png'].includes(file.type) ||
      file.size === 0 ||
      file.size > 10 * 1024 * 1024)
  ) {
    throw new Error('Photos must be JPEG/PNG and under 10 MB.');
  }

  if (
    !photo &&
    (!REVIEW_VIDEO_ENABLED ||
      file.type !== 'video/mp4' ||
      file.size === 0 ||
      file.size > 25 * 1024 * 1024)
  ) {
    throw new Error('MP4 video upload is not enabled or is over 25 MB.');
  }

  const data = new FormData();
  data.append(photo ? 'photo' : 'video', file);


  const res = await fetch(
    `${base}/customer/commerce/${encodeURIComponent(username)}/reviews/${reviewId}/${
      photo ? 'photos' : 'videos'
    }`,
    {
      method: 'POST',
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      body: data,
    }
  );

  if (res.status === 503) {
    throw new Error('Review media processing is currently disabled on the server.');
  }

  if (!res.ok) {
    throw new Error(`Review media upload failed (HTTP ${res.status}).`);
  }

  return res.json() as Promise<ReviewMediaUpload>;
}

export async function removeItemReviewMedia(
  username: string,
  reviewId: number,
  mediaId: number
): Promise<void> {
  const { base, token } = reviewMediaAuth(username);
  const res = await fetch(
    `${base}/customer/commerce/${encodeURIComponent(
      username
    )}/reviews/${reviewId}/media/${mediaId}`,
    {
      method: 'DELETE',
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  if (!res.ok) {
    throw new Error(`Could not remove review media (HTTP ${res.status}).`);
  }
}
