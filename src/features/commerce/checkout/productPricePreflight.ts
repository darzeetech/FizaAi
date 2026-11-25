import { commerceApiPaths } from '../api/paths';
import { getPublicCommerce } from '../api/publicCommerceRead';
import type { FizaCartDraft } from '../cart/types';

type ProductDetail = {
  variants?: Array<{
    id: number | string;
    price?: number | string | null;
    active?: boolean;
    available?: boolean;
  }>;
  active_variants?: ProductDetail['variants'];
};

/**
 * docs/fiza-variant-checkout-preflight-20261124.md
 * Fresh customer-safe SKU prices are only a preflight, never payment authority.
 * Never fall back to the parent product price or silently update a saved cart.
 */
export async function validateCurrentProductPrices(
  username: string,
  items: FizaCartDraft[]
): Promise<void> {
  const products = items.filter((item) => item.item.type === 'product');
  const details = new Map<string, Promise<{ data: ProductDetail }>>();

  for (const line of products) {
    const productId = Number(line.item.id);
    const variantId = Number(
      (line.configuration as { backendVariantId?: unknown } | null)?.backendVariantId
    );

    if (
      !Number.isSafeInteger(productId) ||
      productId <= 0 ||
      !Number.isSafeInteger(variantId) ||
      variantId <= 0
    ) {
      throw new Error(`${line.item.name}: select a valid variant and add it to your bag again.`);
    }

    const key = String(productId);
    let request = details.get(key);

    if (!request) {
      request = getPublicCommerce<ProductDetail>(
        commerceApiPaths.customerProductDetails(username, productId, 'COLLECTIVE')
      );
      details.set(key, request);
    }

    let detail: ProductDetail;

    try {
      detail = (await request).data;
    } catch {
      throw new Error(`${line.item.name}: unable to verify current variant pricing. Please retry.`);
    }

    const variants = detail?.variants || detail?.active_variants || [];
    const selected = Array.isArray(variants)
      ? variants.find((variant) => Number(variant.id) === variantId)
      : undefined;
    const price = Number(selected?.price);

    if (
      !selected ||
      selected.active === false ||
      selected.available === false ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      // Numeric catalog IDs only; never log customer or payment information.
      // eslint-disable-next-line no-console
      console.warn('FIZA_VARIANT_PRICE_UNAVAILABLE', { productId, variantId });
      throw new Error(
        `${line.item.name}: selected variant price is unavailable. Ask the business to set its selling price in Darzee, then add it to your bag again.`
      );
    }

    if (
      Number(line.display?.unitPrice) !== price ||
      Number(line.display?.basePrice) !== price
    ) {
      // eslint-disable-next-line no-console
      console.warn('FIZA_VARIANT_PRICE_CHANGED', { productId, variantId });
      throw new Error(
        `${line.item.name}: the variant price has changed. Open the product and add it to your bag again to review the current price.`
      );
    }
  }
}
