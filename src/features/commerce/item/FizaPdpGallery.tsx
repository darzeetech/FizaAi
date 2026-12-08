import { useEffect, useRef, useState } from 'react';

import { galleryImages } from './galleryImages';

type Props = { item: any; itemName: string; compact?: boolean };

export default function FizaPdpGallery({ item, itemName, compact = false }: Props) {
  const images = galleryImages(item);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const start = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setIndex(0);
    setFailed({});
  }, [item?.backendId, item?.id]);

  const activeIndex = Math.min(index, Math.max(images.length - 1, 0));
  const active = images[activeIndex];
  const showImage = active && !failed[active.url];

  const navigate = (step: number) => {
    if (images.length < 2) {
      return;
    }
    setIndex((current) => (current + step + images.length) % images.length);
  };

  return (
    <section aria-label="Item photo gallery" className="bg-[#F7F6FA]">
      <div
        className={`relative flex w-full items-center justify-center overflow-hidden bg-[#F7F6FA] ${
          compact
            ? 'h-[160px] md:h-[220px]'
            : 'aspect-square max-h-[46dvh] min-h-[230px] md:aspect-auto md:h-[320px] md:max-h-[340px]'
        }`}
        onTouchStart={(event) => {
          const point = event.touches[0];
          start.current = point ? { x: point.clientX, y: point.clientY } : null;
        }}
        onTouchEnd={(event) => {
          const initial = start.current;
          start.current = null;
          const point = event.changedTouches[0];

          if (!initial || !point) {
            return;
          }
          const dx = point.clientX - initial.x;
          const dy = point.clientY - initial.y;

          if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.25) {
            navigate(dx < 0 ? 1 : -1);
          }
        }}
        onTouchCancel={() => {
          start.current = null;
        }}
      >
        {showImage ? (
          <img
            key={active.url}
            src={active.url}
            alt={active.label === 'Item' ? itemName : `${itemName} – ${active.label}`}
            decoding="async"
            loading="eager"
            className="mx-auto block h-full max-h-full w-full max-w-full object-contain object-center"
            onError={() => setFailed((current) => ({ ...current, [active.url]: true }))}
          />
        ) : (
          <div className="flex flex-col items-center gap-2 px-6 text-center text-[#968D9A]">
            <span aria-hidden="true" className="text-3xl">
              ◇
            </span>
            <p className="text-xs font-medium">
              {active ? 'Photo unavailable' : 'No photos uploaded'}
            </p>
          </div>
        )}

        {images.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => navigate(-1)}
              className="absolute left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-xl shadow-sm md:grid"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => navigate(1)}
              className="absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-xl shadow-sm md:grid"
            >
              ›
            </button>
            <span className="absolute bottom-3 right-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#514853]">
              {activeIndex + 1} / {images.length}
            </span>
            <span className="absolute bottom-3 left-3 max-w-[65%] truncate rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#514853]">
              {active?.label === 'Item' ? 'Main photo' : active?.label}
            </span>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto px-3 py-2" data-horizontal-swipe-lock="true">
          {images.map((image, candidateIndex) => (
            <button
              type="button"
              key={image.url}
              aria-label={`Show ${image.label} photo ${candidateIndex + 1}`}
              aria-pressed={activeIndex === candidateIndex}
              onClick={() => setIndex(candidateIndex)}
              className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 bg-white ${
                activeIndex === candidateIndex ? 'border-[#5B5FEC]' : 'border-transparent'
              }`}
            >
              {!failed[image.url] ? (
                <img
                  src={image.url}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  onError={() => setFailed((current) => ({ ...current, [image.url]: true }))}
                  className="h-full w-full object-contain"
                />
              ) : (
                <span className="text-[10px] text-[#968D9A]">No photo</span>
              )}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
