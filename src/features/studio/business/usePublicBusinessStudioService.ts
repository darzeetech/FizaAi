import { useEffect, useState } from 'react';
import { commerceApiPaths } from '../../commerce/api/paths';
import { getPublicCommerce } from '../../commerce/api/publicCommerceRead';
import { catalogPriceLabel } from '../../commerce/pricing/catalogPrice';
import { merchantMoney, normalizedBusinessCurrency } from '../../commerce/pricing/businessCurrency';

export type PublicLinkedService = {
  /** A successful username-scoped public service read, not saved AI metadata. */
  serviceId: number;
  priceLabel: string | null;
  /** Public catalog range; not a quote for the saved design configuration. */
  priceRangeLabel?: string;
};

const validUsername = (value: string) => /^[a-zA-Z0-9_-]{1,60}$/.test(value);

/**
 * A public merchant profile can provide currency independently from catalog
 * service details. Only consume explicitly returned currency, never a locale,
 * the visitor's currency, a saved AI recipe or a hard-coded INR default.
 * Identity is guarded if the profile supplies its own username.
 */
export function publicMerchantProfileCurrency(
  response: unknown,
  requestedUsername: string
): string | null {
  if (!validUsername(requestedUsername) || !response || typeof response !== 'object') {
    return null;
  }
  const envelope: any = response;

  if (envelope?.status === false) {
    return null;
  }
  const profile: any =
    envelope?.data && typeof envelope.data === 'object' ? envelope.data : envelope;

  if (!profile || Array.isArray(profile)) {
    return null;
  }

  const explicitUsername =
    profile?.base_info?.user_name ??
    profile?.baseInfo?.userName ??
    profile?.username ??
    profile?.user_name;

  if (
    explicitUsername != null &&
    String(explicitUsername).trim().toLowerCase() !== requestedUsername.toLowerCase()
  ) {
    return null;
  }

  return normalizedBusinessCurrency(
    profile?.commerce?.currency ??
      profile?.base_info?.currency ??
      profile?.baseInfo?.currency ??
      profile?.currency
  );
}

/**
 * A business-design pointer is only an identity claim. This mapper runs on
 * the username-scoped public service response, never the saved AI recipe.
 * Merchant-profile currency is accepted only as a public-profile fallback.
 */
export function resolvePublicLinkedService(
  payload: unknown,
  requestedServiceId: number,
  publicMerchantCurrency: unknown = null
): PublicLinkedService | null {
  if (
    !Number.isSafeInteger(requestedServiceId) ||
    requestedServiceId <= 0 ||
    !payload ||
    typeof payload !== 'object'
  ) {
    return null;
  }
  const envelope: any = payload;
  const root: any = envelope?.data && typeof envelope.data === 'object' ? envelope.data : envelope;
  const service: any = root?.service || root?.item || root;

  if (!service || typeof service !== 'object' || Array.isArray(service)) {
    return null;
  }

  const reportedId =
    service?.id ??
    service?.service_id ??
    service?.custom_outfit_id ??
    service?.customOutfitId ??
    service?.outfit_id;

  if (
    reportedId != null &&
    (!Number.isSafeInteger(Number(reportedId)) || Number(reportedId) !== requestedServiceId)
  ) {
    return null;
  }

  // The public endpoint performs publication/ownership checks server-side.
  // Also reject explicit disabled/deleted states if included in its response.
  if (
    service?.is_active === false ||
    service?.isActive === false ||
    service?.active === false ||
    service?.is_public === false ||
    service?.isPublic === false ||
    service?.deleted === true ||
    service?.is_deleted === true
  ) {
    return null;
  }

  if (
    reportedId == null &&
    !service?.outfit_name &&
    !service?.outfitName &&
    !service?.display_name &&
    !service?.name &&
    !Array.isArray(service?.outfit_pieces) &&
    !Array.isArray(service?.outfitPieces)
  ) {
    return null;
  }

  const currency =
    normalizedBusinessCurrency(service?.currency ?? root?.currency) ||
    normalizedBusinessCurrency(publicMerchantCurrency);
  const label = catalogPriceLabel(service, currency);
  const priceLabel =
    label === 'Price unavailable' || label === 'Currency unavailable' ? null : label;

  const min = Number(service?.min_value ?? service?.minValue);
  const max = Number(service?.max_value ?? service?.maxValue);
  const hasRange = Boolean(
    priceLabel && currency && Number.isFinite(min) && Number.isFinite(max) && min > 0 && max > min
  );

  return {
    serviceId: requestedServiceId,
    priceLabel,
    ...(hasRange
      ? {
          priceRangeLabel: `${merchantMoney(min, currency)} – ${merchantMoney(max, currency)}`,
        }
      : {}),
  };
}

