/**
 * Collective feed helpers. Existing Fiza UI uses ID sorting in favorites
 * and likeCount sorting in Collective. Collective ID sorting itself still
 * requires staging API verification. True publication-time and geo ranking
 * need a verified backend contract. Never sort just a downloaded page and
 * claim global freshness, or search hidden/unfetched feed pages.
 */
export type CollectiveFeedSort = 'latest' | 'popular';
export type CollectiveContentScope = 'DESIGNS' | 'AI' | 'BROUGHT_TO_LIFE' | null;

export type CollectiveContentFilter =
  | 'All'
  | 'AI Creations'
  | 'Brought to Life'
  | 'Reviews'
  | 'Shop';

export function collectiveContentScope(filter: CollectiveContentFilter): CollectiveContentScope {
  switch (filter) {
    case 'All':
      return 'DESIGNS';
    case 'AI Creations':
      return 'AI';
    case 'Brought to Life':
      return 'BROUGHT_TO_LIFE';
    default:
      return null;
  }
}

/** Only designs use the parent paged feed. Shop/Reviews have independent loaders. */
export function shouldShowCollectiveDesignSkeleton(
  filter: CollectiveContentFilter,
  loadingDesigns: boolean,
  designCount: number
): boolean {
  return collectiveContentScope(filter) !== null && loadingDesigns && designCount === 0;
}

export function collectiveSortParams(sort: CollectiveFeedSort) {
  return sort === 'popular' ? 'sortBy=likeCount&sortDir=DESC' : 'sortBy=id&sortDir=DESC';
}

export function mergeCollectivePage<T extends { id: number }>(previous: T[], incoming: T[]): T[] {
  const seen = new Set<number>();
  const output: T[] = [];
  for (const item of [...previous, ...incoming]) {
    if (!item || !Number.isSafeInteger(Number(item.id)) || seen.has(Number(item.id))) {
      continue;
    }
    seen.add(Number(item.id));
    output.push(item);
  }

  return output;
}

export function collectiveSearchText(item: {
  dressInfo?: { selectedOutfit?: string; selectedSubOutfit?: string | string[] };
  catalogName?: string | null;
  portfolioUserName?: string | null;
  userInfo?: { fullName?: string | null };
  address?: { city?: string | null; country?: string | null };
  data?: unknown;
}): string {
  let service = '';
  let username = '';
  try {
    const payload = typeof item.data === 'string' ? JSON.parse(item.data) : item.data;
    // Only public-safe, structured business recipe fields are searched.
    service = String(payload?.businessStudio?.serviceName || '').slice(0, 160);
    username = String(payload?.businessStudio?.username || '').slice(0, 80);
  } catch {
    // Invalid metadata is not searchable.
  }
  const selectedSubOutfit = item.dressInfo?.selectedSubOutfit;

  return [
    item.catalogName,
    item.portfolioUserName,
    item.userInfo?.fullName,
    item.dressInfo?.selectedOutfit,
    ...(Array.isArray(selectedSubOutfit) ? selectedSubOutfit : [selectedSubOutfit]),
    item.address?.city,
    item.address?.country,
    service,
    username,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .replace(/[_-]/g, ' ');
}

export function matchLoadedCollective<T extends Parameters<typeof collectiveSearchText>[0]>(
  items: T[],
  search: string
): T[] {
  const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);

  if (!terms.length) {
    return [];
  }

  return items.filter((item) => {
    const text = collectiveSearchText(item);

    return terms.every((term) => text.includes(term));
  });
}

/** docs/fiza-collective-progressive-v1.md: the All feed can render settled sources independently. */
export function collectiveSourceReadiness(
  filter: CollectiveContentFilter,
  sort: CollectiveFeedSort,
  designsSettled: boolean,
  reviewsSettled: boolean
) {
  const all = filter === 'All';
  const designs = all && designsSettled;
  const reviews = all && reviewsSettled && (sort === 'latest' || designsSettled);

  return {
    designs,
    reviews,
    canRender: designs || reviews,
    allSettled: designs && reviews,
  };
}
