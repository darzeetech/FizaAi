import { commerceApiPaths } from '../api/paths';
import type { CatalogPriceFields } from '../pricing/catalogPrice';

export type ShopType = 'all' | 'product' | 'service';
export type ShopSort = 'featured' | 'name' | 'price-low' | 'price-high';

type ShopFilters = {
  search: string;
  type: ShopType;
  category: string;
  minPrice: string;
  maxPrice: string;
  sort: ShopSort;
};

export function validShopPriceRange(min: string, max: string): boolean {
  const valid = (value: string) =>
    value === '' || (Number.isFinite(Number(value)) && Number(value) >= 0);

  return valid(min) && valid(max) && (min === '' || max === '' || Number(min) <= Number(max));
}

/** docs/fiza-shop-server-filters-v1.md: preserve independent product/service pages. */
export function buildShopCatalogPath(
  username: string,
  page: number,
  filters: ShopFilters,
  server: boolean
): string {
  const params = new URLSearchParams();

  if (filters.search.trim()) {
    params.set('query', filters.search.trim());
  }

  if (server) {
    if (filters.type !== 'all') {
      params.set('item_type', filters.type);
    }

    if (filters.category !== 'all') {
      params.set('category', filters.category);
    }

    if (filters.minPrice !== '') {
      params.set('min_price', filters.minPrice);
    }

    if (filters.maxPrice !== '') {
      params.set('max_price', filters.maxPrice);
    }

    if (filters.type !== 'all' && filters.sort !== 'featured') {
      const sort =
        filters.sort === 'price-low'
          ? 'price_asc'
          : filters.sort === 'price-high'
            ? 'price_desc'
            : 'name';
      params.set('sort_by', sort);
    }
  }
  const suffix = params.toString();

  return (
    commerceApiPaths.customerCatalog(username, page, 24, 'COLLECTIVE') +
    (suffix ? `&${suffix}` : '')
  );
}

/** Display amount only; never used to calculate checkout totals. */
export function shopStartingPrice(item: CatalogPriceFields): number | null {
  const firstPositive = (...values: unknown[]) =>
    values.map(Number).find((value) => Number.isFinite(value) && value > 0) || 0;
  const regular = firstPositive(item.price, item.base_price, item.basePrice, item.catalogPrice);
  const min = firstPositive(item.min_value, item.minValue, item.catalogMinValue);
  const max = firstPositive(item.max_value, item.maxValue, item.catalogMaxValue);

  return (min > 0 && max > min ? min : regular || min || max) || null;
}
