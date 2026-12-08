/**
 * Customer-facing money must be denominated in the merchant's configured
 * currency, not a consumer/device/localized or hard-coded INR default.
 * Symbols are normalized only for backward-compatible preview fixtures.
 */
export function normalizedBusinessCurrency(value: unknown): string | null {
  const raw = String(value ?? '').trim();

  if (!raw) {
    return null;
  }
  const known: Record<string, string> = {
    '₹': 'INR',
    RS: 'INR',
    'RS.': 'INR',
    $: 'USD',
    US$: 'USD',
    '€': 'EUR',
    '£': 'GBP',
  };
  const currency = known[raw.toUpperCase()] || raw.toUpperCase();

  if (!/^[A-Z]{3}$/.test(currency)) {
    return null;
  }
  try {
    new Intl.NumberFormat('en', { style: 'currency', currency });

    return currency;
  } catch {
    return null;
  }
}

export function merchantMoney(amount: number, currency: unknown): string {
  const code = normalizedBusinessCurrency(currency);

  if (!code || !Number.isFinite(amount)) {
    return 'Currency unavailable';
  }
  try {
    return new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(2)}`;
  }
}
