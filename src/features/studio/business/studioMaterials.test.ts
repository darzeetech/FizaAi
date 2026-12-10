import {
  materialPieceIds,
  materialReadyForReview,
  merchantProductUnit,
  productUnitPriceLabel,
  normalizeMaterialChoice,
  sellableVariants,
  variantDescription,
} from './studioMaterials';

const fabric = {
  variants: [
    {
      id: 11,
      active: true,
      price: 390,
      stock: 6,
      variant_attributes: { Color: 'Brown', Unit: 'Metre' },
    },
    { id: 12, active: true, price: 390, stock: 0, variant_attributes: { Color: 'Navy' } },
    { id: 13, active: false, price: 390, stock: 5 },
    { id: 14, active: true, price: 390, stock: null },
  ],
};

describe('Business Studio materials without backend writes', () => {
  it('assigns the same product to many pieces without duplicating quantity', () => {
    const choice = normalizeMaterialChoice({
      id: '98',
      mode: 'order',
      pieceId: null,
      pieceIds: ['waistcoat', 'blazer', 'waistcoat'],
      variantId: 11,
      quantity: 3,
    });
    expect(choice.pieceIds).toEqual(['blazer', 'waistcoat']);
    expect(choice.quantity).toBe(3);
    expect(materialPieceIds(choice)).toHaveLength(2);
    expect(materialReadyForReview(fabric, choice)).toBe(true);
  });

  it('excludes sold-out, disabled and unspecified-stock variants from Studio', () => {
    expect(sellableVariants(fabric).map((v) => v.id)).toEqual([11]);
    expect(variantDescription(fabric.variants[0])).toContain('Color: Brown');
    expect(
      materialReadyForReview(fabric, {
        id: '98',
        mode: 'order',
        pieceId: 'blazer',
        variantId: 12,
        quantity: 1,
      })
    ).toBe(false);
    expect(
      materialReadyForReview(fabric, {
        id: '98',
        mode: 'order',
        pieceId: 'blazer',
        variantId: 11,
        quantity: 7,
      })
    ).toBe(false);
  });

  it('shows the unit exposed by a real merchant variant', () => {
    const item = { unit: { name: 'piece' } };
    const variant = { id: 5, unit: 'metre', price: 390, stock: 6 };
    expect(merchantProductUnit(item, variant)).toBe('metre');
    expect(productUnitPriceLabel(item, variant, (amount) => `₹${amount}`)).toBe('₹390 / metre');
    expect(merchantProductUnit({ unit: 'litre' }, {})).toBe('litre');
    expect(merchantProductUnit({}, {})).toBe('');
    expect(productUnitPriceLabel({}, { price: 0 }, (amount) => String(amount))).toBe(
      'Price unavailable'
    );
  });

  it('keeps legacy single-piece browser versions readable', () => {
    const old = normalizeMaterialChoice({
      id: '100',
      mode: 'reference',
      pieceId: 'trouser',
    });
    expect(old.pieceIds).toEqual(['trouser']);
    expect(old.variantId).toBeNull();
    expect(old.quantity).toBe(1);
  });

  it('allows a nonpurchasable visual reference without declaring stock', () => {
    expect(
      materialReadyForReview(fabric, {
        id: '98',
        mode: 'reference',
        pieceId: null,
      })
    ).toBe(true);
  });
});

// docs/fiza-decimal-customer-checkout-20261209.md
it('preserves sub-unit studio material quantities without integer rounding', () => {
  expect(normalizeMaterialChoice({ id: 'fabric', mode: 'order', pieceId: null, quantity: 0.75 }).quantity).toBe(0.75);
});
