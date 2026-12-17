import { useEffect, useState } from 'react';

import { commerceApiPaths } from '../../commerce/api/paths';
import { getPublicCommerce } from '../../commerce/api/publicCommerceRead';
import { normalizeCommerceCatalogResponse } from '../../commerce/catalog/normalizeCatalogResponse';

type Product = Record<string, any> & { type: 'product' | 'service' };

export function studioMaterialSearchPath(username: string, query: string, page: number) {
  return (
    commerceApiPaths.customerCatalog(username, page, 24, 'COLLECTIVE') +
    '&query=' +
    encodeURIComponent(query.trim())
  );
}

/** docs/fiza-studio-material-search-v1.md — separate search pages from selected materials. */
export function useStudioMaterialSearch(username: string, search: string) {
  const query = search.trim();
  const key = JSON.stringify([username, query]);
  const [request, setRequest] = useState({ key: '', page: 1, attempt: 0 });
  const [result, setResult] = useState<{
    key: string;
    items: Product[];
    hasMore: boolean;
    loading: boolean;
    error: boolean;
  }>({ key: '', items: [], hasMore: false, loading: false, error: false });
  const page = request.key === key ? request.page : 1;
  const attempt = request.key === key ? request.attempt : 0;

  useEffect(() => {
    if (!username || !query) {
      return;
    }
    let cancelled = false;
    setResult((previous) => ({
      key,
      items: previous.key === key && page > 1 ? previous.items : [],
      hasMore: previous.key === key && previous.hasMore,
      loading: true,
      error: false,
    }));

    const timer = window.setTimeout(
      () => {
        void getPublicCommerce(studioMaterialSearchPath(username, query, page))
          .then(({ data }) => {
            if (cancelled) {
              return;
            }
            const rows = normalizeCommerceCatalogResponse(data).filter(
              (item) => item.type === 'product'
            );
            const totalPages = Number((data?.data || data)?.products?.totalPages || 1);
            setResult((previous) => ({
              key,
              items: Array.from(
                new Map(
                  [...(page > 1 ? previous.items : []), ...rows].map((item) => [
                    String(item.id),
                    item,
                  ])
                ).values()
              ),
              hasMore: page < totalPages,
              loading: false,
              error: false,
            }));
          })
          .catch(() => {
            if (!cancelled) {
              console.debug('FIZA_STUDIO_MATERIAL_SEARCH_FAILED', { page });
              setResult((previous) => ({ ...previous, loading: false, error: true }));
            }
          });
      },
      page === 1 ? 250 : 0
    );

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [username, query, key, page, attempt]);

  return {
    items: result.key === key ? result.items : [],
    loading: Boolean(username && query && (result.key !== key || result.loading)),
    error: result.key === key && result.error,
    hasMore: result.key === key && result.hasMore && !result.error,
    loadMore: () => setRequest({ key, page: page + 1, attempt: 0 }),
    retry: () => setRequest({ key, page, attempt: attempt + 1 }),
  };
}
