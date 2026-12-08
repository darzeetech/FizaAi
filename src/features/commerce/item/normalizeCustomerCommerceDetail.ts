/**
 * Convert public Darzee product/service detail responses to the shape used by
 * Fiza's existing mobile item sheet. Keep source prices and pieces intact.
 */
export function normalizeCustomerCommerceDetail(
  summary: Record<string, any>,
  payload: Record<string, any>,
  type: 'product' | 'service'
) {
  const item = type === 'product' ? payload?.item || payload : payload;
  // Prefer non-empty public merchant copy from the detail or listing.
  const firstDescription = [
    item?.description,
    item?.product_description,
    item?.productDescription,
    item?.service_description,
    item?.serviceDescription,
    item?.outfit_description,
    payload?.description,
    payload?.product_description,
    payload?.service_description,
    summary?.description,
    summary?.product_description,
    summary?.service_description,
  ].find((value) => typeof value === 'string' && value.trim());
  const firstPositive = (...values: unknown[]) =>
    values.map(Number).find((value) => Number.isFinite(value) && value > 0) || 0;
  const images = [
    item?.icon_url,
    item?.iconUrl,
    item?.image_url,
    item?.imageUrl,
    ...(Array.isArray(item?.image_urls) ? item.image_urls : []),
    summary?.image_url,
    ...(Array.isArray(summary?.image_urls) ? summary.image_urls : []),
  ].filter((url) => typeof url === 'string' && url.trim());

  const variantGroups =
    type === 'product'
      ? (payload?.variant_groups || payload?.variantGroups || []).map((group: any) => ({
          ...group,
          values: (Array.isArray(group?.values) ? group.values : []).map((value: any) =>
            typeof value === 'string' || typeof value === 'number'
              ? { id: String(value), label: String(value) }
              : value
          ),
        }))
      : [];

  const variants =
    type === 'product'
      ? (payload?.variants || payload?.active_variants || []).map((variant: any) => ({
          ...variant,
          variant_attributes: variant?.variant_attributes || variant?.variantAttributes || {},
        }))
      : [];

  const pieces =
    type === 'service'
      ? (item?.outfit_pieces || item?.outfitPieces || []).map((piece: any) => ({
          ...piece,
          name: piece?.name || piece?.label || 'Piece',
          imageUrl: piece?.image_url || piece?.imageUrl || piece?.outfit_link || '',
        }))
      : [];

  return {
    ...summary,
    ...item,
    type,
    backendId: summary?.id,
    commerceItem: true,
    description: typeof firstDescription === 'string' ? firstDescription.trim() : '',
    name:
      item?.outfit_name ||
      item?.outfitName ||
      item?.display_name ||
      item?.displayName ||
      item?.name ||
      summary?.display_name ||
      summary?.name ||
      'Item',
    image_url: images[0] || '',
    image_urls: Array.from(new Set(images)),
    price: firstPositive(
      item?.base_price,
      item?.basePrice,
      item?.price,
      item?.min_value,
      item?.minValue,
      summary?.price,
      summary?.min_value,
      summary?.minValue
    ),
    variants,
    variantGroups,
    pieces,
    requiresMeasurements:
      type === 'service' &&
      Number(item?.measurement_count ?? item?.measurementCount ?? summary?.measurement_count ?? 0) >
        0,
    hasStitchOptions:
      type === 'service' &&
      Number(
        item?.stitch_options_count ?? item?.stitchOptionsCount ?? summary?.stitch_options_count ?? 0
      ) > 0,
  };
}
