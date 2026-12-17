import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FaStore, FaSyncAlt } from 'react-icons/fa';
import PublicCommerceReviews from '../reviews/PublicCommerceReviews';
import {
  catalogRatingKey,
  invalidateCatalogRatingBatch,
  loadBatchedCatalogRatings,
  type CatalogRating,
} from '../reviews/batchCatalogRatings';
import CollectivePostFooter, { CollectivePostSocialActions } from './CollectivePostFooter';
import CollectiveCommentsSheet from './CollectiveCommentsSheet';
import {
  collectiveCatalogMediaHeight,
  collectiveFeedCardWidth,
  collectiveUnavailableMediaHeight,
} from './collectiveFeedSizing';
import like from '../../../assets/icons/lked.png';
import notlike from '../../../assets/icons/not-liked.png';
import favorite from '../../../assets/icons/favoritselected.png';
import notfavorite from '../../../assets/icons/favorite.png';
import what from '../../../assets/icons/whatt.png';
import { api } from '../../../utils/apiRequest';
import { commerceApiPaths } from '../api/paths';
import { getPublicCommerce } from '../api/publicCommerceRead';
import {
  resolveCommerceBusiness,
  type CommerceBusinessResolution,
} from '../business/resolveCommerceBusiness';
import { normalizeCommerceCatalogResponse } from '../catalog/normalizeCatalogResponse';
import { normalizeCustomerCommerceDetail } from '../item/normalizeCustomerCommerceDetail';
import { catalogPriceLabel } from '../pricing/catalogPrice';
import { readCollectiveItemSources } from './readCollectiveItemSources';

const loadCommerceItemSheet = () => import('../item/FizaCommerceItemSheet');
const CommerceItemSheet = React.lazy(loadCommerceItemSheet);
import type { CollectiveFeedSort } from '../../fiza-data/collectiveFeedUtils';
import { canAutoPageCollective } from '../../fiza-data/collectiveAutoPaging';
import { publishedHasMorePages } from './publishedCatalogPaging';
import DarzeePreferredBadge from '../../fiza-business/DarzeePreferredBadge';
import { isDarzeePreferred } from '../../fiza-business/darzeePreferred';
type Kind = 'product' | 'service';
type CatalogItem = Record<string, any> & { type: Kind };

export type PublishedCatalogPost = {
  id: number;
  catalogItemId: number;
  catalogItemType: Kind;
  username: string;
  name: string;
  images: string[];
  currency: string | null;
  basePrice: number;
  likeCount: number;
  favCount: number;
  likeByCurrentUser: boolean;
  addedToFav: boolean;
  commentsCount?: number;
  createdAt?: string;
  merchantName?: string;
  merchantLogoUrl?: string;
  darzeePreferred?: boolean;
};

type Props = {
  /** Backend-published Collective catalog posts, with stable feed IDs. */
  posts: PublishedCatalogPost[];
  /** Limit For You to selected posts; Shop loads its own full catalog feed. */
  browseAll?: boolean;
  feedSort?: CollectiveFeedSort;
  scrollRootRef?: React.RefObject<HTMLDivElement>;
  /**
   * Preview ONLY: explicit staging business user selected via URL.
   * Fetches public catalog, never merchant-authenticated data.
   */
  previewUsername?: string;
  onOpenBusiness?: (username: string) => void;
};

type ResolvedProfile = { info: CommerceBusinessResolution; name: string; logoUrl: string };

function itemName(item: any) {
  return String(item?.display_name || item?.displayName || item?.name || 'Catalog item');
}
function cover(item: any): string {
  const url =
    item?.image_url ||
    item?.imageUrl ||
    item?.cover_image_url ||
    item?.icon_url ||
    item?.iconUrl ||
    item?.image_urls?.[0] ||
    item?.images?.[0] ||
    '';

  if (typeof url === 'string') {
    return url.trim();
  }

  return '';
}
function displayImages(item: any): string[] {
  const urls = [
    cover(item),
    ...(Array.isArray(item?.image_urls) ? item.image_urls : []),
    ...(Array.isArray(item?.images) ? item.images : []),
  ];

  return Array.from(
    new Set(urls.filter((v): v is string => typeof v === 'string' && Boolean(v.trim())))
  );
}

const apiBase = () => String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');

async function readPublicProfile(username: string): Promise<ResolvedProfile> {
  const base = apiBase();

  if (!base) {
    throw new Error('Darzee staging API is not configured');
  }
  // Use the same known working public profile API as Lookbook. Direct fetch
  // against a guessed base path can drop the API prefix and hide currency.
  const json = await api.getRequest(
    `portfolio/fetch-by-username?username=${encodeURIComponent(username)}`
  );

  if (!json?.status) {
    throw new Error(json?.message || 'Unable to resolve the merchant profile');
  }
  const data = json?.data || json;
  const info = resolveCommerceBusiness(data, username);
  const picture = String(data?.base_info?.profile_picture_url || '').trim();

  return {
    info,
    name: String(
      data?.base_info?.tailor_name ||
        data?.base_info?.business_name ||
        data?.tailor_name ||
        username
    ),
    logoUrl: /^https:\/\//i.test(picture) ? picture : '',
  };
}

const SHOP_ADVANCED_FILTERS_ENABLED =
  process.env.REACT_APP_FIZA_SHOP_ADVANCED_FILTERS_ENABLED === 'true';

export function previewCollectiveMerchantFromUrl(): string {
  if (typeof window === 'undefined') {
    return '';
  }
  const params = new URLSearchParams(window.location.search);
  const value = String(params.get('collectiveShopPreview') || '').trim();

  // Never form an uncontrolled cross-origin URL or make arbitrary auth calls.
  return /^[a-zA-Z0-9_-]{1,60}$/.test(value) ? value : '';
}

