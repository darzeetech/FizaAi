import { useEffect, useMemo, useState } from 'react';
import { FaBox } from 'react-icons/fa';

import type { CustomerOrderItem } from './customerOrderDetail';

/**
 * docs/fiza-order-images-recovery-v1.md:
 * Try merchant-saved covers, then the item's saved images. Never guess S3 keys.
 */
const asObject = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const safeUrl = (value: unknown): string => {
  if (typeof value !== 'string') {
    return '';
  }
  const url = value.trim();

  return /^https:\/\//i.test(url) || /^\/[^/]/.test(url) ? url : '';
};

export function orderItemPhotoSources(item: CustomerOrderItem): string[] {
  const ready = asObject(item.ready_made_outfit_meta);
  const custom = asObject(item.custom_outfit_meta);
  const cloth = Array.isArray(item.cloth_image_file_details) ? item.cloth_image_file_details : [];

  const candidates = [
    ready.image_url,
    custom.image_url,
    item.outfit_type_image_link,
    ...cloth.map((entry) => {
      const file = asObject(entry);

      return typeof entry === 'string'
        ? entry
        : file.short_lived_url || file.url || file.file_url || file.link;
    }),
  ];

  return Array.from(new Set(candidates.map(safeUrl).filter(Boolean)));
}

export default function FizaOrderItemPhoto({
  item,
  onAllFailed,
}: {
  item: CustomerOrderItem;
  onAllFailed?: () => void;
}) {
  const sources = useMemo(() => orderItemPhotoSources(item), [item]);
  const signature = sources.join('\n');
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [signature]);

  const source = sources[index];

  if (!source) {
    return (
      <div
        role="img"
        aria-label="Item image unavailable"
        className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-[#F5F2F7]"
      >
        <FaBox color="#81758A" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={source}
      alt="Purchased item"
      loading="lazy"
      className="h-16 w-16 shrink-0 rounded-xl object-cover"
      onError={() => {
        if (index + 1 >= sources.length) {
          onAllFailed?.();
        }
        setIndex((current) => Math.min(sources.length, current + 1));
      }}
    />
  );
}
