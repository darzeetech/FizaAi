/**
 * docs/fiza-business-shop-price-filters-qa-v2.md
 * Local filters operate on loaded customer-safe catalog pages only.
 * Unknown prices cannot be verified against numeric bounds.
 */
export function shopListedPrice(item: Record<string, any>): number | null {
  const raw = item.price ?? item.min_value ?? item.minValue ?? item.base_price;
  const amount = Number(raw);

  return raw !== null && raw !== undefined && Number.isFinite(amount) && amount >= 0
    ? amount
    : null;
}

export function shopPriceInRange(item: Record<string, any>, min: string, max: string): boolean {
  if (!min && !max) {
    return true;
  }
  const amount = shopListedPrice(item);

  if (amount === null) {
    return false;
  }

  if (min !== '' && amount < Number(min)) {
    return false;
  }

  if (max !== '' && amount > Number(max)) {
    return false;
  }

  return true;
}
