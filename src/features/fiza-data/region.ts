import { FIZA_CACHE_TTL } from './constants';
import { requestWithCache } from './requestCache';

const STORAGE_KEY = 'ipapidata';
const CACHE_TIME_KEY = '_fizaCachedAt';

export type FizaIpRegion = {
  currency?: string;
  timezone?: string;
  country_name?: string;
  city?: string;
  [key: string]: unknown;
};

function readStoredRegion(): FizaIpRegion | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as FizaIpRegion;
    const cachedAt = Number(parsed?.[CACHE_TIME_KEY]);

    // Older cached payloads do not have our timestamp. Keep using them instead
    // of creating a new IP request merely to add metadata.
    if (!cachedAt || Date.now() - cachedAt < FIZA_CACHE_TTL.ipRegion) {
      return parsed;
    }
  } catch {
    // Invalid local data should not block the caller's USD/default fallback.
  }

  return null;
}

/**
 * IP lookup is intentionally lazy. Explore/Collective do not need it.
 * It is currently used only when region-specific coin pricing needs currency.
 */
export async function getIpRegion(): Promise<FizaIpRegion | null> {
  const stored = readStoredRegion();

  if (stored) {
    return stored;
  }

  return requestWithCache(
    'public:ip-region',
    async () => {
      try {
        const response = await fetch('https://ipapi.co/json/');

        if (!response.ok) {
          return null;
        }

        const payload = (await response.json()) as FizaIpRegion;
        const value = {
          ...payload,
          [CACHE_TIME_KEY]: Date.now(),
        };

        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
        } catch {
          // Storage is an optimization only.
        }

        return value;
      } catch {
        return null;
      }
    },
    { ttlMs: FIZA_CACHE_TTL.ipRegion }
  );
}

export function getBrowserTimeZone(fallback = 'Asia/Kolkata') {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || fallback;
  } catch {
    return fallback;
  }
}
