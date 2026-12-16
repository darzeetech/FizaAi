/**
 * LOCAL UI DEMO ONLY. No fake verified review or uploaded customer media.
 * Every sample's commerce ID is discovered from backend12345's live, PUBLIC
 * Darzee catalog, never hardcoded or stored. Does not write to any endpoint.
 */
import { getPublicCommerce } from '../api/publicCommerceRead';
import { commerceEnvironment } from '../api/commerceEnvironment';
import { commerceApiPaths } from '../api/paths';
import { normalizeCommerceCatalogResponse } from '../catalog/normalizeCatalogResponse';
import { catalogPriceLabel } from '../pricing/catalogPrice';
import type { VerifiedCollectiveReview } from './collectiveVerifiedReviews';

export const LOCAL_SPOTLIGHT_DEMO_USERNAME = 'backend12345';

export type LocalSpotlightDemoReview = VerifiedCollectiveReview & {
  demo: true;
  demoCoverUrl: string;
  /** Optional PUBLIC merchant catalog video, never represented as review media. */
  demoVideoUrl?: string;
};

export function canPreviewSpotlightSamples(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1';
}

function itemCover(item: Record<string, any>) {
  const photos = [
    item.image_url,
    item.imageUrl,
    item.cover_image_url,
    item.coverImageUrl,
    item.icon_url,
    item.iconUrl,
    item.image_urls?.[0],
    item.images?.[0],
  ];
  const first = photos.find((url) => typeof url === 'string' && /^https:\/\//i.test(url));

  return String(first || '');
}

function itemCatalogVideo(item: Record<string, any>): string {
  const candidates = [
    item.video_url,
    item.videoUrl,
    item.preview_video_url,
    item.video_urls?.[0],
    item.videos?.[0],
  ];
  const source = candidates.find(
    (value) =>
      typeof value === 'string' && /^https:\/\//i.test(value) && /\.mp4(?:\?|$)/i.test(value)
  );

  return String(source || '');
}

function itemName(item: Record<string, any>) {
  return String(
    item.display_name || item.displayName || item.outfit_name || item.outfitName || item.name || ''
  )
    .trim()
    .slice(0, 130);
}

/** Return unique, current, public merchant products/services, not sample IDs. */
export function makeLocalSpotlightDemo(
  items: Array<Record<string, any>>,
  username = LOCAL_SPOTLIGHT_DEMO_USERNAME
): LocalSpotlightDemoReview[] {
  if (username !== LOCAL_SPOTLIGHT_DEMO_USERNAME) {
    return [];
  }
  const valid = items
    .filter(
      (item) =>
        (item.type === 'service' || item.type === 'product') &&
        Number.isSafeInteger(Number(item.id)) &&
        Number(item.id) > 0 &&
        itemName(item)
    )
    .sort((a, b) => Number(Boolean(itemCover(b))) - Number(Boolean(itemCover(a))));
  // Show a mix if the merchant has both kinds; never synthesize listings.
  const services = valid.filter((item) => item.type === 'service');
  const products = valid.filter((item) => item.type === 'product');
  const alternating: typeof valid = [];
  const seen = new Set<string>();
  for (let i = 0; i < Math.max(services.length, products.length); i++) {
    for (const item of [services[i], products[i]]) {
      if (!item) {
        continue;
      }
      const key = item.type + ':' + item.id;

      if (!seen.has(key)) {
        seen.add(key);
        alternating.push(item);
      }
    }

    if (alternating.length >= 4) {
      break;
    }
  }

  return alternating.slice(0, 4).map((item, index) => {
    const name = itemName(item);

    return {
      // Negative client-only display key to prevent collisions with review IDs.
      id: -(9000 + index),
      rating: [5, 4, 5, 4][index],
      reviewText: `Sample review layout for ${name}. This is a demonstration, not a real customer's experience.`,
      merchantReply: '',
      createdAt: '',
      businessUsername: username,
      businessName: username,
      reviewerName: 'Local catalog preview',
      itemName: name,
      catalogItemType: item.type as 'service' | 'product',
      catalogItemId: Number(item.id),
      catalogPriceLabel: catalogPriceLabel(item, item.currency),
      media: [],
      demo: true as const,
      demoCoverUrl: itemCover(item),
      demoVideoUrl: itemCatalogVideo(item),
    };
  });
}

export async function loadLocalSpotlightDemo(): Promise<LocalSpotlightDemoReview[]> {
  if (typeof window === 'undefined' || !canPreviewSpotlightSamples(window.location.hostname)) {
    return [];
  }
  // Local samples use the API selected by the current build environment.
  const base = String(process.env.REACT_APP_BASE_API_URL || '');

  if (!commerceEnvironment(base)) {
    throw new Error('Local samples require an approved Darzee API environment.');
  }
  const entries: Array<Record<string, any>> = [];
  for (let page = 1; page <= 3; page++) {
    const response = await getPublicCommerce(
      commerceApiPaths.customerCatalog(LOCAL_SPOTLIGHT_DEMO_USERNAME, page, 24, 'COLLECTIVE')
    );
    entries.push(...normalizeCommerceCatalogResponse(response.data));
    const current = makeLocalSpotlightDemo(entries);

    if (current.length >= 4) {
      return current;
    }
    const source: any = response.data?.data || response.data || {};
    const products: any = source.products || {};
    const services: any = source.services || {};
    const totalPages = Math.max(Number(products.totalPages || 1), Number(services.totalPages || 1));

    if (page >= totalPages) {
      break;
    }
  }

  return makeLocalSpotlightDemo(entries);
}
