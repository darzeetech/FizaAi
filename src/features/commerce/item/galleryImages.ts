export type FizaGalleryImage = { url: string; label: string };

function imageUrls(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.flatMap(imageUrls);
  }

  if (typeof value === 'string' && /^https?:\/\//i.test(value.trim())) {
    return [value.trim()];
  }

  if (value && typeof value === 'object') {
    const record = value as Record<string, any>;

    return imageUrls(record.imageUrl || record.image_url || record.url || record.src);
  }

  return [];
}

/** Use real catalog photos and every available individual garment-piece image. */
export function galleryImages(item: any): FizaGalleryImage[] {
  const result: FizaGalleryImage[] = [];
  const used = new Set<string>();
  const add = (value: unknown, label: string) => {
    imageUrls(value).forEach((url) => {
      if (used.has(url) || /(?:no[-_]image|image[-_]not[-_]available|placeholder)/i.test(url)) {
        return;
      }
      used.add(url);
      result.push({ url, label });
    });
  };

  add(item?.image_url, 'Item');
  add(item?.imageUrl, 'Item');
  add(item?.icon_url, 'Item');
  add(item?.iconUrl, 'Item');
  add(item?.cover_image_url, 'Item');
  add(item?.image_urls, 'Item');
  add(item?.imageUrls, 'Item');
  add(item?.images, 'Item');

  if (Array.isArray(item?.pieces)) {
    item.pieces.forEach((piece: any, index: number) => {
      const label = String(piece?.name || piece?.label || `Piece ${index + 1}`);
      add(piece?.image_urls, label);
      add(piece?.imageUrl, label);
      add(piece?.image_url, label);
      add(piece?.outfit_link, label);
      add(piece?.outfitLink, label);
    });
  }

  if (Array.isArray(item?.variants)) {
    item.variants.forEach((variant: any) => {
      add(variant?.image_urls || variant?.imageUrls, String(variant?.name || 'Variant'));
    });
  }

  return result;
}
