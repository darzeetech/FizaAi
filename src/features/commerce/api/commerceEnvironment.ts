const stageOrigin = 'https://backend.stage.darzeeapp.com';
const productionOrigin = 'https://backend.darzeeapp.com';

/** docs/fiza-production-data-qa-20261207.md: use only approved Darzee API origins. */
export function commerceEnvironment(base: string): 'stage' | 'production' | null {
  try {
    const url = new URL(base);

    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
      return null;
    }

    if (url.origin === stageOrigin) {
      return 'stage';
    }

    if (url.origin === productionOrigin) {
      return 'production';
    }
  } catch {
    // Invalid configuration must not receive customer credentials.
  }

  return null;
}

export function commercePaymentKeyAllowed(
  provider: 'RAZORPAY' | 'STRIPE',
  key: unknown,
  base = process.env.REACT_APP_BASE_API_URL || '',
  serverMode?: unknown
): boolean {
  const environment = commerceEnvironment(base);

  if (!environment || typeof key !== 'string') {
    return false;
  }

  // docs/fiza-server-checkout-mode-20261209.md: only the backend can
  // authorize live payments on the mixed staging-host/production-profile setup.
  // An older backend with no field retains the original strict hostname rule.
  if (serverMode !== undefined && serverMode !== 'LIVE' && serverMode !== 'TEST') {
    return false;
  }
  const mode =
    serverMode === undefined
      ? environment === 'production'
        ? 'live'
        : 'test'
      : serverMode.toLowerCase();
  const prefix = provider === 'RAZORPAY' ? 'rzp' : 'pk';

  return new RegExp('^' + prefix + '_' + mode + '_[A-Za-z0-9]+$').test(key);
}
