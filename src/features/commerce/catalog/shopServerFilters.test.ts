import { buildShopCatalogPath, shopStartingPrice, validShopPriceRange } from './shopServerFilters';

const filters = {
  search: ' blue silk ',
  type: 'product' as const,
  category: 'Fabric & trim',
  minPrice: '50.25',
  maxPrice: '100',
  sort: 'price-low' as const,
};

function params(path: string): URLSearchParams {
  return new URLSearchParams(path.split('?')[1]);
}

test('flag off preserves search-only requests and the COLLECTIVE channel', () => {
  const query = params(buildShopCatalogPath('diamond', 2, filters, false));

  expect(Object.fromEntries(query.entries())).toEqual({
    count_per_page: '24',
    page_count: '2',
    channel: 'COLLECTIVE',
    query: 'blue silk',
  });
});

test('single-kind server requests preserve all filters on every page', () => {
  for (const page of [1, 2, 10]) {
    const query = params(buildShopCatalogPath('diamond', page, filters, true));

    expect(Object.fromEntries(query.entries())).toEqual({
      count_per_page: '24',
      page_count: String(page),
      channel: 'COLLECTIVE',
      query: 'blue silk',
      item_type: 'product',
      category: 'Fabric & trim',
      min_price: '50.25',
      max_price: '100',
      sort_by: 'price_asc',
    });
  }
});

test('mixed catalogue does not request independent price ordering as global sorting', () => {
  const query = params(buildShopCatalogPath('diamond', 1, { ...filters, type: 'all' }, true));

  expect(query.has('item_type')).toBe(false);
  expect(query.has('sort_by')).toBe(false);
  expect(query.get('min_price')).toBe('50.25');
});

test('display starting-price rule and finite inclusive bounds', () => {
  expect(shopStartingPrice({ price: 1000, min_value: 500, max_value: 1500 })).toBe(500);
  expect(shopStartingPrice({ price: 1000, min_value: 500, max_value: 500 })).toBe(1000);
  expect(shopStartingPrice({ price: 0, min_value: 0, max_value: 250 })).toBe(250);
  expect(shopStartingPrice({ price: 0 })).toBeNull();
  expect(validShopPriceRange('', '')).toBe(true);
  expect(validShopPriceRange('50.25', '50.25')).toBe(true);
  expect(validShopPriceRange('101', '100')).toBe(false);
  expect(validShopPriceRange('-1', '')).toBe(false);
  expect(validShopPriceRange('Infinity', '')).toBe(false);
});
