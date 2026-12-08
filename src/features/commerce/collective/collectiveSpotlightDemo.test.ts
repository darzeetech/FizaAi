import { canPreviewSpotlightSamples, makeLocalSpotlightDemo } from './collectiveSpotlightDemo';

describe('local catalog-backed Spotlight and Reviews samples', () => {
  const catalog = [
    { type: 'product', id: 301, name: 'First product', image_url: 'https://example.com/first.png' },
    {
      type: 'service',
      id: 902,
      outfit_name: 'First service',
      icon_url: 'https://example.com/service.png',
    },
    { type: 'product', id: 302, name: 'Second product' },
    { type: 'service', id: 903, name: 'Second service' },
    { type: 'product', id: 303, name: 'Third product' },
    { type: 'service', id: -1, name: 'Invalid service' },
    { type: 'product', id: 301, name: 'Duplicate product' },
    { type: 'service', id: null, name: 'Invalid ID' },
  ];

  it('produces four unique live-catalog ID references, preferring both item types', () => {
    const rows = makeLocalSpotlightDemo(catalog);
    expect(rows).toHaveLength(4);
    expect(rows.map((r) => [r.catalogItemType, r.catalogItemId])).toEqual([
      ['service', 902],
      ['product', 301],
      ['service', 903],
      ['product', 302],
    ]);
    expect(rows.every((r) => r.businessUsername === 'backend12345')).toBe(true);
    expect(rows.every((r) => r.demo && r.id < 0 && !r.media.length)).toBe(true);
    expect(rows.every((r) => /not a real customer's experience/.test(r.reviewText))).toBe(true);
  });

  it('derives optional price only from the public merchant catalog entry', () => {
    const priced = makeLocalSpotlightDemo([
      {
        type: 'service',
        id: 45,
        name: 'Handmade suit',
        min_value: 2300,
        max_value: 4100,
        currency: 'INR',
      },
    ]);
    expect(priced[0].catalogPriceLabel).toMatch(/From.*2,300/);

    const unpriced = makeLocalSpotlightDemo([
      {
        type: 'service',
        id: 46,
        name: 'Unpriced service',
        price: 0,
      },
    ]);
    expect(unpriced[0].catalogPriceLabel).toBe('Price unavailable');
  });

  it('never synthesizes catalog items when the public API returns fewer than four', () => {
    const rows = makeLocalSpotlightDemo(catalog.slice(0, 1));
    expect(rows).toHaveLength(1);
    expect(rows[0].catalogItemId).toBe(301);
  });

  it('never generates demo reviews for another merchant or deployed host', () => {
    expect(makeLocalSpotlightDemo(catalog, 'differentShop')).toEqual([]);
    expect(canPreviewSpotlightSamples('localhost')).toBe(true);
    expect(canPreviewSpotlightSamples('127.0.0.1')).toBe(true);
    expect(canPreviewSpotlightSamples('fizaai.com')).toBe(false);
    expect(canPreviewSpotlightSamples('staging.fizaai.com')).toBe(false);
  });
});
