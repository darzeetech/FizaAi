/**
 * Darzee commerce route builders.
 *
 * customer* routes are the public, username-scoped Fiza read contract.
 * Legacy merchant paths remain listed for internal/prototype compatibility but
 * must never be selected by browser commerce merely because a boutique_id is known.
 */
// docs/fiza-collective-shop-search-v1.md — customer-safe public channels only.
export type PublicCommerceChannel = 'STOREFRONT' | 'COLLECTIVE';

function withPublicChannel(path: string, channel: PublicCommerceChannel): string {
  if (channel !== 'COLLECTIVE') {
    return path;
  }

  return `${path}${path.includes('?') ? '&' : '?'}channel=COLLECTIVE`;
}

export const commerceApiPaths = {
  consumerOrders: (page = 0, size = 50) =>
    `consumer/orders?page=${encodeURIComponent(String(page))}&size=${encodeURIComponent(
      String(size)
    )}`,

  customerCatalog: (
    username: string,
    page = 1,
    size = 24,
    channel: PublicCommerceChannel = 'STOREFRONT'
  ) =>
    withPublicChannel(
      `public/commerce/${encodeURIComponent(username)}/catalog?count_per_page=${encodeURIComponent(
        String(size)
      )}&page_count=${encodeURIComponent(String(page))}`,
      channel
    ),

  customerProductDetails: (
    username: string,
    productId: number | string,
    channel: PublicCommerceChannel = 'STOREFRONT'
  ) =>
    withPublicChannel(
      `public/commerce/${encodeURIComponent(username)}/products/${encodeURIComponent(
        String(productId)
      )}`,
      channel
    ),

  customerServiceDetails: (
    username: string,
    serviceId: number | string,
    channel: PublicCommerceChannel = 'STOREFRONT'
  ) =>
    withPublicChannel(
      `public/commerce/${encodeURIComponent(username)}/services/${encodeURIComponent(
        String(serviceId)
      )}`,
      channel
    ),

  customerServiceMeasurements: (
    username: string,
    atomicOutfitId: number | string,
    channel: PublicCommerceChannel = 'STOREFRONT'
  ) =>
    withPublicChannel(
      `public/commerce/${encodeURIComponent(username)}/service-pieces/${encodeURIComponent(
        String(atomicOutfitId)
      )}/measurements`,
      channel
    ),

  customerServiceStitchOptions: (
    username: string,
    atomicOutfitId: number | string,
    channel: PublicCommerceChannel = 'STOREFRONT'
  ) =>
    withPublicChannel(
      `public/commerce/${encodeURIComponent(username)}/service-pieces/${encodeURIComponent(
        String(atomicOutfitId)
      )}/options`,
      channel
    ),

  catalog: (boutiqueId: number | string, page = 1, size = 24) =>
    `api/boutiques/${encodeURIComponent(
      String(boutiqueId)
    )}/order-types/products-services?count_per_page=${encodeURIComponent(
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
    )}/boutique_stitch_options?atomic_outfit_id=${encodeURIComponent(String(atomicOutfitId))}`,
};
