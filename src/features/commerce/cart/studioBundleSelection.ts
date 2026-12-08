import type { FizaCartDraft } from './types';

/** Stable matching uses actual merchant/product/variant, never pricing or image URLs. */
export function materialIdentity(draft: FizaCartDraft): string {
  const config = draft.configuration as { backendVariantId?: number } | null;

  return [
    draft.merchant.username,
    draft.merchant.boutiqueId,
    draft.item.id,
    config?.backendVariantId,
    draft.quantity,
  ].join(':');
}

/** Single source of truth shared by Cart and Quick Checkout. */
export function validStudioBundle(
  primary: FizaCartDraft,
  materials: FizaCartDraft[] = []
): FizaCartDraft[] {
  if (!materials.length) {
    return [primary];
  }

  if (primary.item.type !== 'service') {
    throw new Error('Materials can only be bundled with a merchant service.');
  }
  const result = [primary];
  const seen = new Set<string>();
  for (const material of materials) {
    const config = material.configuration as { backendVariantId?: number } | null;

    if (
      material.item.type !== 'product' ||
      material.merchant.username !== primary.merchant.username ||
      material.merchant.boutiqueId !== primary.merchant.boutiqueId ||
      !Number.isSafeInteger(Number(config?.backendVariantId)) ||
      Number(config?.backendVariantId) <= 0
    ) {
      throw new Error('A selected material is not available from this business.');
    }
    const identity = materialIdentity(material);

    if (seen.has(identity)) {
      continue;
    }
    seen.add(identity);
    result.push(material);
  }

  return result;
}
