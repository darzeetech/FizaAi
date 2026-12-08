/**
 * Match the existing FizaCommerceItemSheet option estimator. Estimates are
 * informational; Darzee remains authoritative at checkout.
 */
export type StudioOptionCharge = {
  key: string;
  pieceName: string;
  label: string;
  price: number;
};

export function studioOptionValuePrice(value: any): number {
  const number = Number(value?.price ?? value?.priceDelta ?? 0);

  return Number.isFinite(number) ? number : 0;
}

export function studioOptionUnitPrice(group: any): number {
  const number = Number(group?.unitPrice ?? 0);

  return Number.isFinite(number) ? number : 0;
}

export function studioOptionCharges(
  choices: Array<{ piece: { id: string; name: string }; group: any; index: number }>,
  options: Record<string, string | number | string[]>
): StudioOptionCharge[] {
  const groupId = (group: any, index: number) =>
    String(group?.id || group?.key || group?.name || group?.label || index);
  const valueId = (value: any, index: number) =>
    String(
      value?.ref_id ??
        value?.refId ??
        value?.id ??
        value?.value ??
        value?.field_label ??
        value?.fieldLabel ??
        value?.label ??
        index
    );
  const valueLabel = (value: any, index: number) =>
    String(
      value?.field_label ??
        value?.fieldLabel ??
        value?.name ??
        value?.label ??
        value?.value ??
        `Choice ${index + 1}`
    );

  return choices.flatMap(({ piece, group, index }) => {
    const key = `${piece.id}:${groupId(group, index)}`;
    const selected = options[key];
    const label = String(group?.key || group?.name || group?.label || 'Option');
    const type = String(group?.type || group?.inputType || '').toUpperCase();
    let price = 0;
    let description = label;

    if (type.includes('COUNTER') || type.includes('INPUT_NUMBER')) {
      price = (Number(selected) || 0) * studioOptionUnitPrice(group);
      description = `${label} × ${Number(selected) || 0}`;
    } else if (type.includes('MULTI_LINE') || type === 'TEXT') {
      price = String(selected || '').trim() ? studioOptionUnitPrice(group) : 0;
    } else {
      const values: any[] = Array.isArray(group?.values) ? group.values : [];
      const picked = Array.isArray(selected) ? selected : selected ? [selected] : [];
      const matches = picked.flatMap((id) => {
        const n = values.findIndex((value, j) => valueId(value, j) === String(id));

        return n < 0 ? [] : [{ value: values[n], index: n }];
      });
      price = matches.reduce((sum, { value }) => sum + studioOptionValuePrice(value), 0);
      description = matches.map(({ value, index: j }) => valueLabel(value, j)).join(', ') || label;
    }

    return Number.isFinite(price) && price !== 0
      ? [{ key, pieceName: piece.name, label: `${label}: ${description}`, price }]
      : [];
  });
}
