import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  FaChevronLeft,
  FaChevronRight,
  FaSearchMinus,
  FaSearchPlus,
  FaTimes,
} from 'react-icons/fa';

/** Displays authorized Darzee order images in-app, without opening raw S3 links. */
export default function FizaOrderImageViewer({
  images,
  initialIndex,
  title,
  onClose,
}: {
  images: string[];
  initialIndex: number;
  title: string;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(Math.max(0, Math.min(initialIndex, images.length - 1)));
  const [zoom, setZoom] = useState(1);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();

    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }

      if (event.key === 'ArrowRight') {
        setIndex((current) => Math.min(images.length - 1, current + 1));
        setZoom(1);
      }

      if (event.key === 'ArrowLeft') {
        setIndex((current) => Math.max(0, current - 1));
        setZoom(1);
      }
    };
    window.addEventListener('keydown', keydown);

    return () => window.removeEventListener('keydown', keydown);
  }, [images.length, onClose]);

  if (!images.length) {
    return null;
  }

  const move = (step: -1 | 1) => {
    setIndex((current) => Math.max(0, Math.min(images.length - 1, current + step)));
    setZoom(1);
  };

  const onTouchStart = (event: TouchEvent) => {
    if (event.touches.length === 1) {
      swipeStart.current = {
        x: event.touches[0].clientX,
        y: event.touches[0].clientY,
      };
    }
  };
  const onTouchEnd = (event: TouchEvent) => {
    const start = swipeStart.current;
    swipeStart.current = null;

    if (!start || zoom > 1) {
      return;
    }
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;

    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      move(dx < 0 ? 1 : -1);
    }
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} image gallery`}
      className="fixed inset-0 z-[900] flex flex-col bg-[#18131B] text-white"
    >
      <header className="flex shrink-0 items-center justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold">{title}</p>
          <p className="text-xs text-white/70">
            Image {index + 1} of {images.length}
          </p>
        </div>
        <button
          ref={closeButton}
          type="button"
          aria-label="Close order image gallery"
          onClick={onClose}
          className="rounded-full border border-white/20 p-3"
        >
          <FaTimes aria-hidden="true" />
        </button>
      </header>
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden px-10 py-2"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {images.length > 1 && (
          <button
            type="button"
            aria-label="Previous order image"
            disabled={index === 0}
            onClick={() => move(-1)}
            className="absolute left-2 z-10 rounded-full bg-white/15 p-3 disabled:opacity-30"
          >
            <FaChevronLeft aria-hidden="true" />
          </button>
        )}
        <div className="flex h-full w-full items-center justify-center overflow-auto">
          <img
            src={images[index]}
            alt={`${title} attachment ${index + 1}`}
            onDoubleClick={() => setZoom((value) => (value === 1 ? 2 : 1))}
            style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
            className="max-h-full max-w-full object-contain"
          />
        </div>
        {images.length > 1 && (
          <button
            type="button"
            aria-label="Next order image"
            disabled={index === images.length - 1}
            onClick={() => move(1)}
            className="absolute right-2 z-10 rounded-full bg-white/15 p-3 disabled:opacity-30"
          >
            <FaChevronRight aria-hidden="true" />
          </button>
        )}
      </div>
      <footer className="shrink-0 border-t border-white/10 px-4 py-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <div className="mb-3 flex items-center justify-center gap-3">
          <button
            type="button"
            aria-label="Zoom out"
            disabled={zoom <= 1}
            onClick={() => setZoom((value) => Math.max(1, value - 0.5))}
            className="rounded-full border border-white/20 p-2.5 disabled:opacity-30"
          >
            <FaSearchMinus aria-hidden="true" />
          </button>
          <span className="min-w-12 text-center text-xs">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            aria-label="Zoom in"
            disabled={zoom >= 3}
            onClick={() => setZoom((value) => Math.min(3, value + 0.5))}
            className="rounded-full border border-white/20 p-2.5 disabled:opacity-30"
          >
            <FaSearchPlus aria-hidden="true" />
          </button>
        </div>
        {images.length > 1 && (
          <div
            className="flex justify-center gap-2 overflow-x-auto pb-1"
            aria-label="Order image thumbnails"
          >
            {images.map((src, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Select order image ${i + 1}`}
                aria-pressed={i === index}
                onClick={() => {
                  setIndex(i);
                  setZoom(1);
                }}
                className={`shrink-0 overflow-hidden rounded-lg border-2 p-0.5 ${
                  i === index ? 'border-white' : 'border-transparent'
                }`}
              >
                <img
                  src={src}
                  alt=""
                  loading="lazy"
                  className="h-12 w-12 rounded-md object-cover"
                />
              </button>
            ))}
          </div>
        )}
      </footer>
    </div>,
    document.body
  );
}
