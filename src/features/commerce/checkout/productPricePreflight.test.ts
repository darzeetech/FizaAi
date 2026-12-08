import { getPublicCommerce } from '../api/publicCommerceRead';
import type { FizaCartDraft } from '../cart/types';
import { validateCurrentProductPrices } from './productPricePreflight';

jest.mock('../api/publicCommerceRead');

const read = getPublicCommerce as jest.Mock;
const product: FizaCartDraft = {
  version: 1,
  channel: 'fiza',
  merchant: { boutiqueId: 121, portfolioId: null, username: 'diamond' },
  item: { id: 10, type: 'product', name: 'Fabric Trouser' },
  quantity: 1,
  configuration: { backendVariantId: 20 },
  display: { imageUrl: '', currency: 'INR', basePrice: 2000, unitPrice: 2000 },
};

function response(price: unknown, extra = {}) {
  read.mockResolvedValue({
    data: { item: { price: 2000 }, variants: [{ id: 20, price, ...extra }] },
  });
}

beforeEach(() => {
  read.mockReset();
});

it('rejects zero selected SKU price even when parent and stale bag show 2000', async () => {
  response(0);
  await expect(validateCurrentProductPrices('diamond', [product])).rejects.toThrow(
    'selected variant price is unavailable'
  );
});

it('accepts current matching positive SKU price, with one read per product', async () => {
  response(2000);
  await expect(
    validateCurrentProductPrices('diamond', [product, product])
  ).resolves.toBeUndefined();
  expect(read).toHaveBeenCalledTimes(1);
  expect(read).toHaveBeenCalledWith('public/commerce/diamond/products/10?channel=COLLECTIVE');
});

it('rejects stale price and does not silently replace it', async () => {
  response(2500);
  await expect(validateCurrentProductPrices('diamond', [product])).rejects.toThrow(
    'variant price has changed'
  );
  expect(product.display?.unitPrice).toBe(2000);
});

it.each([null, undefined, -1, 'invalid'])('rejects invalid SKU price %s', async (price) => {
  response(price);
  await expect(validateCurrentProductPrices('diamond', [product])).rejects.toThrow(
    'selected variant price is unavailable'
  );
});

it('rejects a different or unavailable variant', async () => {
  response(2000, { id: 21 });
  await expect(validateCurrentProductPrices('diamond', [product])).rejects.toThrow(
    'selected variant price is unavailable'
  );

  response(2000, { active: false });
  await expect(validateCurrentProductPrices('diamond', [product])).rejects.toThrow(
    'selected variant price is unavailable'
  );
});

it('fails closed when public pricing cannot be loaded', async () => {
  read.mockRejectedValue(new Error('network'));
  await expect(validateCurrentProductPrices('diamond', [product])).rejects.toThrow(
    'unable to verify current variant pricing'
  );
});

it('leaves services unchanged', async () => {
  const service = { ...product, item: { ...product.item, type: 'service' } };
  await expect(validateCurrentProductPrices('diamond', [service])).resolves.toBeUndefined();
  expect(read).not.toHaveBeenCalled();
});
