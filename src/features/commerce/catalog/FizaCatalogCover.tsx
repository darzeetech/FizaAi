import { useEffect, useRef, useState } from 'react';

import { commerceApiPaths } from '../api/paths';
import { getPublicCommerce } from '../api/publicCommerceRead';
import { galleryImages } from '../item/galleryImages';
import { normalizeCustomerCommerceDetail } from '../item/normalizeCustomerCommerceDetail';

type Item = Record<string, any> & { type: 'product' | 'service' };
type Props = { username: string; item: Item; title: string; previewEnabled: boolean };

const detailImageRequests = new Map<string, Promise<string[]>>();

/**
 * TEMPORARY customer-safe cover fallback for services with no catalog cover.
 * Long term the catalog API should return the first available piece image.
 * Never use another business's Portfolio or a merchant token.
 * docs/fiza-public-catalog-channel-consistency-20261208.md: same channel as Shop.
 */
function loadDetailImages(username: string, item: Item): Promise<string[]> {
  const id = item.id ?? item.backendId;
  const key = `${username}:${item.type}:${id}`;
  const cached = detailImageRequests.get(key);

  if (cached) {
    return cached;
  }

  const path =
    item.type === 'service'
      ? commerceApiPaths.customerServiceDetails(username, id, 'COLLECTIVE')
      : commerceApiPaths.customerProductDetails(username, id, 'COLLECTIVE');
  const request = getPublicCommerce(path)
    .then((response) =>
      galleryImages(normalizeCustomerCommerceDetail(item, response.data || {}, item.type)).map(
        ({ url }) => url
      )
    )
    .catch((error) => {
      detailImageRequests.delete(key);
      throw error;
    });

  if (detailImageRequests.size >= 100) {
    detailImageRequests.clear();
  }
  detailImageRequests.set(key, request);

  return request;
}

function coverUrls(item: Item): string[] {
  const urls = [
    item.image_url,
    item.imageUrl,
    item.cover_image_url,
    ...(Array.isArray(item.image_urls) ? item.image_urls : []),
  ];

  return Array.from(
    new Set(
      urls.filter(
        (url): url is string => typeof url === 'string' && /^https?:\/\//i.test(url.trim())
      )
    )
  );
}

export default function FizaCatalogCover({ username, item, title, previewEnabled }: Props) {
  const imageId = `${username}:${item.type}:${item.id ?? item.backendId}`;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const requestedRef = useRef(new Set<string>());
  const [visible, setVisible] = useState(false);
  const [candidates, setCandidates] = useState<string[]>(() => coverUrls(item));
  const [failed, setFailed] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [fallbackRequest, setFallbackRequest] = useState(0);

  useEffect(() => {
    setCandidates(coverUrls(item));
    setFailed([]);
    setLoading(false);
    setVisible(false);
    setFallbackRequest(0);
  }, [imageId]);

  useEffect(() => {
    const node = containerRef.current;

    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);

      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      // Do not preload photos far below the screen.
      { rootMargin: '80px 0px' }
    );
    observer.observe(node);

    return () => observer.disconnect();
  }, [imageId]);

  // Only request extra details for an actually visible item with no working
  // cover image. Critically, do not depend on local loading/candidate state:
  // those state changes previously cancelled the request before it completed.
  useEffect(() => {
    if (!visible || previewEnabled || !(item.id ?? item.backendId)) {
      return;
    }
    const existing = coverUrls(item).filter((url) => !failed.includes(url));

    if (existing.length && fallbackRequest === 0) {
      return;
    }

    if (requestedRef.current.has(imageId)) {
      return;
    }
    requestedRef.current.add(imageId);

    let alive = true;
    setLoading(true);
    loadDetailImages(username, item)
      .then((urls) => {
        if (alive) {
          setCandidates((current) => Array.from(new Set([...current, ...urls])));
        }
      })
      .catch(() => {
        /* Neutral card placeholder when public detail fails. */
      })
      .finally(() => {
        if (alive) {
          setLoading(false);
        }
      });

    return () => {
      alive = false;
    };
    // Request identity is keyed by the actual username and catalog item id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageId, username, visible, previewEnabled, fallbackRequest]);

  const chosen = candidates.find((url) => !failed.includes(url));

  return (
    <div
      ref={containerRef}
      className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-[#F6F4F7] sm:aspect-square"
    >
      {chosen ? (
        <img
          key={chosen}
          src={chosen}
          alt={title}
          loading="lazy"
          decoding="async"
          onError={() => {
            // Keep state updates separate; never dispatch another update from a
            // functional updater while React may be rendering.
            if (!failed.includes(chosen)) {
              setFailed((current) => [...current, chosen]);
            }

            if (
              !previewEnabled &&
              candidates.every((url) => url === chosen || failed.includes(url))
            ) {
              setFallbackRequest((value) => value + 1);
            }
          }}
          className="mx-auto block h-full w-full object-contain object-center"
        />
      ) : (
        <span className="px-3 text-center text-xs text-[#9A919D]">
          {loading ? 'Loading photo…' : 'No product photo'}
        </span>
      )}
    </div>
  );
}