export default function CollectiveCatalogPosts({
  posts,
  browseAll = true,
  feedSort = 'latest',
  scrollRootRef,
  onOpenBusiness,
}: Props) {
  // Customer-facing Collective shows published catalog posts only. Retain
  // unused preview helpers temporarily for test history, but never load or
  // inject the old localhost sample-merchant feed into the live experience.
  const isLocalPreview = false;
  const [previewUsername, setPreviewUsername] = useState('');
  const [previewInput, setPreviewInput] = useState('');
  const [publishedUnavailable, setPublishedUnavailable] = useState(false);
  const [preview, setPreview] = useState<CatalogItem[]>([]);
  const [published, setPublished] = useState<PublishedCatalogPost[]>([]);
  const [publishedPage, setPublishedPage] = useState(0);
  const [publishedMore, setPublishedMore] = useState(false);
  const [publishedLoading, setPublishedLoading] = useState(false);
  const [shopRatings, setShopRatings] = useState<Record<string, CatalogRating>>({});
  const [shopRatingFallback, setShopRatingFallback] = useState<Record<string, boolean>>({});
  const [shopRatingRevision, setShopRatingRevision] = useState(0);
  // docs/fiza-collective-shop-search-v1.md: search all published Shop records,
  // not only cards currently loaded in the browser.
  const [shopSearchInput, setShopSearchInput] = useState('');
  const [shopSearch, setShopSearch] = useState('');
  // docs/fiza-consumer-order-status-shop-filters-v1.md: public filters must run
  // on the full backend result set BEFORE the next 24-item page is returned.
  const [shopItemType, setShopItemType] = useState<'all' | 'product' | 'service'>('all');
  const [shopCurrency, setShopCurrency] = useState('');
  const [shopMinPrice, setShopMinPrice] = useState('');
  const [shopMaxPrice, setShopMaxPrice] = useState('');
  const [shopSort, setShopSort] = useState<'latest' | 'popular' | 'price_low' | 'price_high'>(
    feedSort
  );
  const [shopScrollSeen, setShopScrollSeen] = useState(false);
  const invalidPriceRange =
    shopMinPrice !== '' && shopMaxPrice !== '' && Number(shopMinPrice) > Number(shopMaxPrice);
  const priceNeedsCurrency =
    !shopCurrency &&
    (shopMinPrice !== '' ||
      shopMaxPrice !== '' ||
      shopSort === 'price_low' ||
      shopSort === 'price_high');
  const effectiveShopSort = browseAll ? shopSort : feedSort;
  const publishedRequestRef = useRef(0);
  const publishedPagingRef = useRef(false);
  const publishedSentinelRef = useRef<HTMLDivElement | null>(null);
  const lastShopAutoRef = useRef<{ page: number; visibleCount: number } | null>(null);
  const [selectedPostKey, setSelectedPostKey] = useState<string | null>(null);
  const [commentsPostId, setCommentsPostId] = useState<number | null>(null);
  const [expandedItem, setExpandedItem] = useState(false);
  // Reject stale product detail responses after closing or tapping another post.
  const activeOpenRequest = useRef(0);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [profiles, setProfiles] = useState<Record<string, ResolvedProfile>>({});
  const [itemToOpen, setItemToOpen] = useState<{ item: any; profile: ResolvedProfile } | null>(
    null
  );
  const [opening, setOpening] = useState('');
  const [feedback, setFeedback] = useState('');
  const [engagement, setEngagement] = useState<
    Record<number, { liked: boolean; saved: boolean; likes: number; saves: number }>
  >({});

  useEffect(() => {
    const handle = window.setTimeout(() => setShopSearch(shopSearchInput.trim()), 250);

    return () => window.clearTimeout(handle);
  }, [shopSearchInput]);

  const loadPublished = useCallback(
    async (nextPage: number, append: boolean) => {
      const base = apiBase();

      if (
        !base ||
        invalidPriceRange ||
        priceNeedsCurrency ||
        (append && publishedPagingRef.current)
      ) {
        return;
      }
      const requestId = ++publishedRequestRef.current;
      publishedPagingRef.current = true;
      setPublishedLoading(true);
      setError('');
      try {
        // Ranking comes from the backend BEFORE paging; do not sort only loaded rows.
        const params = new URLSearchParams({
          pageNo: String(nextPage),
          pageSize: String(browseAll ? 24 : 2),
          sortBy: effectiveShopSort,
        });

        if (browseAll) {
          if (shopSearch) {
            params.set('query', shopSearch);
          }

          if (shopItemType !== 'all') {
            params.set('itemType', shopItemType);
          }

          if (shopCurrency) {
            params.set('currency', shopCurrency);
          }

          if (shopMinPrice !== '') {
            params.set('minPrice', shopMinPrice);
          }

          if (shopMaxPrice !== '') {
            params.set('maxPrice', shopMaxPrice);
          }
        }
        const res = await fetch(`${base}/fiza/collective/catalog_feed?${params.toString()}`, {
          method: 'GET',
          cache: 'no-store',
          headers: { Accept: 'application/json' },
        });

        if (requestId !== publishedRequestRef.current) {
          return;
        }

        if (res.status === 404) {
          // Catalog-post publication backend is a separate staging draft PR.
          // Missing route is expected; local preview still uses public catalog.
          setPublishedUnavailable(true);
          setPublishedMore(false);

          return;
        }

        if (!res.ok) {
          throw new Error(`Catalog feed unavailable: ${res.status}`);
        }
        setPublishedUnavailable(false);
        const body = await res.json();

        if (requestId !== publishedRequestRef.current) {
          return;
        }
        const content = body?.content || body?.data?.content || [];
        const items: PublishedCatalogPost[] = (Array.isArray(content) ? content : [])
          .filter(
            (item: any) =>
              Number(item?.catalogItemId) > 0 &&
              Boolean(item?.portfolioUserName) &&
              ['CATALOG_PRODUCT', 'CATALOG_SERVICE'].includes(item?.postKind)
          )
          .map((item: any) => ({
            id: Number(item.id),
            catalogItemId: Number(item.catalogItemId),
            catalogItemType:
              item.postKind === 'CATALOG_SERVICE' ? ('service' as const) : ('product' as const),
            username: String(item.portfolioUserName),
            name: String(item.catalogName || item?.dressInfo?.selectedOutfit || 'Darzee item'),
            images: Array.isArray(item.images) ? item.images : [],
            currency: item.catalogCurrency || null,
            basePrice: Number(item.catalogPrice || 0),
            likeCount: Number(item.likeCount || 0),
            favCount: Number(item.favCount || 0),
            likeByCurrentUser: Boolean(item.likeByCurrentUser),
            addedToFav: Boolean(item.addedToFav),
            commentsCount:
              Number.isSafeInteger(item.commentsCount) && item.commentsCount >= 0
                ? item.commentsCount
                : undefined,
            createdAt: item.createdAt,
            merchantName: item.userInfo?.fullName || item.portfolioUserName,
            darzeePreferred: isDarzeePreferred(item),
          }));
        setPublished((current) => {
          const map = new Map<number, PublishedCatalogPost>(
            (append ? current : []).map((item) => [item.id, item] as const)
          );
          items.forEach((item) => map.set(item.id, item));

          return Array.from(map.values());
        });
        setPublishedPage(nextPage);
        // docs/fiza-shop-pagination-inbox-poll-qa-v1.md: staging returns
        // `lastPage`, while older endpoints returned `isLastPage`.
        const hasMore = publishedHasMorePages(body, nextPage);
        setPublishedMore(hasMore);

        if (window.location.hostname === 'qa.fizaai.com') {
          console.info('FIZA_SHOP_PAGE_LOADED', {
            page: nextPage,
            received: items.length,
            hasMore,
          });
        }
      } catch (error: any) {
        if (browseAll && requestId === publishedRequestRef.current) {
          setError(error?.message || 'Could not load Collective Shop.');
        }
      } finally {
        if (requestId === publishedRequestRef.current) {
          publishedPagingRef.current = false;
          setPublishedLoading(false);
        }
      }
    },
    [
      browseAll,
      effectiveShopSort,
      shopSearch,
      shopItemType,
      shopCurrency,
      shopMinPrice,
      shopMaxPrice,
      invalidPriceRange,
      priceNeedsCurrency,
    ]
  );

  // Each sort/query starts at page zero. Old async responses cannot overwrite it.
  useEffect(() => {
    publishedPagingRef.current = false;
    lastShopAutoRef.current = null;
    setPublished([]);
    setPublishedPage(0);
    setPublishedMore(false);
    void loadPublished(0, false);
  }, [loadPublished]);

  const refreshPreview = useCallback(
    async (nextPage: number, append: boolean) => {
      if (!previewUsername) {
        return;
      }
      setLoading(true);
      setError('');
      try {
        const catalog = await getPublicCommerce(
          commerceApiPaths.customerCatalog(previewUsername, nextPage, 24, 'COLLECTIVE')
        );
        // Catalog can still be previewed if the public portfolio API is
        // temporarily unavailable. Never infer a merchant's customer-safe flag.
        const profile: ResolvedProfile = await readPublicProfile(previewUsername).catch(() => ({
          info: resolveCommerceBusiness(null, previewUsername),
          name: previewUsername,
          logoUrl: '',
        }));
        const result = normalizeCommerceCatalogResponse(catalog.data) as CatalogItem[];
        const products: any = catalog.data?.products || {};
        const services: any = catalog.data?.services || {};
        const totalPages = Math.max(
          Number(products.totalPages || 1),
          Number(services.totalPages || 1)
        );
        // The public catalog is the eligibility gate. Do not expose data from
        // merchant POS endpoints or hidden/deleted items.
        setPreview((current) => {
          const previous = append ? current : [];
          const map = new Map<string, CatalogItem>(
            previous.map((x) => [`${x.type}:${x.id}`, x] as const)
          );
          result.forEach((x) => map.set(`${x.type}:${x.id}`, x));

          return Array.from(map.values());
        });
        setPage(nextPage);
        setMore(nextPage < totalPages);
        setProfiles((current) => ({ ...current, [previewUsername]: profile }));
      } catch (reason: any) {
        setError(reason?.message || 'Could not load this staging catalog');
      } finally {
        setLoading(false);
      }
    },
    [previewUsername]
  );

  useEffect(() => {
    setPreview([]);
    setPage(1);
    setMore(false);

    if (previewUsername) {
      void refreshPreview(1, false);
    }
  }, [previewUsername, refreshPreview]);

  const rows = useMemo(() => {
    const unique = new Map<number, PublishedCatalogPost>(
      [...(browseAll ? [] : posts), ...published].map((post) => [post.id, post] as const)
    );
    const publishedRows = Array.from(unique.values())
      .filter(
        (p) =>
          Number.isSafeInteger(p.catalogItemId) &&
          p.catalogItemId > 0 &&
          (p.catalogItemType === 'product' || p.catalogItemType === 'service') &&
          Boolean(p.username)
      )
      .map((post) => ({
        key: `feed:${post.id}`,
        username: post.username,
        type: post.catalogItemType,
        itemId: post.catalogItemId,
        name: post.name,
        photos: post.images,
        priceLabel: catalogPriceLabel(
          { catalogPrice: post.basePrice, currency: post.currency },
          post.currency
        ),
        currency: post.currency,
        merchantName: post.merchantName || post.username,
        darzeePreferred: isDarzeePreferred(post),
        merchantLogoUrl: post.merchantLogoUrl || profiles[post.username]?.logoUrl || '',
        feedId: post.id,
        post,
      }));
    const known = new Set(publishedRows.map((row) => `${row.username}:${row.type}:${row.itemId}`));
    const previewRows = preview
      .filter((item) => !known.has(`${previewUsername}:${item.type}:${item.id}`))
      .map((item) => ({
        key: `preview:${previewUsername}:${item.type}:${item.id}`,
        username: previewUsername || '',
        type: item.type,
        itemId: Number(item.id),
        name: itemName(item),
        photos: displayImages(item),
        priceLabel: catalogPriceLabel(
          { ...item, price: item.price },
          profiles[previewUsername || '']?.info.currency || item?.currency
        ),
        currency: profiles[previewUsername || '']?.info.currency || String(item?.currency || ''),
        merchantName: profiles[previewUsername || '']?.name || previewUsername || '',
        darzeePreferred: false,
        merchantLogoUrl: profiles[previewUsername || '']?.logoUrl || '',
        feedId: null,
        post: null,
      }));

    return [...publishedRows, ...previewRows];
  }, [posts, published, preview, previewUsername, profiles, browseAll]);

  // docs/fiza-qa-batched-shop-ratings-explore-v1.md:
  // Only fetch new Shop item ratings when a paginated set becomes available.
  // Keep cards immediately visible while their bounded batch is in flight.
  const shopRatingKeys = useMemo(
    () =>
      Array.from(
        new Set(rows.map((row) => catalogRatingKey(row.username, row.type, row.itemId)))
      ).join(','),
    [rows]
  );

  useEffect(() => {
    if (!browseAll || !shopRatingKeys) {
      return;
    }
    let active = true;
    void loadBatchedCatalogRatings(shopRatingKeys.split(',')).then((batch) => {
      if (!active) {
        return;
      }
      setShopRatings((current) => ({ ...current, ...batch.ratings }));

      if (batch.fallbackKeys.length > 0) {
        setShopRatingFallback((current) => ({
          ...current,
          ...Object.fromEntries(batch.fallbackKeys.map((key) => [key, true])),
        }));
      }
    });

    return () => {
      active = false;
    };
  }, [browseAll, shopRatingKeys, shopRatingRevision]);

  useEffect(() => {
    const refresh = (event: Event) => {
      const detail = (event as CustomEvent<{ username?: string }>).detail;
      const username = detail?.username;
      invalidateCatalogRatingBatch(username);
      setShopRatings((current) =>
        username
          ? Object.fromEntries(
              Object.entries(current).filter(([key]) => !key.startsWith(`${username}:`))
            )
          : {}
      );
      setShopRatingFallback((current) =>
        username
          ? Object.fromEntries(
              Object.entries(current).filter(([key]) => !key.startsWith(`${username}:`))
            )
          : {}
      );
      setShopRatingRevision((revision) => revision + 1);
    };
    window.addEventListener('fiza:reviews-updated', refresh);

    return () => window.removeEventListener('fiza:reviews-updated', refresh);
  }, []);

  // docs/fiza-shop-scroll-root-qa-v1.md: scrolling can belong to an outer
  // desktop/mobile container; capture real scroll activity from any ancestor.
  useEffect(() => {
    if (!browseAll) {
      return;
    }
    const markScroll = (event: Event) => {
      const target = event.target;
      const element = target instanceof HTMLElement ? target : document.scrollingElement;

      if ((element?.scrollTop || window.scrollY) > 24) {
        setShopScrollSeen(true);
      }
    };
    document.addEventListener('scroll', markScroll, { capture: true, passive: true });

    return () => document.removeEventListener('scroll', markScroll, true);
  }, [browseAll]);

  useEffect(() => {
    const sentinel = publishedSentinelRef.current;

    if (
      !browseAll ||
      !sentinel ||
      !publishedMore ||
      !shopScrollSeen ||
      publishedLoading ||
      !rows.length ||
      error ||
      !('IntersectionObserver' in window)
    ) {
      return;
    }

    // Observe the actual scrollable parent of the sentinel, rather than
    // choosing a root using stale initial scroll measurements.
    let root: HTMLElement | null = sentinel.parentElement;
    while (root) {
      const overflow = window.getComputedStyle(root).overflowY;

      if (
        (overflow === 'auto' || overflow === 'scroll') &&
        root.scrollHeight > root.clientHeight + 1
      ) {
        break;
      }
      root = root.parentElement;
    }

    const activeRoot = root;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || publishedPagingRef.current) {
          return;
        }
        // Read live scroll metrics at intersection time.
        const metrics = activeRoot
          ? {
              scrollTop: activeRoot.scrollTop,
              scrollHeight: activeRoot.scrollHeight,
              clientHeight: activeRoot.clientHeight,
            }
          : {
              scrollTop: window.scrollY || document.scrollingElement?.scrollTop || 0,
              scrollHeight:
                document.scrollingElement?.scrollHeight || document.documentElement.scrollHeight,
              clientHeight: window.innerHeight,
            };

        if (
          !canAutoPageCollective({
            visibleCount: rows.length,
            ...metrics,
            page: publishedPage,
            previousAutoRequest: lastShopAutoRef.current,
          })
        ) {
          return;
        }
        lastShopAutoRef.current = { page: publishedPage, visibleCount: rows.length };
        void loadPublished(publishedPage + 1, true);
      },
      { root: activeRoot, rootMargin: '160px 0px' }
    );
    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [
    browseAll,
    publishedMore,
    shopScrollSeen,
    publishedLoading,
    rows.length,
    publishedPage,
    error,
    loadPublished,
  ]);

  const getProfile = useCallback(
    async (username: string) => {
      if (profiles[username]) {
        return profiles[username];
      }
      const profile = await readPublicProfile(username);
      setProfiles((current) => ({ ...current, [username]: profile }));

      return profile;
    },
    [profiles]
  );

  const openItem = async (row: (typeof rows)[number]) => {
    const requestId = ++activeOpenRequest.current;
    setSelectedPostKey(row.key);
    setExpandedItem(false);
    setItemToOpen(null);
    setOpening(row.key);
    setError('');
    try {
      // docs/fiza-direct-item-navigation-v1.md: preload the sheet while both public reads run.
      void loadCommerceItemSheet().catch(() => undefined);
      const [profile, response] = await readCollectiveItemSources(
        row.username,
        row.itemId,
        row.type,
        getProfile
      );
      const raw = response.data;
      const normalized = normalizeCustomerCommerceDetail(
        { id: row.itemId, name: row.name, type: row.type },
        raw,
        row.type
      );

      if (requestId === activeOpenRequest.current) {
        setItemToOpen({
          item: { ...normalized, currency: profile.info.currency || row.currency || '' },
          profile,
        });
      }
    } catch (reason: any) {
      if (requestId === activeOpenRequest.current) {
        setError(reason?.message || 'Unable to open the actual Darzee item');
      }
    } finally {
      if (requestId === activeOpenRequest.current) {
        setOpening('');
      }
    }
  };

  const closeItem = () => {
    activeOpenRequest.current++;
    setSelectedPostKey(null);
    setItemToOpen(null);
    setExpandedItem(false);
    setOpening('');
  };

  // docs/fiza-saved-hub-redesign-qa-v1.md: only confirmed mutations update Saved.
  const toggle = async (post: PublishedCatalogPost, action: 'liked' | 'saved') => {
    const current = engagement[post.id] || {
      liked: Boolean(post.likeByCurrentUser),
      saved: Boolean(post.addedToFav),
      likes: Number(post.likeCount || 0),
      saves: Number(post.favCount || 0),
    };
    const wanted = !current[action];
    const path =
      action === 'liked'
        ? wanted
          ? 'like_feed'
          : 'unlike_feed'
        : wanted
          ? 'add_to_fav'
          : 'remove_from_fav';
    setEngagement((all) => ({
      ...all,
      [post.id]: {
        ...current,
        [action]: wanted,
        ...(action === 'liked'
          ? { likes: Math.max(0, current.likes + (wanted ? 1 : -1)) }
          : { saves: Math.max(0, current.saves + (wanted ? 1 : -1)) }),
      },
    }));
    try {
      const response = await api.putRequest(
        `fiza/collective/${path}?elementId=${post.id}`,
        {},
        false
      );

      if (response?.status === false) {
        throw new Error(response?.message || 'Action unavailable');
      }

      if (action === 'saved') {
        window.dispatchEvent(
          new CustomEvent('fiza:favorites-changed', {
            detail: { kind: 'post', id: post.id, saved: wanted },
          })
        );
      }
    } catch {
      setEngagement((all) => ({ ...all, [post.id]: current }));
      setFeedback('Sign in to Fiza to interact with this post.');
    }
  };

  const sharePost = async (post: PublishedCatalogPost) => {
    try {
      const response = await api.postRequest('collective_link_share/generate', {
        imageId: post.id,
        parameters: ['collective'],
      });
      const url = String(response?.data?.link || '');

      if (!url) {
        throw new Error('Share link unavailable');
      }

      if (navigator.share) {
        await navigator.share({ title: post.name, url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setFeedback('Collective post link copied');
      } else {
        setFeedback(url);
      }
    } catch {
      setFeedback('Unable to share this post yet.');
    }
  };

  const selected = rows.find((row) => row.key === selectedPostKey) || null;
  const selectedSocial =
    selected?.post &&
    (engagement[selected.post.id] || {
      liked: Boolean(selected.post.likeByCurrentUser),
      saved: Boolean(selected.post.addedToFav),
      likes: Number(selected.post.likeCount || 0),
      saves: Number(selected.post.favCount || 0),
    });

  return (
    <section className="space-y-4 px-2 py-3 md:px-0" aria-label="Darzee shoppable Collective posts">
      {browseAll && (
        <div className="rounded-2xl border border-[#E8E1EB] bg-white p-3">
          <h2 className="text-sm font-extrabold text-[#2B2030]">Shop Collective</h2>
          <p className="mt-1 text-xs leading-5 text-[#817786]">
            Real products and services from Darzee businesses. Options and measurements are
            optional. Prices and checkout availability come from the business.
          </p>
          <label
            htmlFor="fiza-collective-shop-search"
            className="mt-3 block text-xs font-bold text-[#554456]"
          >
            Search all published Shop items
          </label>
          <input
            id="fiza-collective-shop-search"
            type="search"
            value={shopSearchInput}
            onChange={(event) => setShopSearchInput(event.target.value)}
            placeholder="Search products and services"
            className="mt-1 w-full rounded-xl border border-[#E2DAE8] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#86577C]"
          />
          {SHOP_ADVANCED_FILTERS_ENABLED && (
            <>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <label className="text-xs font-bold text-[#554456]">
                  Item type
                  <select
                    value={shopItemType}
                    onChange={(event) =>
                      setShopItemType(event.target.value as 'all' | 'product' | 'service')
                    }
                    className="mt-1 w-full rounded-xl border border-[#E2DAE8] bg-white px-2 py-2.5 text-sm"
                  >
                    <option value="all">Products & services</option>
                    <option value="product">Products</option>
                    <option value="service">Services</option>
                  </select>
                </label>
                <label className="text-xs font-bold text-[#554456]">
                  Currency
                  <select
                    value={shopCurrency}
                    onChange={(event) => setShopCurrency(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#E2DAE8] bg-white px-2 py-2.5 text-sm"
                  >
                    <option value="">All currencies</option>
                    {['INR', 'USD', 'MYR', 'EUR', 'GBP', 'AED', 'AUD', 'CAD'].map((code) => (
                      <option key={code} value={code}>
                        {code}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-bold text-[#554456]">
                  Minimum price
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={shopMinPrice}
                    onChange={(event) => setShopMinPrice(event.target.value)}
                    disabled={!shopCurrency}
                    placeholder="Min"
                    className="mt-1 w-full rounded-xl border border-[#E2DAE8] bg-white px-2 py-2.5 text-sm disabled:opacity-40"
                  />
                </label>
                <label className="text-xs font-bold text-[#554456]">
                  Maximum price
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={shopMaxPrice}
                    onChange={(event) => setShopMaxPrice(event.target.value)}
                    disabled={!shopCurrency}
                    placeholder="Max"
                    className="mt-1 w-full rounded-xl border border-[#E2DAE8] bg-white px-2 py-2.5 text-sm disabled:opacity-40"
                  />
                </label>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <label className="text-xs font-bold text-[#554456]">
                  Sort by{' '}
                  <select
                    value={shopSort}
                    onChange={(event) => setShopSort(event.target.value as typeof shopSort)}
                    className="rounded-xl border border-[#E2DAE8] bg-white px-2 py-2 text-sm"
                  >
                    <option value="latest">Newest</option>
                    <option value="popular">Popular</option>
                    <option value="price_low" disabled={!shopCurrency}>
                      Price: low to high
                    </option>
                    <option value="price_high" disabled={!shopCurrency}>
                      Price: high to low
                    </option>
                  </select>
                </label>
                <button
                  type="button"
                  className="text-xs font-bold text-[#5F3055] underline"
                  onClick={() => {
                    setShopItemType('all');
                    setShopCurrency('');
                    setShopMinPrice('');
                    setShopMaxPrice('');
                    setShopSort('latest');
                    setShopSearchInput('');
                  }}
                >
                  Clear all filters
                </button>
              </div>
              {(invalidPriceRange || priceNeedsCurrency) && (
                <p role="alert" className="mt-2 text-xs text-[#A34456]">
                  {invalidPriceRange
                    ? 'Minimum price cannot exceed maximum price.'
                    : 'Select a currency before filtering or sorting by price.'}
                </p>
              )}
              <p className="mt-2 text-[11px] text-[#817786]">
                Filters apply to all publicly published Shop items before pagination. Prices are
                compared only within the selected currency.
              </p>
            </>
          )}
          {browseAll && isLocalPreview && (
            <form
              className="mt-3 flex flex-wrap gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const username = previewInput.trim();

                if (!/^[a-zA-Z0-9_-]{1,60}$/.test(username)) {
                  setError('Enter a valid Darzee business username.');

                  return;
                }
                setError('');
                setPreviewUsername(username);
                // Preserve the selected test merchant when the local page reloads.
                const url = new URL(window.location.href);
                url.searchParams.set('collectiveShopPreview', username);
                window.history.replaceState(window.history.state, '', url.toString());

                if (username === previewUsername) {
                  void refreshPreview(1, false);
                }
              }}
            >
              <input
                value={previewInput}
                onChange={(event) => setPreviewInput(event.target.value)}
                aria-label="Darzee business username"
                placeholder="Business username"
                autoComplete="off"
                className="min-w-0 flex-1 rounded-xl border border-[#E2DAE8] px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#5F3055] px-4 py-2 text-sm font-bold text-white"
              >
                Preview real catalog
              </button>
            </form>
          )}
          {previewUsername && (
            <p className="mt-2 text-[11px] font-semibold text-[#5B5FEC]">
              Staging catalog preview · @{previewUsername} · Like, Favorite and Share require
              published post IDs
            </p>
          )}
          {browseAll && publishedUnavailable && (
            <p className="mt-2 text-xs text-[#74677B]">
              Published merchant catalog posts will appear here when available.
            </p>
          )}
          {feedback && (
            <p className="mt-2 text-xs text-[#946076]" role="status">
              {feedback}
            </p>
          )}
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#EAD5DF] bg-[#FFF7F8] p-3 text-xs text-[#963E56]"
        >
          {error}
        </div>
      )}
      {browseAll && !rows.length && (loading || publishedLoading) && (
        <div className="rounded-2xl bg-white p-5 text-center text-sm text-[#74677B]">
          Loading real Darzee products and services…
        </div>
      )}
      {browseAll && !rows.length && !loading && !publishedLoading && !error && (
        <div className="rounded-2xl border border-[#E9E1EB] bg-white p-5 text-sm text-[#74677B]">
          {isLocalPreview
            ? 'Enter a Darzee business username above and tap Preview real catalog.'
            : 'There are no published catalog posts available yet.'}
        </div>
      )}
      <div
        className={
          browseAll
            ? 'grid grid-cols-2 items-start gap-3 lg:grid-cols-3 xl:grid-cols-4'
            : 'flex flex-col gap-5'
        }
      >
        {(browseAll ? rows : rows.slice(0, 2)).map((row) => {
          const social =
            row.post &&
            (engagement[row.post.id] || {
              liked: Boolean(row.post.likeByCurrentUser),
              saved: Boolean(row.post.addedToFav),
              likes: Number(row.post.likeCount || 0),
              saves: Number(row.post.favCount || 0),
            });
          // Social controls are shared with AI/Brought to Life.
          // A catalog preview without a published post ID stays read-only.
          const socialActions = (
            <CollectivePostSocialActions
              liked={Boolean(social?.liked)}
              saved={Boolean(social?.saved)}
              likeCount={social?.likes}
              savedCount={social?.saves}
              commentsCount={row.post?.commentsCount}
              onComments={() => setCommentsPostId(row.post?.id ?? null)}
              onShare={() => {
                if (row.post) {
                  void sharePost(row.post);
                }
              }}
              onLike={() => {
                if (row.post) {
                  void toggle(row.post, 'liked');
                }
              }}
              onSave={() => {
                if (row.post) {
                  void toggle(row.post, 'saved');
                }
              }}
              commentsDisabled={!row.post && !isLocalPreview}
              shareDisabled={!row.post}
              likeDisabled={!row.post}
              saveDisabled={!row.post}
            />
          );

          return (
            <article
              key={row.key}
              className={
                browseAll
                  ? 'min-w-0 overflow-hidden rounded-2xl border border-[#E6DEE9] bg-white shadow-sm'
                  : `${collectiveFeedCardWidth} overflow-hidden rounded-[28px] border border-[#E6DEE9] bg-white p-3 shadow-sm md:p-5`
              }
            >
              {browseAll && (
                <header className="flex items-center gap-3 px-4 py-3 md:px-1">
                  <button
                    type="button"
                    disabled={!onOpenBusiness}
                    onClick={() => onOpenBusiness?.(row.username)}
                    aria-label={`View ${row.merchantName} business profile`}
                    className="flex min-w-0 items-center gap-2.5 text-left disabled:cursor-default"
                  >
                    <span className="relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-[#F2EAF3] text-[#5F3055]">
                      <FaStore size={15} aria-hidden="true" />
                      {row.merchantLogoUrl && /^https:\/\//i.test(row.merchantLogoUrl) && (
                        <img
                          src={row.merchantLogoUrl}
                          alt=""
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.style.display = 'none';
                          }}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      )}
                    </span>
                    <span className="min-w-0">
                      <strong className="block truncate text-sm text-[#332338]">
                        {row.merchantName}
                      </strong>
                      {row.darzeePreferred && <DarzeePreferredBadge compact />}
                      <span className="block text-[11px] text-[#8D7F8E]">
                        {row.type === 'service' ? 'Made-to-order service' : 'Merchant product'}
                      </span>
                    </span>
                  </button>
                </header>
              )}

              <button
                type="button"
                onClick={() => void openItem(row)}
                aria-label={`View Collective details for ${row.name}`}
                className={
                  browseAll
                    ? 'relative block aspect-[4/5] w-full overflow-hidden bg-[#F8F9FB]'
                    : `relative mx-auto block w-full overflow-hidden rounded-2xl bg-[#F8F9FB] ${
                        row.photos[0]
                          ? collectiveCatalogMediaHeight
                          : collectiveUnavailableMediaHeight
                      }`
                }
              >
                {row.photos[0] ? (
                  <img
                    src={row.photos[0]}
                    alt={row.name}
                    loading="lazy"
                    className="h-full w-full object-contain object-center"
                  />
                ) : (
                  <span className="grid h-full w-full place-items-center text-sm text-[#978A9C]">
                    Image unavailable
                  </span>
                )}
                {row.priceLabel && !/unavailable/i.test(row.priceLabel) && (
                  <span className="absolute right-3 top-3 max-w-[75%] truncate rounded-full bg-white/95 px-3 py-2 text-xs font-extrabold text-[#3E2843] shadow-sm">
                    {row.priceLabel}
                  </span>
                )}
              </button>

              {browseAll ? (
                <div className="space-y-2 px-3 py-3">
                  <button
                    type="button"
                    onClick={() => void openItem(row)}
                    className="block max-w-full truncate text-left text-sm font-extrabold text-[#241C2A] hover:underline"
                  >
                    {row.name}
                  </button>
                  {(() => {
                    const key = catalogRatingKey(row.username, row.type, row.itemId);
                    const summary = shopRatings[key];

                    return summary || shopRatingFallback[key] ? (
                      <PublicCommerceReviews
                        username={row.username}
                        type={row.type}
                        itemId={row.itemId}
                        compact
                        ratingSummary={summary}
                        previewImageUrl={row.photos[0]}
                        allowLocalSampleToggle={false}
                      />
                    ) : (
                      <p className="text-xs text-[#857A8A]">Loading verified rating…</p>
                    );
                  })()}
                  <div className="border-t border-[#F2EDF3] pt-2">{socialActions}</div>
                </div>
              ) : (
                <>
                  <div className="flex justify-center pt-2">
                    <span className="rounded-full bg-[#F0EEFF] px-2.5 py-0.5 text-[10px] font-bold text-[#5B5FEC]">
                      {row.type === 'service' ? 'Service' : 'Product'}
                    </span>
                  </div>
                  <CollectivePostFooter
                    title={row.name}
                    onTitleClick={() => {
                      void openItem(row);
                    }}
                    creatorName={row.merchantName}
                    creatorAvatarUrl={row.merchantLogoUrl}
                    creatorType={row.type === 'service' ? 'Merchant service' : 'Merchant product'}
                    onCreatorClick={onOpenBusiness ? () => onOpenBusiness(row.username) : undefined}
                    socialActions={socialActions}
                    reviews={
                      <PublicCommerceReviews
                        username={row.username}
                        type={row.type}
                        itemId={row.itemId}
                        compact
                        previewImageUrl={row.photos[0]}
                        allowLocalSampleToggle={false}
                      />
                    }
                  />
                </>
              )}
            </article>
          );
        })}
      </div>
      {browseAll && publishedMore && (
        <div ref={publishedSentinelRef} className="my-4 text-center">
          <button
            type="button"
            onClick={() => void loadPublished(publishedPage + 1, true)}
            disabled={publishedLoading || invalidPriceRange || priceNeedsCurrency}
            className="rounded-xl border border-[#DED5E0] bg-white px-5 py-3 text-sm font-bold text-[#5F3055] disabled:opacity-50"
          >
            {publishedLoading ? 'Loading more items…' : 'Load more Shop items'}
          </button>
        </div>
      )}
      {browseAll && publishedLoading && publishedPage > 0 && (
        <p className="py-4 text-center text-xs text-[#817786]">Loading more Shop posts…</p>
      )}
      {browseAll && error && (
        <button
          type="button"
          onClick={() =>
            void loadPublished(publishedPage + (publishedPage > 0 ? 1 : 0), publishedPage > 0)
          }
          className="mx-auto block rounded-xl border border-[#DED5E0] px-4 py-2 text-xs font-bold text-[#5F3055]"
        >
          Retry Shop feed
        </button>
      )}
      {previewUsername && more && (
        <button
          type="button"
          disabled={loading}
          onClick={() => void refreshPreview(page + 1, true)}
          className="mx-auto flex items-center gap-2 rounded-2xl border border-[#E2D8E7] bg-white px-5 py-3 text-sm font-bold text-[#5F3055] disabled:opacity-50"
        >
          <FaSyncAlt className={loading ? 'animate-spin' : ''} />
          {loading ? 'Loading…' : 'Load more from this business'}
        </button>
      )}
      {selected && !itemToOpen && (
        <div className="fixed inset-0 z-[280] flex items-end justify-center bg-black/40 md:items-center md:p-6">
          <section
            role="dialog"
            aria-modal="true"
            aria-label={selected.name}
            className="flex min-h-[220px] w-full flex-col gap-4 rounded-t-[30px] bg-white p-5 shadow-2xl md:max-w-[600px] md:rounded-[30px]"
          >
            <div className="flex items-center justify-between gap-3">
              <strong className="text-lg text-[#25223A]">{selected.name}</strong>
              <button
                type="button"
                onClick={closeItem}
                aria-label="Close item"
                className="grid h-10 w-10 place-items-center rounded-full bg-[#F5F2F6]"
              >
                ×
              </button>
            </div>
            {opening === selected.key ? (
              <p role="status" className="text-sm text-[#81788A]">
                Loading real Darzee item options and prices…
              </p>
            ) : (
              <>
                <p role="alert" className="text-sm text-[#9A4353]">
                  {error || 'Unable to open this item.'}
                </p>
                <button
                  type="button"
                  onClick={() => void openItem(selected)}
                  className="rounded-xl bg-[#5F3055] px-4 py-3 text-sm font-bold text-white"
                >
                  Retry loading item
                </button>
              </>
            )}
          </section>
        </div>
      )}
      {selected && itemToOpen && (
        <React.Suspense
          fallback={
            <div className="fixed inset-0 z-[280] grid place-items-end bg-black/40">
              <div className="w-full rounded-t-3xl bg-white p-5 text-sm">
                Preparing item options…
              </div>
            </div>
          }
        >
          <CommerceItemSheet
            item={itemToOpen.item}
            businessName={itemToOpen.profile.name}
            previewEnabled={false}
            presentation="collective"
            expanded={expandedItem}
            onExpand={() => setExpandedItem(true)}
            onCollapse={() => setExpandedItem(false)}
            socialActions={
              <div className="space-y-3">
                <PublicCommerceReviews
                  username={selected.username}
                  type={selected.type}
                  itemId={selected.itemId}
                  previewImageUrl={selected.photos[0]}
                />
                <div className="flex items-center justify-around gap-3 py-1 text-xs text-[#6E5D75]">
                  <button
                    type="button"
                    disabled={!selected.post}
                    onClick={() => selected.post && void toggle(selected.post, 'liked')}
                    aria-label={selectedSocial?.liked ? 'Unlike post' : 'Like post'}
                    className="flex items-center gap-2 disabled:opacity-35"
                  >
                    <img
                      src={selectedSocial?.liked ? like : notlike}
                      alt=""
                      className="h-5 w-auto"
                    />
                    Like {selectedSocial?.likes ?? ''}
                  </button>
                  <button
                    type="button"
                    disabled={!selected.post}
                    onClick={() => selected.post && void toggle(selected.post, 'saved')}
                    aria-label={
                      selectedSocial?.saved ? 'Remove from favorites' : 'Save to favorites'
                    }
                    className="flex items-center gap-2 disabled:opacity-35"
                  >
                    <img
                      src={selectedSocial?.saved ? favorite : notfavorite}
                      alt=""
                      className="h-5 w-auto"
                    />
                    Favorite
                  </button>
                  <button
                    type="button"
                    disabled={!selected.post && !isLocalPreview}
                    onClick={() => setCommentsPostId(selected.post?.id ?? null)}
                    className="text-xs font-bold text-[#5F3055] disabled:opacity-35"
                  >
                    Comments
                  </button>
                  <button
                    type="button"
                    disabled={!selected.post}
                    onClick={() => selected.post && void sharePost(selected.post)}
                    aria-label="Share Collective item"
                    className="flex items-center gap-2 disabled:opacity-35"
                  >
                    <img src={what} alt="" className="h-5 w-auto" /> Share
                  </button>
                </div>
              </div>
            }
            merchant={{
              boutiqueId: itemToOpen.profile.info.boutiqueId,
              portfolioId: itemToOpen.profile.info.portfolioId,
              username: itemToOpen.profile.info.username,
              customerSafe:
                itemToOpen.profile.info.customerSafe && itemToOpen.profile.info.commerceEnabled,
            }}
            onClose={closeItem}
          />
        </React.Suspense>
      )}
      <CollectiveCommentsSheet postId={commentsPostId} onClose={() => setCommentsPostId(null)} />
    </section>
  );
}
