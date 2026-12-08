import type { PreparedCustomerCheckout } from './customerCheckoutApi';

function exactMoney(value: unknown): number {
  const number = Number(value);

  if (!Number.isFinite(number) || number < 0) {
    throw new Error('Darzee returned an invalid checkout price breakdown.');
  }

  return number;
}

/**
 * A consistency check for showing authoritative Darzee server totals.
 * It is not a tax calculation and never sets the amount sent to a gateway.
 */
export function assertCheckoutPriceReview(prepared: PreparedCustomerCheckout, itemCount: number) {
  if (!Array.isArray(prepared.line_items) || prepared.line_items.length !== itemCount) {
    throw new Error(
      'Darzee checkout tax breakdown is not ready on staging. No payment was requested.'
    );
  }
  const subtotal = exactMoney(prepared.items_subtotal);
  const tax = exactMoney(prepared.tax_total);
  const itemsTotal = exactMoney(prepared.items_total);
  const shipping = exactMoney(prepared.shipping_charge);
  const amount = exactMoney(prepared.amount);
  const close = (a: number, b: number) => Math.abs(a - b) <= 0.025;

  let sumTax = 0;
  let sumTotal = 0;
  let sumBeforeTax = 0;
  for (const line of prepared.line_items) {
    const before = exactMoney(line.amount_before_tax);
    const lineTax = exactMoney(line.tax_amount);
    const lineTotal = exactMoney(line.total);

    if (!close(before + lineTax, lineTotal)) {
      throw new Error('Darzee item tax breakdown does not match item total.');
    }
    sumBeforeTax += before;
    sumTax += lineTax;
    sumTotal += lineTotal;
  }

  if (
    !close(sumTax, tax) ||
    !close(sumTotal, itemsTotal) ||
    !close(sumBeforeTax, subtotal) ||
    !close(subtotal + tax, itemsTotal) ||
    !close(itemsTotal + shipping, amount)
  ) {
    throw new Error('Darzee checkout amounts did not reconcile. No payment was requested.');
  }

  return { subtotal, tax, itemsTotal, shipping, amount };
}
