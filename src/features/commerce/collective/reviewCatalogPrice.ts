import { useEffect, useState } from 'react';
import { getPublicCommerce } from '../api/publicCommerceRead';
import { commerceApiPaths } from '../api/paths';
import { catalogPriceLabel } from '../pricing/catalogPrice';
import { hasShoppableCatalogItem } from './collectiveReelPresentation';
import type { VerifiedCollectiveReview } from './collectiveVerifiedReviews';

/**
 * A price is the merchant's CURRENT public catalog display price, not the amount
 * paid on the reviewed order. This module does not calculate checkout totals.
 * Only previously saved catalog IDs can be queried; no matching by item name.
 */
const PRICE_TTL = 3 * 60 * 1000;
const PROFILE_TTL = 5 * 60 * 1000;
const MAX_CACHE = 150;

type Cache<T> = { until: number; pending: Promise<T> };
const prices = new Map<string, Cache<string | null>>();
const currencies = new Map<string, Cache<string | null>>();

function once<T>(
  cache: Map<string, Cache<T>>,
  key: string,
  ttl: number,
  load: () => Promise<T>
): Promise<T> {
  const entry = cache.get(key);

  if (entry && entry.until > Date.now()) {
    return entry.pending;
  }
  const pending = load().catch((error) => {
    cache.delete(key);
    throw error;
  });

  if (cache.size >= MAX_CACHE) {
    cache.delete(cache.keys().next().value as string);
  }
  cache.set(key, { until: Date.now() + ttl, pending });

  return pending;
}

async function merchantCurrency(username: string): Promise<string | null> {
  return once(currencies, username, PROFILE_TTL, async () => {
    const base = String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');

    if (!base) {
      return null;
    }
    const response = await fetch(
      `${base}/portfolio/fetch-by-username?username=${encodeURIComponent(username)}`,
      { headers: { Accept: 'application/json' }, credentials: 'omit' }
    );

    if (!response.ok) {
      return null;
    }
    const payload = await response.json();
    const profile = payload?.data || payload;
    // This is display currency published in the business/customer-safe profile.
    const currency =
      profile?.commerce?.currency || profile?.base_info?.currency || profile?.currency;

    return typeof currency === 'string' && /^[A-Z]{3}$/.test(currency) ? currency : null;
  });
}

export function reviewedItemKey(review: VerifiedCollectiveReview): string | null {
  if (!hasShoppableCatalogItem(review)) {
    return null;
  }

  return `${review.businessUsername}:${review.catalogItemType}:${review.catalogItemId}`;
}

export function readReviewedCatalogPrice(review: VerifiedCollectiveReview): Promise<string | null> {
  const key = reviewedItemKey(review);

  if (!key) {
    return Promise.resolve(null);
  }

  // Local preview pricing already originated in a public catalog record.
  if (review.demo && review.catalogPriceLabel && !/unavailable/i.test(review.catalogPriceLabel)) {
    return Promise.resolve(review.catalogPriceLabel);
  }

  return once(prices, key, PRICE_TTL, async () => {
    const id = review.catalogItemId!;
    const username = review.businessUsername;
    const path =
      review.catalogItemType === 'product'
        ? commerceApiPaths.customerProductDetails(username, id, 'COLLECTIVE')
        : commerceApiPaths.customerServiceDetails(username, id, 'COLLECTIVE');
    const [result, profileCurrency] = await Promise.all([
      getPublicCommerce(path),
      merchantCurrency(username).catch(() => null),
    ]);
    const payload: any = result.data;
    const item = review.catalogItemType === 'product' ? payload?.item || payload : payload;
    const currency = item?.currency || payload?.currency || profileCurrency;
    const label = catalogPriceLabel(item, currency);

    return label === 'Price unavailable' || label === 'Currency unavailable' ? null : label;
  }).catch(() => null);
}

export function useReviewedCatalogPrice(
  review: VerifiedCollectiveReview | null,
  enabled: boolean
): string | null {
  const key = review ? reviewedItemKey(review) : null;
  const [result, setResult] = useState<{ key: string; price: string | null } | null>(null);
  useEffect(() => {
    let active = true;

    if (!enabled || !review || !key) {
      return;
    }
    void readReviewedCatalogPrice(review).then((price) => {
      if (active) {
        setResult({ key, price });
      }
    });

    return () => {
      active = false;
    };
  }, [enabled, key, review?.demo, review?.catalogPriceLabel]);

  return enabled && key && result?.key === key ? result.price : null;
}
