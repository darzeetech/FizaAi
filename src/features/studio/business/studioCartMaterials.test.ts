import { buildReadyMaterialCartDrafts } from './studioCartMaterials';

const merchant = {
  boutiqueId: 51,
  portfolioId: 15,
  username: 'originalshop',
  customerSafe: true,
};
const fabric = {
  id: 80,
  name: 'Fabric',
  type: 'product',
  variantGroups: [
    {
      id: 12,
      name: 'Color',
      values: [{ id: 4, label: 'Brown' }],
    },
  ],
  variants: [
    {
      id: 314,
      price: 500,
      stock: 9,
      active: true,
      variant_attributes: { Color: 'Brown' },
      sku: 'FAB-01',
      unit: 'meter',
    },
  ],
};
const choice = {
  id: '80',
  mode: 'order' as const,
  pieceId: 'suit',
  variantId: 314,
  quantity: 2,
  product: fabric,
};

describe('Purchased materials are added only to verified Fiza carts', () => {
  it('builds a real selected-variant line at the merchant price and quantity', () => {
    const output = buildReadyMaterialCartDrafts([choice], merchant, 'INR');
    expect(output.error).toBe('');
    expect(output.drafts).toHaveLength(1);
    expect(output.drafts[0].merchant.username).toBe('originalshop');
    expect(output.drafts[0].configuration).toEqual({
      variants: { '12': '4' },
      backendVariantId: 314,
      sku: 'FAB-01',
    });
    expect(output.drafts[0].display?.unitPrice).toBe(500);
    expect(output.drafts[0].quantity).toBe(2);
  });
  it('never adds visual references to cart', () => {
    const output = buildReadyMaterialCartDrafts(
      [{ ...choice, mode: 'reference' }],
      merchant,
      'INR'
    );
    expect(output.drafts).toEqual([]);
    expect(output.error).toBe('');
  });
  it('blocks absent variant, missing stock and unsafe merchants atomically', () => {
    expect(
      buildReadyMaterialCartDrafts(
        [choice, { ...choice, id: '81', variantId: 999 }],
        merchant,
        'INR'
      )
    ).toMatchObject({ drafts: [], error: expect.any(String) });
    expect(
      buildReadyMaterialCartDrafts([{ ...choice, quantity: 999 }], merchant, 'INR').drafts
    ).toEqual([]);
    expect(
      buildReadyMaterialCartDrafts([choice], { ...merchant, customerSafe: false }, 'INR').drafts
    ).toEqual([]);
  });
});
