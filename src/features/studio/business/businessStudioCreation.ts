/**
 * Public-safe pointer from a Fiza Collective AI image to its original Darzee
 * merchant and service. Never trust this feed metadata for purchase eligibility,
 * price, customer measurements, or fulfillment.
 */
export type BusinessStudioMaterial = {
  productId: number;
  productName: string;
  mode: 'reference' | 'order';
  pieceIds: string[];
  pieceNames: string[];
  variantId: number | null;
  variantLabel: string;
  quantity: number;
};

export type BusinessStudioCreation = {
  username: string;
  serviceId: number;
  serviceName: string;
  imageUrl: string;
  /**
   * Only populated from the authenticated owner's Version History action.
   * Public Collective metadata must NEVER carry or infer owner authority.
   */
  ownerVersionId?: number;
  ownerCollective?: boolean;
  /** Original raw generation metadata supplied ONLY by authenticated Version History.
   * Public Collective recipes must not include this private owner-only value. */
  ownerOriginalImageData?: unknown;
  pieceNames: string[];
  optionLabels: string[];
  publicOptions: Record<string, string | string[]>;
  materials: BusinessStudioMaterial[];
};

export function parseBusinessStudioCreation(item: {
  data?: unknown;
  images?: string[];
}): BusinessStudioCreation | null {
  try {
    const payload = typeof item.data === 'string' ? JSON.parse(item.data) : item.data;
    const creation = payload?.businessStudio;

    if (creation?.schema !== 1) {
      return null;
    }
    const username = String(creation.username || '');
    const serviceId = Number(creation.serviceId);
    const serviceName = String(creation.serviceName || '');
    const imageUrl = String(item.images?.[0] || '');

    if (
      !/^[a-zA-Z0-9_-]{1,60}$/.test(username) ||
      !Number.isSafeInteger(serviceId) ||
      serviceId <= 0 ||
      !serviceName ||
      serviceName.length > 160 ||
      !/^https:\/\//i.test(imageUrl)
    ) {
      return null;
    }
    const pieceNames = Array.isArray(creation.pieceNames)
      ? creation.pieceNames
          .filter((name: unknown) => typeof name === 'string')
          .map((name: string) => name.slice(0, 80))
          .slice(0, 12)
      : [];
    const optionLabels: string[] = Array.isArray(creation.optionLabels)
      ? creation.optionLabels
          .filter((entry: unknown) => typeof entry === 'string' && entry.length <= 160)
          .slice(0, 30)
      : [];
    const materials: BusinessStudioMaterial[] = Array.isArray(creation.materials)
      ? creation.materials.slice(0, 30).flatMap((item: any) => {
          const productId = Number(item?.productId);
          const productName = String(item?.productName || '');

          if (
            !Number.isSafeInteger(productId) ||
            productId <= 0 ||
            !productName ||
            productName.length > 120 ||
            !['reference', 'order'].includes(item?.mode)
          ) {
            return [];
          }
          const variantId = Number(item?.variantId);

          return [
            {
              productId,
              productName,
              mode: item.mode as 'reference' | 'order',
              pieceIds: Array.isArray(item?.pieceIds)
                ? item.pieceIds
                    .filter((id: unknown) => typeof id === 'string' && id.length <= 80)
                    .slice(0, 12)
                : [],
              pieceNames: Array.isArray(item?.pieceNames)
                ? item.pieceNames
                    .filter((name: unknown) => typeof name === 'string' && name.length <= 80)
                    .slice(0, 12)
                : [],
              variantId: Number.isSafeInteger(variantId) && variantId > 0 ? variantId : null,
              variantLabel: String(item?.variantLabel || '').slice(0, 140),
              quantity: Math.max(1, Math.min(9999, Math.floor(Number(item?.quantity) || 1))),
            },
          ];
        })
      : [];
    const publicOptions: Record<string, string | string[]> = {};

    if (
      creation.publicOptions &&
      typeof creation.publicOptions === 'object' &&
      !Array.isArray(creation.publicOptions)
    ) {
      Object.entries(creation.publicOptions)
        .slice(0, 60)
        .forEach(([key, value]) => {
          if (key.length > 100) {
            return;
          }

          if (typeof value === 'string' && value.length <= 100) {
            publicOptions[key] = value;
          } else if (
            Array.isArray(value) &&
            value.length <= 12 &&
            value.every((entry) => typeof entry === 'string' && entry.length <= 100)
          ) {
            publicOptions[key] = value;
          }
        });
    }

    return {
      username,
      serviceId,
      serviceName,
      imageUrl,
      pieceNames,
      optionLabels,
      publicOptions,
      materials,
    };
  } catch {
    return null;
  }
}

/** Read-only human labels for a saved design's piece/fabric mapping. */
export function materialPlacementSummary(material: BusinessStudioMaterial): string {
  if (!material.pieceIds.length) {
    return 'Overall design';
  }

  return material.pieceIds
    .map((id, index) => material.pieceNames[index] || `Piece ${id}`)
    .join(', ');
}
