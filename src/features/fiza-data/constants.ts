export const FIZA_CACHE_TTL = {
  masterData: 30 * 60 * 1000,
  coinPlans: 5 * 60 * 1000,
  versionChildren: 10 * 60 * 1000,
  businessLists: 60 * 1000,
  businessProfile: 2 * 60 * 1000,
  ipRegion: 12 * 60 * 60 * 1000,
} as const;

export const FIZA_PAGE_SIZE = {
  collective: 10,
  favorites: 10,
  businesses: 10,
} as const;
