import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { catalogPriceLabel } from '../pricing/catalogPrice';
import { catalogItemDescription } from './itemDescription';
import { getPublicCommerce } from '../api/publicCommerceRead';
import { buildPreviewCommerceCatalog } from '../preview/previewCommerce';
import { normalizeCommerceCatalogResponse } from './normalizeCatalogResponse';
import FizaCatalogCover from './FizaCatalogCover';
import { shopListedPrice, shopPriceInRange } from './shopPriceFilter';
import {
  buildShopCatalogPath,
  shopStartingPrice,
  validShopPriceRange,
  type ShopType,
} from './shopServerFilters';

type Item = Record<string, any> & { type: 'product' | 'service' };
type TypeFilter = 'all' | 'product' | 'service';
type SortOrder = 'featured' | 'name' | 'price-low' | 'price-high';

type Props = {
  username: string;
  currency: string | null;
  enabled: boolean;
  previewEnabled: boolean;
  previewImages: string[];
  onOpenItem: (item: Item, mode: 'details' | 'customize') => void;
};

type PageCounts = {
  page: number;
  totalPages: number;
  totalItems: number;
};

function readCounts(data: any, page: number): PageCounts {
  const products = data?.products || {};
  const services = data?.services || {};

  return {
    page,
    totalPages: Math.max(1, Number(products.totalPages || 1), Number(services.totalPages || 1)),
    totalItems: Number(products.totalItems || 0) + Number(services.totalItems || 0),
  };
}

function priceLabel(item: Item, currency: string | null): string {
  return catalogPriceLabel({ ...item, price: item.price }, currency);
}

function keyFor(item: Item): string {
  return `${item.type}:${item.id ?? item.backendId ?? item.name}`;
}

function displayName(item: Item): string {
  return String(item?.display_name || item?.name || item?.title || 'Item');
}

