import { merchantMoney, normalizedBusinessCurrency } from './businessCurrency';

export type CatalogPriceFields = {
  price?: number | string | null;
  base_price?: number | string | null;
  basePrice?: number | string | null;
  min_value?: number | string | null;
  minValue?: number | string | null;
  max_value?: number | string | null;
  maxValue?: number | string | null;
  catalogPrice?: number | string | null;
  catalogMinValue?: number | string | null;
  catalogMaxValue?: number | string | null;
  currency?: string | null;
};

/** Preview-only display. Never use this as the checkout payable amount. */
export function catalogPriceLabel(item: CatalogPriceFields, businessCurrency: unknown): string {
  const valid = (value: unknown): number => {
    if (value === null || value === undefined || value === '') {
      return 0;
    }
    const numeric = Number(value);

    return Number.isFinite(numeric) && numeric > 0 ? numeric : 0;
  };
  // Display only: a zero price should not mask an otherwise published amount.
  const firstPositive = (...values: unknown[]) => values.map(valid).find((value) => value > 0) || 0;
  const regular = firstPositive(item.price, item.base_price, item.basePrice, item.catalogPrice);
  const min = firstPositive(item.min_value, item.minValue, item.catalogMinValue);
  const max = firstPositive(item.max_value, item.maxValue, item.catalogMaxValue);
  const currency = normalizedBusinessCurrency(businessCurrency || item.currency);

  // Distinguish an unavailable/unpriced catalog item from a priced one whose
  // merchant currency was not exposed in the customer-safe profile.
  const amount = min > 0 && max > min ? min : regular || min || max;

  if (!amount) {
    return 'Price unavailable';
  }

  if (!currency) {
    return 'Currency unavailable';
  }

  const money = merchantMoney(amount, currency);

  if (min > 0 && max > min) {
    return `From ${money}`;
  }

  if (!regular && !min && max) {
    return `Up to ${money}`;
  }

  return money;
}
