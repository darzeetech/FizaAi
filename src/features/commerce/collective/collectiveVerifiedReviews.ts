/**
 * Same delivered-item verified reviews used in My Orders and Storefront.
 * No separate Collective post ID, reward or authorization is generated here.
 */
import { commerceEnvironment } from '../api/commerceEnvironment';

export type VerifiedReviewMedia = {
  id: number;
  type: 'PHOTO' | 'VIDEO';
  url: string;
};

export type VerifiedCollectiveReview = {
  id: number;
  rating: number;
  reviewText: string;
  merchantReply: string;
  createdAt: string;
  businessUsername: string;
  businessName: string;
  /** Public Fiza identity, NOT the merchant's private customer record. */
  reviewerName: string;
  reviewerAvatarUrl?: string;
  /** Optional image from the merchant's PUBLIC profile, never a private customer avatar. */
  businessLogoUrl?: string;
  itemName: string;
  catalogItemType: 'product' | 'service' | null;
  catalogItemId: number | null;
  /** Public merchant catalog display price only; never determines a checkout amount. */
  catalogPriceLabel?: string;
  media: VerifiedReviewMedia[];
  /** Local UI-only sample. NEVER a persisted/customer-verified review. */
  demo?: boolean;
  /** Source merchant catalog image, NOT submitted review media. */
  demoCoverUrl?: string;
  /** Optional public merchant preview video; never customer review media. */
  demoVideoUrl?: string;
};

export type VerifiedReviewPage = {
  content: VerifiedCollectiveReview[];
  last: boolean;
  number: number;
  totalElements: number;
};

function approvedBase(): string {
  const base = String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');

  if (!commerceEnvironment(base)) {
    throw new Error('Collective reviews require an approved Darzee API environment.');
  }

  return base;
}

export function parseCollectiveReviewPage(raw: any, base: string): VerifiedReviewPage {
  const rows = Array.isArray(raw?.content) ? raw.content : [];
  const content = rows.flatMap((row: any): VerifiedCollectiveReview[] => {
    const id = Number(row?.id);
    const username = String(row?.business_username || '');

    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      !/^[a-zA-Z0-9_-]{1,60}$/.test(username) ||
      !Number.isInteger(row?.rating) ||
      row.rating < 1 ||
      row.rating > 5 ||
      !Array.isArray(row?.media)
    ) {
      return [];
    }

    const media = row.media.flatMap((m: any): VerifiedReviewMedia[] => {
      const mediaId = Number(m?.id);
      const type = String(m?.type || '').toUpperCase();
      const url = String(m?.url || '');
      // Only serve media through the existing consent-checked public endpoint.
      const expected = `/customer/commerce/reviews/media/${mediaId}`;

      if (
        !Number.isSafeInteger(mediaId) ||
        mediaId < 1 ||
        !['PHOTO', 'VIDEO'].includes(type) ||
        url !== expected
      ) {
        return [];
      }

      return [{ id: mediaId, type: type as 'PHOTO' | 'VIDEO', url: base + expected }];
    });

    if (!media.length) {
      return [];
    }

    return [
      {
        id,
        rating: row.rating,
        reviewText: String(row.review_text || '').slice(0, 3000),
        merchantReply: String(row.merchant_reply || '').slice(0, 3000),
        createdAt: String(row.created_at || ''),
        businessUsername: username,
        businessName: String(row.business_name || username).slice(0, 130),
        reviewerName: String(row.reviewer_name || 'Verified customer').slice(0, 100),
        reviewerAvatarUrl: /^https:\/\//i.test(String(row.reviewer_avatar_url || ''))
          ? String(row.reviewer_avatar_url)
          : undefined,
        businessLogoUrl: /^https:\/\//i.test(String(row.business_logo_url || ''))
          ? String(row.business_logo_url)
          : undefined,
        itemName: String(row.item_name || 'Purchased item').slice(0, 130),
        catalogItemType:
          row.catalog_item_type === 'service' || row.catalog_item_type === 'product'
            ? row.catalog_item_type
            : null,
        catalogItemId:
          Number.isSafeInteger(Number(row.catalog_item_id)) && Number(row.catalog_item_id) > 0
            ? Number(row.catalog_item_id)
            : null,
        media,
      },
    ];
  });

  return {
    content,
    last: raw?.last === true,
    number: Number.isSafeInteger(raw?.number) ? raw.number : 0,
    totalElements: Number.isFinite(raw?.totalElements) ? raw.totalElements : content.length,
  };
}

/** Backend owns global order BEFORE page slicing. */
export function verifiedReviewSortParam(sort: 'latest' | 'popular'): string {
  return sort === 'popular' ? 'popular' : 'latest';
}

export async function getVerifiedCollectiveReviews(
  videosOnly = false,
  page = 0,
  sort: 'latest' | 'popular' = 'latest'
): Promise<VerifiedReviewPage> {
  const base = approvedBase();
  const safePage = Number.isSafeInteger(page) && page >= 0 ? page : 0;
  const res = await fetch(
    `${base}/customer/commerce/reviews/collective/public?videosOnly=${
      videosOnly ? 'true' : 'false'
    }&page=${safePage}&size=8&sortBy=${verifiedReviewSortParam(sort)}`,
    { cache: 'no-store', headers: { Accept: 'application/json' } }
  );

  if (!res.ok) {
    throw new Error(
      res.status === 404
        ? 'Verified review discovery is waiting for the backend update.'
        : 'Cannot load verified reviews right now.'
    );
  }

  return parseCollectiveReviewPage(await res.json(), base);
}

/** Fetch exactly one approved customer review for a share link or Favorites. */
export async function getPublicVerifiedReview(id: number): Promise<VerifiedCollectiveReview> {
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error('Invalid review link.');
  }
  const base = approvedBase();
  const response = await fetch(`${base}/public/collective/reviews/${id}/post`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error('This review is not available.');
  }
  const parsed = parseCollectiveReviewPage({ content: [await response.json()] }, base);

  if (!parsed.content.length) {
    throw new Error('This review is not available.');
  }

  return parsed.content[0];
}