export default function FizaBusinessShop({
  username,
  currency,
  enabled,
  previewEnabled,
  previewImages,
  onOpenItem,
}: Props) {
  const [items, setItems] = useState<Item[]>([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [type, setType] = useState<TypeFilter>('all');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState<SortOrder>('featured');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  // docs/fiza-shop-server-filters-v1.md: enable only after the backend contract is deployed.
  const serverFilters =
    !previewEnabled && process.env.REACT_APP_FIZA_SHOP_SERVER_FILTERS_ENABLED === 'true';
  const invalidPriceRange = !validShopPriceRange(minPrice, maxPrice);
  const [settledPrices, setSettledPrices] = useState({ minPrice: '', maxPrice: '' });
  const pricePending =
    serverFilters &&
    (settledPrices.minPrice !== minPrice || settledPrices.maxPrice !== maxPrice);
  const filters = {
    search: debouncedSearch,
    type,
    category,
    sort,
    minPrice: settledPrices.minPrice,
    maxPrice: settledPrices.maxPrice,
  };
  const firstPath = buildShopCatalogPath(username, 1, filters, serverFilters);
  const blocked = serverFilters && (invalidPriceRange || pricePending);
  const [knownCategories, setKnownCategories] = useState<{
    username: string;
    products: string[];
    services: string[];
  }>({ username, products: [], services: [] });
  const [pagination, setPagination] = useState<PageCounts>({
    page: 1,
    totalPages: 1,
    totalItems: 0,
  });
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const activeQueryRef = useRef(0);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);
  const pagingInFlightRef = useRef(false);
  const [pagingArmed, setPagingArmed] = useState(false);

  // Keep category choices discovered on earlier pages when a server filter narrows results.
  const rememberCategories = useCallback(
    (rows: Item[]) => {
      if (!serverFilters || !rows.length) {
        return;
      }

      setKnownCategories((current) => {
        const previous =
          current.username === username ? current : { username, products: [], services: [] };
        const merge = (kind: ShopType, known: string[]) =>
          Array.from(
            new Set([
              ...known,
              ...rows
                .filter((item) => item.type === kind)
                .map((item) => String(item.category || '').trim())
                .filter(Boolean),
            ])
          );

        return {
          username,
          products: merge('product', previous.products),
          services: merge('service', previous.services),
        };
      });
    },
    [username, serverFilters]
  );

  useEffect(() => {
    setSearch('');
    setDebouncedSearch('');
    setType('all');
    setCategory('all');
    setSort('featured');
    setFiltersOpen(false);
    setMinPrice('');
    setMaxPrice('');
    setSettledPrices({ minPrice: '', maxPrice: '' });
    setKnownCategories({ username, products: [], services: [] });
  }, [username]);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);

    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    const timeout = window.setTimeout(() => setSettledPrices({ minPrice, maxPrice }), 250);

    return () => window.clearTimeout(timeout);
  }, [minPrice, maxPrice]);

  useEffect(() => {
    const key = ++activeQueryRef.current;
    pagingInFlightRef.current = false;
    setLoadingMore(false);
    setPagingArmed(false);
    setItems([]);
    setPagination({ page: 1, totalPages: 1, totalItems: 0 });
    setError('');

    if (!enabled || !username) {
      setLoading(false);

      return;
    }

    if (blocked) {
      setLoading(pricePending && !invalidPriceRange);

      return;
    }

    if (previewEnabled) {
      const fixtures = buildPreviewCommerceCatalog({
        username,
        images: previewImages,
      }) as Item[];
      setItems(fixtures);
      setPagination({ page: 1, totalPages: 1, totalItems: fixtures.length });
      setLoading(false);

      return;
    }

    setLoading(true);
    getPublicCommerce(firstPath)
      .then((response) => {
        if (activeQueryRef.current !== key) {
          return;
        }
        const data: any = response.data || {};
        const rows = normalizeCommerceCatalogResponse(data).map((item) => ({
          ...item,
          currency: currency || item?.currency || null,
        }));
        rememberCategories(rows);
        setItems(rows);
        setPagination(readCounts(data, 1));
      })
      .catch((reason: any) => {
        if (activeQueryRef.current !== key) {
          return;
        }
        setError(reason?.message || 'Unable to load this business catalog');
      })
      .finally(() => {
        if (activeQueryRef.current === key) {
          setLoading(false);
        }
      });
    return () => {
      if (activeQueryRef.current === key) {
        activeQueryRef.current += 1;
      }
    };
    // Preview image changes should not restart an active real-catalog request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, currency, enabled, previewEnabled, firstPath, reload, blocked]);

  const categories = useMemo(() => {
    if (serverFilters && knownCategories.username === username) {
      const values = [
        ...(type !== 'service' ? knownCategories.products : []),
        ...(type !== 'product' ? knownCategories.services : []),
      ];

      return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
    }

    const values = items
      .filter((item) => type === 'all' || item.type === type)
      .map((item) => String(item?.category || '').trim())
      .filter(Boolean);

    return Array.from(new Set(values)).sort((a, b) => a.localeCompare(b));
  }, [items, type, serverFilters, knownCategories, username]);

  // Preserve selected categories while additional catalog pages are loading.
  const displayed = useMemo(() => {
    const localQuery = search.trim().toLowerCase();
    const filterLocally = previewEnabled || search.trim() !== debouncedSearch;
    let filtered = items.filter((item) => {
      if (type !== 'all' && item.type !== type) {
        return false;
      }

      if (category !== 'all' && String(item.category || '') !== category) {
        return false;
      }

      if (!serverFilters && !shopPriceInRange(item, minPrice, maxPrice)) {
        return false;
      }

      // Let server search results through even if matched by fields not on cards.
      if (
        filterLocally &&
        localQuery &&
        ![item.name, item.display_name, item.category].some((field) =>
          String(field || '')
            .toLowerCase()
            .includes(localQuery)
        )
      ) {
        return false;
      }

      return true;
    });

    if (serverFilters && type !== 'all') {
      return filtered;
    }

    if (sort === 'name') {
      filtered = [...filtered].sort((a, b) => displayName(a).localeCompare(displayName(b)));
    } else if (sort === 'price-low' || sort === 'price-high') {
      const price = (item: Item) => {
        const amount = serverFilters
          ? shopStartingPrice({ ...item, price: item.price })
          : shopListedPrice(item);

        return amount ?? Number.POSITIVE_INFINITY;
      };
      filtered = [...filtered].sort((a, b) =>
        sort === 'price-low'
          ? price(a) - price(b)
          : (Number.isFinite(price(b)) ? price(b) : -1) -
            (Number.isFinite(price(a)) ? price(a) : -1)
      );
    }

    return filtered;
  }, [
    items,
    type,
    category,
    sort,
    search,
    previewEnabled,
    debouncedSearch,
    minPrice,
    maxPrice,
    serverFilters,
  ]);

  const loadMore = useCallback(async () => {
    // docs/fiza-explore-shop-pagination-v1.md: guard duplicate observer callbacks
    // and stale page responses after query or business changes.
    if (
      loading ||
      loadingMore ||
      pagingInFlightRef.current ||
      previewEnabled ||
      blocked ||
      !enabled ||
      pagination.page >= pagination.totalPages
    ) {
      return;
    }
    pagingInFlightRef.current = true;

    const key = activeQueryRef.current;
    const nextPage = pagination.page + 1;
    setLoadingMore(true);
    setError('');
    try {
      // Reuse exactly the first-page filters, changing only the one-based page number.
      const path = firstPath.replace(
        /([?&]page_count=)1(?=&|$)/,
        (_, prefix: string) => `${prefix}${nextPage}`
      );
      const response = await getPublicCommerce(path);

      if (activeQueryRef.current !== key) {
        return;
      }
      const data: any = response.data || {};
      const moreItems = normalizeCommerceCatalogResponse(data).map((item) => ({
        ...item,
        currency: currency || item?.currency || null,
      }));
      rememberCategories(moreItems);
      setItems((current) => {
        const unique = new Map<string, Item>();
        [...current, ...moreItems].forEach((item) => unique.set(keyFor(item), item));

        return Array.from(unique.values());
      });
      setPagination(readCounts(data, nextPage));
    } catch (reason: any) {
      if (activeQueryRef.current === key) {
        setError(reason?.message || 'Unable to load more items');
      }
    } finally {
      if (activeQueryRef.current === key) {
        pagingInFlightRef.current = false;
        setLoadingMore(false);
      }
    }
  }, [
    loading,
    loadingMore,
    previewEnabled,
    enabled,
    pagination.page,
    pagination.totalPages,
    firstPath,
    blocked,
    currency,
    rememberCategories,
  ]);

  // docs/fiza-consumer-order-status-shop-filters-v1.md: Fiza business pages
  // can scroll an ancestor pane instead of window or the Shop section itself.
  // Capture real scroll gestures on either owner before arming pagination.
  useEffect(() => {
    if (!enabled || previewEnabled) {
      return;
    }
    const onActualScroll = (event: Event) => {
      const target = event.target;
      const nestedTop = target instanceof Element ? target.scrollTop : 0;

      if (window.scrollY > 32 || nestedTop > 32) {
        setPagingArmed(true);
      }
    };
    document.addEventListener('scroll', onActualScroll, true);
    window.addEventListener('scroll', onActualScroll, { passive: true });

    return () => {
      document.removeEventListener('scroll', onActualScroll, true);
      window.removeEventListener('scroll', onActualScroll);
    };
  }, [enabled, previewEnabled]);

  const canLoadMore = !previewEnabled && pagination.page < pagination.totalPages;
  const activeLocalFilters =
    type !== 'all' ||
    category !== 'all' ||
    minPrice !== '' ||
    maxPrice !== '' ||
    sort !== 'featured';
  const filterPageRequestedRef = useRef(-1);
  useEffect(() => {
    filterPageRequestedRef.current = -1;
  }, [username, debouncedSearch, type, category, minPrice, maxPrice, sort]);
  useEffect(() => {
    if (
      !enabled ||
      serverFilters ||
      !canLoadMore ||
      !activeLocalFilters ||
      invalidPriceRange ||
      displayed.length >= 12 ||
      loading ||
      loadingMore ||
      error ||
      pagination.page >= 8 ||
      filterPageRequestedRef.current === pagination.page
    ) {
      return;
    }
    const timeout = window.setTimeout(() => {
      filterPageRequestedRef.current = pagination.page;
      console.debug('FIZA_BUSINESS_SHOP_FILTER_PAGE', {
        page: pagination.page,
        loaded: items.length,
        visible: displayed.length,
      });
      void loadMore();
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [
    enabled,
    serverFilters,
    canLoadMore,
    activeLocalFilters,
    invalidPriceRange,
    displayed.length,
    loading,
    loadingMore,
    error,
    pagination.page,
    items.length,
    loadMore,
  ]);
  useEffect(() => {
    if (
      !enabled ||
      !canLoadMore ||
      !pagingArmed ||
      loading ||
      loadingMore ||
      error ||
      !items.length ||
      !('IntersectionObserver' in window)
    ) {
      return;
    }
    const target = loadMoreSentinelRef.current;

    if (!target) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadMore();
        }
      },
      { root: null, rootMargin: '160px 0px' }
    );
    observer.observe(target);

    return () => observer.disconnect();
  }, [enabled, canLoadMore, pagingArmed, loading, loadingMore, error, items.length, loadMore]);

  return (
    <section
      className="mb-6"
      aria-label="Shop this business"
      onWheel={() => setPagingArmed(true)}
      onTouchMove={() => setPagingArmed(true)}
    >
      <div className="mb-4 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#8B7F8E]">
            Shop this business
          </p>
          <h3 className="mt-1 text-xl font-extrabold text-[#251C2C]">Products & services</h3>
          <p className="mt-1 text-xs text-[#756B78]">
            {loading ? 'Loading catalog…' : `${pagination.totalItems || items.length} listings`}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-[#F1F7F3] px-2.5 py-1.5 text-[10px] font-bold text-[#16804A]">
          {previewEnabled ? 'Demo only' : 'Darzee'}
        </span>
      </div>

      <div className="mb-3 flex gap-2">
        <label className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl border border-[#E4DEE8] bg-white px-3 py-2.5">
          <span className="text-[#978E9D]" aria-hidden="true">
            ⌕
          </span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search this shop"
            aria-label="Search products and services"
            className="w-full min-w-0 bg-transparent text-sm text-[#251C2C] outline-none"
          />
        </label>
        <button
          type="button"
          onClick={() => setFiltersOpen((value) => !value)}
          aria-expanded={filtersOpen}
          className="rounded-2xl border border-[#E4DEE8] bg-white px-3 text-xs font-bold text-[#514853]"
        >
          Filters{activeLocalFilters ? ' •' : ''}
        </button>
      </div>

      <div className="mb-3 flex gap-2 overflow-x-auto pb-1" data-horizontal-swipe-lock="true">
        {(
          [
            ['all', 'All'],
            ['product', 'Products'],
            ['service', 'Services'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setType(value);
              setCategory('all');
            }}
            aria-pressed={type === value}
            className={`shrink-0 rounded-full px-4 py-2 text-xs font-extrabold ${
              type === value
                ? 'bg-[#5F3055] text-white'
                : 'border border-[#E4DEE8] bg-white text-[#625A67]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {filtersOpen && (
        <div className="mb-3 space-y-3 rounded-2xl border border-[#E4DEE8] bg-white p-3">
          <label className="block text-xs font-bold text-[#514853]">
            Category
            <select
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="mt-2 w-full rounded-xl border border-[#E4DEE8] bg-white px-3 py-2.5 text-sm"
            >
              <option value="all">All categories</option>
              {category !== 'all' && !categories.includes(category) && (
                <option value={category}>{category}</option>
              )}
              {categories.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs font-bold text-[#514853]">
              {serverFilters ? 'Minimum starting price' : 'Minimum listed price'}
              <input
                type="number"
                min="0"
                value={minPrice}
                onChange={(event) => setMinPrice(event.target.value)}
                placeholder="Min"
                className="mt-2 w-full rounded-xl border border-[#E4DEE8] bg-white px-3 py-2.5 text-sm"
              />
            </label>
            <label className="block text-xs font-bold text-[#514853]">
              {serverFilters ? 'Maximum starting price' : 'Maximum listed price'}
              <input
                type="number"
                min="0"
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
                placeholder="Max"
                className="mt-2 w-full rounded-xl border border-[#E4DEE8] bg-white px-3 py-2.5 text-sm"
              />
            </label>
          </div>
          {invalidPriceRange && (
            <p role="alert" className="text-xs text-[#A34456]">
              Enter valid nonnegative prices. Minimum price cannot exceed maximum price.
            </p>
          )}
          <label className="block text-xs font-bold text-[#514853]">
            Sort by
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortOrder)}
              className="mt-2 w-full rounded-xl border border-[#E4DEE8] bg-white px-3 py-2.5 text-sm"
            >
              <option value="featured">Default order</option>
              <option value="name">Name (A–Z)</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() => {
              setCategory('all');
              setSort('featured');
              setMinPrice('');
              setMaxPrice('');
              setSearch('');
            }}
            className="text-xs font-bold text-[#5F3055] underline underline-offset-2"
          >
            Clear filters
          </button>
        </div>
      )}

      {previewEnabled && (
        <p className="mb-3 rounded-xl bg-[#F7F5FF] p-3 text-xs text-[#625A80]">
          Local demo listings only. No merchant order or payment APIs are used.
        </p>
      )}

      {loading && items.length === 0 && (
        <div className="rounded-2xl bg-[#F8F6FA] p-5 text-center text-sm text-[#756B78]">
          Loading real products and services…
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-3 rounded-2xl border border-[#F1DCDC] bg-[#FFF8F8] p-3 text-sm text-[#8E4343]"
        >
          {error}
          {items.length === 0 && (
            <button
              type="button"
              onClick={() => setReload((count) => count + 1)}
              className="ml-2 font-bold underline"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {!loading && !error && !loadingMore && !blocked && displayed.length === 0 && (
        <div className="rounded-2xl bg-[#F8F6FA] p-5 text-center text-sm text-[#756B78]">
          No listings match these filters.
        </div>
      )}

      {displayed.length > 0 && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {displayed.map((item) => {
            const subtitle =
              item.type === 'service'
                ? `${Number(item.pieces || 1)} piece${
                    Number(item.pieces || 1) === 1 ? '' : 's'
                  } · Made to order`
                : String(item.category || 'Ready-made');

            return (
              <button
                type="button"
                key={keyFor(item)}
                onClick={() => onOpenItem(item, 'details')}
                className="min-w-0 overflow-hidden rounded-[20px] border border-[#E8E3EC] bg-white text-left shadow-sm transition active:scale-[0.99]"
              >
                <FizaCatalogCover
                  username={username}
                  item={item}
                  title={displayName(item)}
                  previewEnabled={previewEnabled}
                />
                <div className="space-y-1.5 p-3">
                  <span className="text-[10px] font-extrabold uppercase tracking-wide text-[#827787]">
                    {item.type === 'service' ? 'Service' : 'Product'}
                  </span>
                  <h4 className="line-clamp-2 min-h-[2.4em] text-sm font-extrabold leading-snug text-[#251C2C]">
                    {displayName(item)}
                  </h4>
                  <p className="text-xs font-extrabold text-[#5F3055]">
                    {priceLabel(item, currency)}
                  </p>
                  <p className="truncate text-[11px] text-[#756B78]">{subtitle}</p>
                  {catalogItemDescription(item) && (
                    <p className="line-clamp-2 text-xs leading-5 text-[#756B78]">
                      {catalogItemDescription(item)}
                    </p>
                  )}
                  <span className="inline-block pt-0.5 text-[11px] font-bold text-[#5B5FEC]">
                    {item.type === 'service' ? 'Configure →' : 'View item →'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {(items.length > 0 || canLoadMore) && (
        <div className="mt-4 flex flex-col items-center gap-2">
          <p className="text-[11px] text-[#8B7F8E]">
            Loaded {items.length} of {pagination.totalItems || items.length} listings
          </p>
          {canLoadMore && (
            <div
              ref={loadMoreSentinelRef}
              className="w-full text-center"
              aria-label="Load more Shop items"
            >
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => {
                  setPagingArmed(true);
                  void loadMore();
                }}
                className="w-full rounded-xl border border-[#DCD3E0] bg-white px-4 py-3 text-sm font-extrabold text-[#5F3055] disabled:opacity-60"
              >
                {loadingMore ? 'Loading more…' : 'More items load as you scroll'}
              </button>
            </div>
          )}
          {canLoadMore && activeLocalFilters && !serverFilters && (
            <p className="text-center text-[11px] text-[#8B7F8E]">
              Filters and sorting apply to loaded listings. More pages are checked progressively;
              load more to continue.
            </p>
          )}
          {canLoadMore && serverFilters && type === 'all' && sort !== 'featured' && (
            <p className="text-center text-[11px] text-[#8B7F8E]">
              Mixed products and services are sorted as listings load. Select Products or Services
              to sort the complete matching catalogue.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
