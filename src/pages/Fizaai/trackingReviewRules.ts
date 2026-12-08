/** Customer-review preview helpers. No writes or coin credits occur here. */
export const previewRewardCoins = (photoCount: number, videoCount: number): number => {
  if (videoCount > 0) {
    return 10;
  }

  return photoCount > 0 ? 5 : 0;
};

/** Mirror the existing customer tracking page delivery predicate. */
export const isReviewItemDelivered = (
  item:
    | {
        status?: string | null;
        status_ordinal?: number | string | null;
      }
    | null
    | undefined
): boolean =>
  Number(item?.status_ordinal) === 5 ||
  String(item?.status || '')
    .trim()
    .toLowerCase() === 'delivered';
