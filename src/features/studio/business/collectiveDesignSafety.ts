import type { BusinessStudioCreation } from './businessStudioCreation';

export type PublicPieceOptionGroup = {
  pieceId: string;
  group: any;
  groupIndex: number;
};

/**
 * Do not silently substitute newer merchant options for an old Collective
 * recipe. This only accepts fixed-option IDs currently returned by the
 * same merchant's public service configuration.
 */
export function revalidateCollectiveOptions(
  saved: BusinessStudioCreation['publicOptions'],
  currentGroups: PublicPieceOptionGroup[]
): {
  options: Record<string, string | string[]>;
  unavailable: string[];
} {
  const available = new Map<string, { type: 'single' | 'multi'; ids: Set<string> }>();
  for (const { pieceId, group, groupIndex } of currentGroups) {
    const type = String(group?.type || group?.inputType || '').toUpperCase();

    if (
      type.includes('COUNTER') ||
      type.includes('INPUT_NUMBER') ||
      type.includes('TEXT') ||
      type.includes('MULTI_LINE')
    ) {
      continue;
    }
    const mode: 'single' | 'multi' = type.includes('MULTI_SELECT') ? 'multi' : 'single';
    const groupId = String(group?.id || group?.key || group?.name || group?.label || groupIndex);
    const values: any[] = Array.isArray(group?.values) ? group.values : [];
    const ids = new Set(
      values.map((value, index) =>
        String(
          value?.ref_id ??
            value?.refId ??
            value?.id ??
            value?.value ??
            value?.field_label ??
            value?.fieldLabel ??
            value?.label ??
            index
        )
      )
    );
    available.set(`${pieceId}:${groupId}`, { type: mode, ids });
  }
  const options: Record<string, string | string[]> = {};
  const unavailable: string[] = [];
  Object.entries(saved).forEach(([key, original]) => {
    const entry = available.get(key);

    if (!entry) {
      unavailable.push(key);

      return;
    }

    if (typeof original === 'string') {
      if (entry.ids.has(original) && entry.type === 'single') {
        options[key] = original;
      } else {
        unavailable.push(key);
      }
    } else if (
      Array.isArray(original) &&
      entry.type === 'multi' &&
      original.every((id) => entry.ids.has(id))
    ) {
      options[key] = [...original];
    } else {
      unavailable.push(key);
    }
  });

  return { options, unavailable };
}

export function collectiveMaterialReviewStatus(
  expected: number,
  verifiedCount: number,
  unavailablePurchasedProducts: number
): string[] {
  const issues: string[] = [];

  if (verifiedCount < expected) {
    issues.push('One or more selected catalog materials are no longer public.');
  }

  if (unavailablePurchasedProducts) {
    issues.push('A selected purchased product variant or quantity is no longer available.');
  }

  return issues;
}
