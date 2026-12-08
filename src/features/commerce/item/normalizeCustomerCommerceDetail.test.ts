import { normalizeCustomerCommerceDetail } from './normalizeCustomerCommerceDetail';
import { catalogItemDescription } from '../catalog/itemDescription';

describe('public item detail normalization', () => {
  it('uses real service outfit pieces and actual pricing', () => {
    const result = normalizeCustomerCommerceDetail(
      {
        id: 756,
        name: '5 Piece Suit',
        price: 28000,
        measurement_count: 23,
        stitch_options_count: 13,
      },
      {
        id: 756,
        outfit_name: "5 Piece Men's Suit",
        base_price: 28000,
        icon_url: 'https://example.com/suit.png',
        outfit_pieces: [
          { id: 12, name: 'Blazer', image_url: 'https://example.com/blazer.png' },
          { id: 13, name: 'Waistcoat' },
          { id: 14, name: 'Shirt' },
          { id: 15, name: 'Trouser' },
          { id: 16, name: 'Tie' },
        ],
      },
      'service'
    );
    expect(result.name).toBe("5 Piece Men's Suit");
    expect(result.pieces).toHaveLength(5);
    expect(result.pieces[0].imageUrl).toBe('https://example.com/blazer.png');
    expect(result.requiresMeasurements).toBe(true);
    expect(result.hasStitchOptions).toBe(true);
    expect(result.price).toBe(28000);
  });

  it('turns public variant value strings into selectable objects', () => {
    const result = normalizeCustomerCommerceDetail(
      { id: 91, name: 'Black Shirt', min_value: 1000 },
      {
        item: { display_name: 'Black Shirt', price: 0 },
        variant_groups: [{ id: 7, name: 'Size', values: ['M', 'L'] }],
        variants: [
          { id: 51, variant_attributes: { Size: 'M' }, stock: 2, price: 1000 },
          { id: 52, variant_attributes: { Size: 'L' }, stock: 0, price: 1000 },
        ],
      },
      'product'
    );
    expect(result.price).toBe(1000);
    expect(result.variantGroups[0].values).toEqual([
      { id: 'M', label: 'M' },
      { id: 'L', label: 'L' },
    ]);
    expect(result.variants[0].variant_attributes).toEqual({ Size: 'M' });
    expect(result.variants[1].stock).toBe(0);
  });
});

describe('merchant-public product/service description', () => {
  it('preserves a product description from item details', () => {
    const result = normalizeCustomerCommerceDetail(
      { id: 10, name: 'Shirt', description: 'Published summary' },
      { item: { id: 10, description: 'Merchant full description' } },
      'product'
    );
    expect(catalogItemDescription(result)).toBe('Merchant full description');
  });

  it('falls back to merchant summary when detail returns an empty description', () => {
    const result = normalizeCustomerCommerceDetail(
      { id: 10, description: 'Cotton fabric, made by hand' },
      { item: { id: 10, description: '' } },
      'product'
    );
    expect(catalogItemDescription(result)).toBe('Cotton fabric, made by hand');
  });

  it('retains the existing public service description without synthesizing copy', () => {
    const result = normalizeCustomerCommerceDetail(
      { id: 19, name: '3 Piece Suit', description: 'Made to order' },
      { outfit_name: '3 Piece Suit', outfit_pieces: [] },
      'service'
    );
    expect(catalogItemDescription(result)).toBe('Made to order');
    expect(
      catalogItemDescription(normalizeCustomerCommerceDetail({ id: 1 }, { item: {} }, 'product'))
    ).toBe('');
  });
});