// Nearby posts may reference the same catalog service. Cache its customer-safe
// reads briefly, and use one public-profile currency fetch per merchant.
const serviceCache = new Map<
  string,
  {
    expires: number;
    value: Promise<PublicLinkedService | null>;
  }
>();
const currencyCache = new Map<
  string,
  {
    expires: number;
    value: Promise<string | null>;
  }
>();

function merchantCurrency(username: string): Promise<string | null> {
  const existing = currencyCache.get(username);

  if (existing && existing.expires > Date.now()) {
    return existing.value;
  }
  // Public profile read stays anonymous: do not attach a merchant token or
  // x-boutique-id and do not trigger the legacy authenticated API's refresh
  // redirect when a public customer-facing page is open.
  const value: Promise<string | null> = (async () => {
    const base = String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');

    if (!base) {
      return null;
    }
    const url = `${base}/portfolio/fetch-by-username?username=${encodeURIComponent(username)}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });

    if (!response.ok) {
      return null;
    }

    return publicMerchantProfileCurrency(await response.json(), username);
  })().catch(() => null);
  currencyCache.set(username, { expires: Date.now() + 60_000, value });

  if (currencyCache.size > 80) {
    const oldest = currencyCache.keys().next().value;

    if (oldest) {
      currencyCache.delete(oldest);
    }
  }

  return value;
}

function loadService(username: string, serviceId: number) {
  const key = `${username}:${serviceId}`;
  const existing = serviceCache.get(key);

  if (existing && existing.expires > Date.now()) {
    return existing.value;
  }

  const value = getPublicCommerce(
    commerceApiPaths.customerServiceDetails(username, serviceId, 'COLLECTIVE')
  )
    .then(async (response) => {
      const service = resolvePublicLinkedService(response.data, serviceId);

      if (!service || service.priceLabel) {
        return service;
      }
      // Service #190 exposes min_value/max_value but no currency. Try its
      // own public merchant profile once before rendering an unpriced card.
      const currency = await merchantCurrency(username);

      return resolvePublicLinkedService(response.data, serviceId, currency);
    })
    .catch(() => null); // Unavailable/hidden/undeployed service: fail closed.

  serviceCache.set(key, { expires: Date.now() + 60_000, value });

  if (serviceCache.size > 80) {
    const oldest = serviceCache.keys().next().value;

    if (oldest) {
      serviceCache.delete(oldest);
    }
  }

  return value;
}

export function usePublicBusinessStudioService(
  username: string | undefined,
  serviceId: number | undefined,
  enabled: boolean
): PublicLinkedService | null {
  const [service, setService] = useState<PublicLinkedService | null>(null);
  useEffect(() => {
    let active = true;
    setService(null);

    if (
      !enabled ||
      !username ||
      !validUsername(username) ||
      !Number.isSafeInteger(serviceId) ||
      !serviceId ||
      serviceId <= 0
    ) {
      return () => {
        active = false;
      };
    }
    void loadService(username, serviceId).then((result) => {
      if (active) {
        setService(result);
      }
    });

    return () => {
      active = false;
    };
  }, [username, serviceId, enabled]);

  return service;
}
