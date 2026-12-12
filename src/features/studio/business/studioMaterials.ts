import {
  exactVariantSupported,
  publicProductPrecision,
  publicVariantStock,
} from '../../commerce/cart/createFizaCartDraft';
import type { MaterialProposal } from '../../commerce/aiApprovals/customerAiApprovalApi';

/**
 * Business Studio uses merchant-authored product variants as design inputs.
 * This is NOT a stock reservation or a merchant approval contract.
 * A product may cover multiple pieces, and a piece may use multiple products.
 */
export type StudioMaterialChoice = {
  id: string;
  mode: 'reference' | 'order';
  /** Backward compatibility for prior browser-session versions. */
  pieceId: string | null;
  pieceIds?: string[];
  variantId?: number | null;
  quantity?: number;
};

export function materialPieceIds(
  material: Pick<StudioMaterialChoice, 'pieceId' | 'pieceIds'>
): string[] {
  const ids = material.pieceIds?.length
    ? material.pieceIds
    : material.pieceId
      ? [material.pieceId]
      : [];

  return Array.from(new Set(ids.map(String).filter(Boolean))).sort();
}

export function normalizeMaterialChoice(choice: StudioMaterialChoice): StudioMaterialChoice {
  const pieces = materialPieceIds(choice);
  const variantId = Number(choice.variantId);

  return {
    id: String(choice.id),
    mode: choice.mode === 'order' ? 'order' : 'reference',
    pieceId: pieces[0] || null,
    pieceIds: pieces,
    variantId: Number.isSafeInteger(variantId) && variantId > 0 ? variantId : null,
    quantity:
      Number.isFinite(Number(choice.quantity)) && Number(choice.quantity) > 0
        ? Math.min(9999, Number(choice.quantity))
        : 1,
  };
}

export function sellableVariants(product: any): any[] {
  const variants = Array.isArray(product?.variants)
    ? product.variants
    : Array.isArray(product?.active_variants)
      ? product.active_variants
      : [];

  return variants.filter(
    (variant: any) =>
      variant &&
      variant.active !== false &&
      variant.is_active !== false &&
      variant.available !== false &&
      Number.isSafeInteger(Number(variant.id)) &&
      Number(variant.id) > 0 &&
      Number.isFinite(Number(variant.price ?? variant.selling_price)) &&
      Number(variant.price ?? variant.selling_price) > 0 &&
      // Only explicitly positive stock counts as confirmed available in Studio.
      // Null/unspecified stock must be resolved by the real checkout contract.
      (publicProductPrecision(product) === 0 || exactVariantSupported(variant)) &&
      publicVariantStock(variant) !== null &&
      Number(publicVariantStock(variant)) > 0
  );
}

export function selectedSellableVariant(product: any, variantId?: number | null): any | null {
  if (!variantId) {
    return null;
  }

  return sellableVariants(product).find((v) => Number(v.id) === variantId) || null;
}

export function variantDescription(variant: any): string {
  const attrs = variant?.variant_attributes || variant?.variantAttributes || {};
  const attrLabel = Object.entries(attrs)
    .filter(([, value]) => value !== null && value !== undefined && String(value).trim())
    .map(([key, value]) => `${key}: ${String(value)}`)
    .join(' · ');

  return attrLabel || String(variant?.name || variant?.sku || `Variant #${variant?.id || '?'}`);
}

export function materialReadyForReview(product: any, selection: StudioMaterialChoice): boolean {
  if (selection.mode !== 'order') {
    return true;
  }
  const variant = selectedSellableVariant(product, selection.variantId);

  const quantity = Number(selection.quantity ?? 1);
  const scaled = quantity * 10 ** publicProductPrecision(product);

  return Boolean(
    variant &&
      quantity > 0 &&
      Number.isSafeInteger(Math.round(scaled)) &&
      Math.abs(scaled - Math.round(scaled)) < 1e-6 &&
      Number(publicVariantStock(variant)) >= quantity
  );
}

/** Public commerce variants already contain a merchant-defined unit string. */
export function merchantProductUnit(product: any, variant?: any): string {
  const value =
    variant?.unit ??
    product?.unit?.name ??
    product?.unit?.unitName ??
    product?.unit_name ??
    product?.unit;

  return typeof value === 'string' ? value.trim().slice(0, 50) : '';
}

export function productUnitPriceLabel(
  product: any,
  variant: any,
  formatMoney: (amount: number) => string
): string {
  const price = Number(variant?.price ?? variant?.selling_price);
  const unit = merchantProductUnit(product, variant);

  return Number.isFinite(price) && price > 0
    ? `${formatMoney(price)}${unit ? ` / ${unit}` : ''}`
    : 'Price unavailable';
}

/** docs/fiza-studio-exact-approval-submit-20261210.md: preserve the catalogue unit on submission. */
export function studioApprovalMaterial(
  choice: StudioMaterialChoice & { product: any }
): MaterialProposal {
  const productId = Number(choice.product.backendId || choice.product.id);
  const variantId = choice.variantId ? Number(choice.variantId) : null;
  const quantity = Number(choice.quantity ?? 1);
  const precision = publicProductPrecision(choice.product);
  const identity = {
    productId,
    variantId,
    pieceIds: materialPieceIds(choice),
  };

  if (!Number.isSafeInteger(productId) || productId <= 0) {
    throw new Error('Review the selected merchant material before requesting approval.');
  }

  if (choice.mode !== 'order') {
    // A visual reference is not a measured purchase. Do not attach an exact quantity.
    return {
      ...identity,
      mode: 'REFERENCE',
      quantity: Number.isSafeInteger(quantity) && quantity >= 1 && quantity <= 9999 ? quantity : 1,
    };
  }

  if (!materialReadyForReview(choice.product, choice) || quantity > 9999) {
    throw new Error(
      'Review the material variant, quantity and available stock before requesting approval.'
    );
  }

  if (precision > 0) {
    const quantityDecimal = quantity.toFixed(precision);

    if (Number(quantityDecimal) !== quantity) {
      throw new Error('Enter a quantity matching the merchant material unit precision.');
    }

    return { ...identity, mode: 'PURCHASE', quantityDecimal };
  }

  if (!Number.isSafeInteger(quantity)) {
    throw new Error('Enter a whole quantity for this material.');
  }

  return { ...identity, mode: 'PURCHASE', quantity };
}
