export type RawCommerceCatalogItem = Record<string, any> & {
  type: 'product' | 'service';
};

function pageItems(page: any): any[] {
  if (Array.isArray(page?.content)) {
    return page.content;
  }

  if (Array.isArray(page?.items)) {
    return page.items;
  }

  if (Array.isArray(page)) {
    return page;
  }

  return [];
}

/**
 * Preserve the backend item payload for now while giving Fiza a stable
 * product/service discriminator. A stricter normalized model can replace this
 * without changing Lookbook UI code.
 */
export function normalizeCommerceCatalogResponse(payload: any): RawCommerceCatalogItem[] {
  const source = payload?.data || payload || {};
  const products = pageItems(source?.products);
  const services = pageItems(source?.services);

  return [
    ...products.map((item: any) => ({ ...item, type: 'product' as const })),
    ...services.map((item: any) => ({ ...item, type: 'service' as const })),
  ];
}
