/** docs/fiza-ai-approval-boutique-order-reference-20261118.md
 * Zero-advance JSON uses camelCase; completed checkouts use snake_case.
 * Never substitute orderId/order_id as a boutique-facing reference.
 */
export function boutiqueOrderNumber(
  source:
    | {
        boutiqueOrderId?: unknown;
        boutique_order_id?: unknown;
        orderId?: unknown;
        order_id?: unknown;
      }
    | null
    | undefined
): number | null {
  const raw = source?.boutiqueOrderId ?? source?.boutique_order_id;

  if (typeof raw !== 'number' && typeof raw !== 'string') {
    return null;
  }
  const number = Number(raw);

  return Number.isSafeInteger(number) && number > 0 ? number : null;
}
