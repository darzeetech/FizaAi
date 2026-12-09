import { merchantMoney, normalizedBusinessCurrency } from '../pricing/businessCurrency';
import type { FizaCartDraft } from './types';
import { validCartQuantity } from './createFizaCartDraft';

export function cartLinePrice(item: FizaCartDraft) {
  const base = Number(item.display?.basePrice);
  const unit = Number(item.display?.unitPrice);

  if (
    !Number.isFinite(base) ||
    base <= 0 ||
    !Number.isFinite(unit) ||
    unit <= 0 ||
    !validCartQuantity(item, item.quantity)
  ) {
    return null;
  }

  return unit * item.quantity;
}

export function merchantSubtotal(items: FizaCartDraft[]): {
  amount: number;
  currency: string;
} | null {
  if (!items.length) {
    return null;
  }
  const currency = normalizedBusinessCurrency(items[0]?.display?.currency);

  if (!currency) {
    return null;
  }
  let amount = 0;
  for (const item of items) {
    const line = cartLinePrice(item);

    if (line === null || normalizedBusinessCurrency(item.display?.currency) !== currency) {
      return null;
    }
    amount += line;
  }

  return { amount, currency };
}

/** Totals from different currencies must never be summed together. */
export function combinedCartSubtotal(items: FizaCartDraft[]) {
  return merchantSubtotal(items);
}

export function displayMoney(amount: number, currency: string) {
  return merchantMoney(amount, currency);
}
