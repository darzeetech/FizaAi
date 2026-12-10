import {
  materialPieceIds,
  materialReadyForReview,
  merchantProductUnit,
  productUnitPriceLabel,
  normalizeMaterialChoice,
  sellableVariants,
  studioApprovalMaterial,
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


describe('Studio approval quantity payload', () => {
  const product = {
    id: 98,
    quantity_precision: 3,
    variants: [
      { id: 11, price: 10, available_stock_decimal: '6.000', online_checkout_supported: true },
    ],
  };
  const choice = {
    id: '98',
    product,
    mode: 'order' as const,
    pieceId: 'blazer',
    variantId: 11,
    quantity: 0.75,
  };

  it('sends exact strings for sub-unit and whole measured purchases', () => {
    expect(studioApprovalMaterial(choice)).toEqual({
      productId: 98,
      variantId: 11,
      pieceIds: ['blazer'],
      mode: 'PURCHASE',
      quantityDecimal: '0.750',
    });
    expect(studioApprovalMaterial({ ...choice, quantity: 1 })).toMatchObject({
      quantityDecimal: '1.000',
    });
    expect(studioApprovalMaterial({ ...choice, quantity: 1 })).not.toHaveProperty('quantity');
  });

  it('rejects invalid precision, insufficient stock and unavailable variants', () => {
    [0, -1, 0.7501, 7, NaN].forEach((quantity) => {
      expect(() => studioApprovalMaterial({ ...choice, quantity })).toThrow();
    });
    expect(() => studioApprovalMaterial({ ...choice, variantId: 99 })).toThrow();
  });

  it('keeps whole purchases and uncharged references separate from measured quantities', () => {
    expect(
      studioApprovalMaterial({ ...choice, product: { ...product, quantity_precision: 0 }, quantity: 2 })
    ).toMatchObject({ mode: 'PURCHASE', quantity: 2 });
    expect(studioApprovalMaterial({ ...choice, mode: 'reference' })).toEqual({
      productId: 98,
      variantId: 11,
      pieceIds: ['blazer'],
      mode: 'REFERENCE',
      quantity: 1,
    });
  });
});
