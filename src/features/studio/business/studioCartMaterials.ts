import {
  createFizaCartDraft,
  publicProductPrecision,
} from '../../commerce/cart/createFizaCartDraft';
import { materialReadyForReview, selectedSellableVariant } from './studioMaterials';
import type { StudioMaterialChoice } from './studioMaterials';

function groupKey(group: any, index: number) {
  return String(group?.id || group?.key || group?.name || group?.label || index);
}
function valueId(value: any, index: number) {
  return String(
    value?.ref_id ??
      value?.refId ??
      value?.id ??
      value?.value ??
      value?.field_label ??
      value?.fieldLabel ??
      value?.label ??
      index
  );
}
function valueLabel(value: any, index: number) {
  return String(
    value?.field_label ??
      value?.fieldLabel ??
      value?.name ??
      value?.label ??
      value?.value ??
      `Choice ${index + 1}`
  );
}

type ReadyMaterial = StudioMaterialChoice & { product: any };
type Merchant = {
  boutiqueId: number | null;
  portfolioId: number | null;
  username: string;
  customerSafe: boolean;
};

export function buildReadyMaterialCartDrafts(
  materials: ReadyMaterial[],
  merchant: Merchant,
  currency: string
): { drafts: ReturnType<typeof createFizaCartDraft>[]; error: string } {
  if (!materials.length) {
    return { drafts: [], error: '' };
  }

  if (
    !merchant.customerSafe ||
    !Number.isSafeInteger(Number(merchant.boutiqueId)) ||
    !merchant.boutiqueId ||
    !merchant.username ||
    !currency
  ) {
    return { drafts: [], error: 'Merchant checkout is not available.' };
  }
  const drafts: ReturnType<typeof createFizaCartDraft>[] = [];
  for (const material of materials) {
    if (material.mode !== 'order') {
      continue;
    }
    const product = material.product;
    const variant = selectedSellableVariant(product, material.variantId);

    if (!variant || !materialReadyForReview(product, material)) {
      return {
        drafts: [],
        error: 'A selected fabric variant is unavailable. Review your materials.',
      };
    }
    const price = Number(variant.price ?? variant.selling_price);

    if (!Number.isFinite(price) || price <= 0) {
      return { drafts: [], error: 'A selected fabric has no confirmed selling price.' };
    }
    const attrs = variant.variant_attributes || variant.variantAttributes || {};
    const groups: any[] = Array.isArray(product.variantGroups) ? product.variantGroups : [];
    const selections: Record<string, string> = {};
    const labels: string[] = [];
    for (let index = 0; index < groups.length; index++) {
      const group = groups[index];
      const groupName = String(group?.name || group?.label || group?.key || '');
      const attr = Object.keys(attrs).find((key) => key.toLowerCase() === groupName.toLowerCase());
      const values: any[] = Array.isArray(group?.values) ? group.values : [];
      const selectedIndex =
        attr == null
          ? -1
          : values.findIndex(
              (value, i) => valueLabel(value, i).toLowerCase() === String(attrs[attr]).toLowerCase()
            );

      if (selectedIndex < 0) {
        return { drafts: [], error: 'A fabric variant cannot be matched to its public options.' };
      }
      selections[groupKey(group, index)] = valueId(values[selectedIndex], selectedIndex);
      labels.push(`${groupName}: ${valueLabel(values[selectedIndex], selectedIndex)}`);
    }
    const name = String(product.display_name || product.name || product.title || 'Material');
    drafts.push(
      createFizaCartDraft({
        boutiqueId: merchant.boutiqueId,
        portfolioId: merchant.portfolioId,
        username: merchant.username,
        item: { id: product.backendId || product.id, type: 'product', name },
        quantity: material.quantity ?? 1,
        quantityPrecision: publicProductPrecision(product) || undefined,
        configuration: {
          variants: selections,
          backendVariantId: Number(variant.id),
          sku: String(variant.sku || ''),
        },
        display: {
          imageUrl: String(
            variant.image_url || variant.imageUrl || product.image_url || product.imageUrl || ''
          ),
          originalItemImageUrl: String(
            variant.image_url || variant.imageUrl || product.image_url || product.imageUrl || ''
          ),
          unitPrice: price,
          basePrice: price,
          currency,
          optionExtras: 0,
          optionPriceDetails: [],
          unit: typeof variant.unit === 'string' ? variant.unit : undefined,
          previewOnly: false,
          variantLabels: labels,
        },
      })
    );
  }

  return { drafts, error: '' };
}
