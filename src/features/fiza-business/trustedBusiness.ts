const TRUSTED_STATUS_KEYS = [
  // Preferred explicit backend signals. Frontend already understands these,
  // so backend can add the field without another UI release.
  'trustedBusiness',
  'trusted_business',
  'businessVerified',
  'business_verified',
  // Legacy fallback used by current public Fiza payloads.
  'activeSuscription',
  'activeSubscription',
  'active_subscription',
  'subscriptionActive',
  'subscription_active',
  'isSubscribed',
  'is_subscribed',
] as const;

const NESTED_IDENTITY_KEYS = [
  'userInfo',
  'user_info',
  'base_info',
  'baseInfo',
  'business',
  'profile',
  'subscription',
] as const;

function isTruthyBusinessStatus(value: unknown) {
  if (value === true || value === 1) {
    return true;
  }

  if (typeof value !== 'string') {
    return false;
  }

  const normalized = value.trim().toLowerCase();

  return (
    normalized === 'true' || normalized === 'active' || normalized === 'yes' || normalized === '1'
  );
}

/**
 * Prefer trustedBusiness/businessVerified when backend exposes it.
 * Current public Fiza data still exposes activeSuscription for some Darzee businesses.
 * We intentionally translate that backend field into a product concept here:
 * "trusted Darzee business".
 *
 * This is NOT KYC/legal verification. When backend later exposes a dedicated
 * business verification field, only this helper should need to change.
 */
export function isTrustedBusiness(...sources: unknown[]) {
  const queue = sources.filter(Boolean).map((value) => ({ value, depth: 0 }));
  const visited = new Set<unknown>();

  while (queue.length > 0) {
    const current = queue.shift();

    if (!current || current.depth > 3) {
      continue;
    }

    const value = current.value;

    if (!value || typeof value !== 'object' || visited.has(value)) {
      continue;
    }
    visited.add(value);

    const record = value as Record<string, unknown>;

    if (TRUSTED_STATUS_KEYS.some((key) => isTruthyBusinessStatus(record[key]))) {
      return true;
    }

    NESTED_IDENTITY_KEYS.forEach((key) => {
      const nested = record[key];

      if (nested && typeof nested === 'object') {
        queue.push({ value: nested, depth: current.depth + 1 });
      }
    });
  }

  return false;
}
