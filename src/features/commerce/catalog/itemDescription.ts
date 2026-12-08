/**
 * FIZA_COMMERCE_FAVORITES_NEW_DESIGN_QA.md: merchant-public display copy only.
 * Treat values as text, never unsafe HTML.
 */
export function catalogItemDescription(item: any): string {
  const candidates = [
    item?.description,
    item?.product_description,
    item?.productDescription,
    item?.service_description,
    item?.serviceDescription,
    item?.outfit_description,
    item?.outfitDescription,
    item?.short_description,
    item?.shortDescription,
    item?.details,
  ];

  return (
    candidates
      .find((value): value is string => typeof value === 'string' && Boolean(value.trim()))
      ?.trim() || ''
  );
}
