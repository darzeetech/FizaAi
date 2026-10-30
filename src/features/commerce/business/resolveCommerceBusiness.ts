import { normalizedBusinessCurrency } from '../pricing/businessCurrency';

export type CommerceBusinessResolution = {
  portfolioId: number | null;
  username: string;
  boutiqueId: number | null;
  currency: string | null;
  commerceEnabled: boolean;
  customerSafe: boolean;
  source: 'embedded-commerce' | 'legacy-boutique-field' | 'unresolved';
};

function toPositiveNumber(value: unknown): number | null {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

/**
 * Resolve the commerce identity exposed to the Fiza client.
 *
 * Current public portfolio responses reliably expose portfolio id + username,
 * but do not currently expose boutique_id. Production should prefer a safe
 * customer-facing commerce object returned by the backend, for example:
 * {
 *   commerce: {
 *     boutique_id: 121,
 *     enabled: true,
 *     customer_safe: true
 *   }
 * }.
 *
 * Native Fiza commerce is intentionally fail-closed: all three fields must be
 * explicitly present and valid before the browser may treat a business as
 * customer-safe commerce.
 *
 * Do not add portfolio -> boutique hardcoded mappings here.
 */
export function resolveCommerceBusiness(
  detail: any,
  selectedUsername = ''
): CommerceBusinessResolution {
  const portfolioId = toPositiveNumber(
    detail?.port_folio_id ?? detail?.portfolio_id ?? detail?.portfolioId
  );

  const username = String(
    detail?.base_info?.user_name ??
      detail?.baseInfo?.userName ??
      detail?.username ??
      selectedUsername ??
      ''
  ).trim();

  const embeddedBoutiqueId = toPositiveNumber(
    detail?.commerce?.boutique_id ?? detail?.commerce?.boutiqueId
  );

  if (embeddedBoutiqueId) {
    return {
      portfolioId,
      username,
      boutiqueId: embeddedBoutiqueId,
      currency: normalizedBusinessCurrency(detail?.commerce?.currency),
      commerceEnabled: detail?.commerce?.enabled === true,
      customerSafe:
        detail?.commerce?.customer_safe === true ||
        detail?.commerce?.customerSafe === true,
      source: 'embedded-commerce',
    };
  }

  const legacyBoutiqueId = toPositiveNumber(
    detail?.boutique_id ?? detail?.boutiqueId ?? detail?.base_info?.boutique_id
  );

  if (legacyBoutiqueId) {
    return {
      portfolioId,
      username,
      boutiqueId: legacyBoutiqueId,
      currency: null,
      commerceEnabled: true,
      customerSafe: false,
      source: 'legacy-boutique-field',
    };
  }

  return {
    portfolioId,
    username,
    boutiqueId: null,
    currency: null,
    commerceEnabled: false,
    customerSafe: false,
    source: 'unresolved',
  };
}
