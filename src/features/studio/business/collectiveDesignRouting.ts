import { parseBusinessStudioCreation, type BusinessStudioCreation } from './businessStudioCreation';

export type FreeDesignReference = {
  feedId: number;
  imageUrl: string;
  title: string;
};

/**
 * Distinguish freely generated Fiza images from merchant-locked Business
 * Studio designs. A missing public business recipe is NEVER proof the
 * image was created freely: older staging feeds omitted the recipe.
 */
export type CollectiveDesignRoute =
  | { kind: 'business'; creation: BusinessStudioCreation }
  | { kind: 'business-unavailable' }
  | { kind: 'free'; reference: FreeDesignReference }
  | { kind: 'unknown' };

export function collectiveDesignRoute(item: {
  id: number;
  images?: string[];
  data?: unknown;
  designSource?: string | null;
  dressInfo?: { selectedOutfit?: string | null };
  platForm?: string | null;
}): CollectiveDesignRoute {
  if (item.platForm === 'DARZEE') {
    return { kind: 'unknown' };
  }
  const creation = parseBusinessStudioCreation(item);

  if (creation) {
    return { kind: 'business', creation };
  }
  let raw: any = item.data;
  try {
    if (typeof raw === 'string') {
      raw = JSON.parse(raw);
    }
  } catch {
    raw = null;
  }

  // Also fail closed for a malformed or unsupported Business Studio schema.
  if (
    item.designSource === 'BUSINESS' ||
    (raw && typeof raw === 'object' && Object.prototype.hasOwnProperty.call(raw, 'businessStudio'))
  ) {
    return { kind: 'business-unavailable' };
  }

  // Server-side verified provenance is necessary; never guess from
  // a clothing title or a missing metadata field.
  if (item.designSource !== 'FREE') {
    return { kind: 'unknown' };
  }
  const imageUrl = String(item.images?.[0] || '');
  const title =
    String(item.dressInfo?.selectedOutfit || 'AI design')
      .replace(/_/g, ' ')
      .trim()
      .slice(0, 160) || 'AI design';

  if (!Number.isSafeInteger(item.id) || item.id <= 0 || !/^https:\/\//i.test(imageUrl)) {
    return { kind: 'unknown' };
  }

  return { kind: 'free', reference: { feedId: item.id, imageUrl, title } };
}
