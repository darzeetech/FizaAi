/**
 * Darzee commerce route builders.
 *
 * customer* routes are the public, username-scoped Fiza read contract.
 * Legacy merchant paths remain listed for internal/prototype compatibility but
 * must never be selected by browser commerce merely because a boutique_id is known.
 */
export const commerceApiPaths = {
  consumerOrders: (page = 0, size = 50) =>
    `consumer/orders?page=${encodeURIComponent(String(page))}&size=${encodeURIComponent(
      String(size)
    )}`,

  customerCatalog: (username: string, page = 1, size = 24) =>
    `public/commerce/${encodeURIComponent(username)}/catalog?count_per_page=${encodeURIComponent(
      String(size)
    )}&page_count=${encodeURIComponent(String(page))}`,

  customerProductDetails: (username: string, productId: number | string) =>
    `public/commerce/${encodeURIComponent(username)}/products/${encodeURIComponent(
      String(productId)
    )}`,

  customerServiceDetails: (username: string, serviceId: number | string) =>
    `public/commerce/${encodeURIComponent(username)}/services/${encodeURIComponent(
      String(serviceId)
    )}`,

  customerServiceMeasurements: (username: string, atomicOutfitId: number | string) =>
    `public/commerce/${encodeURIComponent(username)}/service-pieces/${encodeURIComponent(
      String(atomicOutfitId)
    )}/measurements`,

  customerServiceStitchOptions: (username: string, atomicOutfitId: number | string) =>
    `public/commerce/${encodeURIComponent(username)}/service-pieces/${encodeURIComponent(
      String(atomicOutfitId)
    )}/options`,

  catalog: (boutiqueId: number | string, page = 1, size = 24) =>
    `api/boutiques/${encodeURIComponent(String(boutiqueId))}/order-types/products-services?count_per_page=${encodeURIComponent(
      String(size)
    )}&page_count=${encodeURIComponent(String(page))}`,

  productDetails: (productId: number | string) =>
    `readymade/${encodeURIComponent(String(productId))}/full-details`,

  serviceDetails: (serviceId: number | string) =>
    `custom_outfit/${encodeURIComponent(String(serviceId))}`,

  serviceMeasurements: (boutiqueId: number | string, atomicOutfitId: number | string) =>
    `new_measurement/v2/${encodeURIComponent(
      String(boutiqueId)
    )}/boutique_measurements?atomic_outfit_id=${encodeURIComponent(String(atomicOutfitId))}`,

  serviceStitchOptions: (boutiqueId: number | string, atomicOutfitId: number | string) =>
    `new-stitch-option/${encodeURIComponent(
      String(boutiqueId)
    )}/boutique_stitch_options?atomic_outfit_id=${encodeURIComponent(
      String(atomicOutfitId)
    )}`,
};
