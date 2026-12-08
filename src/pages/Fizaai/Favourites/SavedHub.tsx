import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../../utils/apiRequest';
import { currentCartOwner } from '../../../features/commerce/checkout/checkoutOwner';
import { isImageReady, markImageReady, warmImages } from '../../../features/fiza-data/imagePreload';
import { useImageBatchReady } from '../../../features/fiza-media/useImageBatchReady';
import GlassMediaLoader from '../../../features/fiza-media/GlassMediaLoader';
import { useRestoreScrollPosition } from '../../../features/navigation/useRestoreScrollPosition';
import { resolvePublishedPreviewUrl } from '../publicPreviewUrl';
import { resolvePublicPortfolioCdnUrl } from '../publicPortfolioCdn';
import { publicBusinessProfileSrc } from '../publicBusinessProfileCdn';
import type { Portfolio } from '../Lookbook';
import type { CollectiveItem } from '../CollectiveCard';
import TrustedBusinessBadge from '../../../features/fiza-business/TrustedBusinessBadge';
import { isTrustedBusiness } from '../../../features/fiza-business/trustedBusiness';
import SavedVerifiedReviewFavorites from '../../../features/commerce/collective/SavedVerifiedReviewFavorites';
import {
  matchesSavedSearch,
  partitionSavedPosts,
  savedPageHasMore,
  savedPostName,
  SAVED_TABS,
  shouldAutoPageSaved,
  type SavedTab,
} from './savedContent';

const SavedCatalogItemSheet = lazy(() => import('./SavedCatalogItemSheet'));
const BUSINESS_PAGE_SIZE = 24;

function savedImageUrl(item: CollectiveItem, large = false) {
  const apiBase = process.env.REACT_APP_BASE_API_URL || '';
  const first = large ? item.displayUrls?.[0] : item.thumbnailUrls?.[0];
  const alternative = large ? item.thumbnailUrls?.[0] : item.displayUrls?.[0];

  return (
    resolvePublishedPreviewUrl(first, apiBase) ||
    resolvePublishedPreviewUrl(alternative, apiBase) ||
    resolvePublicPortfolioCdnUrl(item.images?.[0] || '') ||
    item.images?.[0] ||
    ''
  );
}

function SavedImage({
  src,
  fallbackSrc,
  reveal = true,
  eager = false,
  contain = false,
  className = '',
}: {
  src: string;
  fallbackSrc?: string;
  reveal?: boolean;
  eager?: boolean;
  contain?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const active = failed && fallbackSrc ? fallbackSrc : src;
  const [ready, setReady] = useState(() => isImageReady(active));

  useEffect(() => {
    setFailed(false);
    setUnavailable(false);
    setReady(isImageReady(src));
  }, [src]);

  return (
    <div className={`relative overflow-hidden bg-[#F1ECF2] ${className}`}>
      {!ready && !unavailable && <GlassMediaLoader />}
      {active && !unavailable ? (
        <img
          src={active}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          className={`h-full w-full ${
            contain ? 'object-contain' : 'object-cover'
          } transition-opacity duration-300 ${ready && reveal ? 'opacity-100' : 'opacity-0'}`}
          onLoad={() => {
            markImageReady(active);
            setReady(true);
          }}
          onError={() => {
            if (!failed && fallbackSrc && fallbackSrc !== active) {
              console.warn('FIZA_SAVED_IMAGE_FALLBACK');
              setFailed(true);
            } else {
              // docs/fiza-saved-hub-redesign-qa-v1.md: never leave a broken image spinning.
              console.warn('FIZA_SAVED_IMAGE_UNAVAILABLE');
              setUnavailable(true);
            }
            setReady(false);
          }}
        />
      ) : (
        <div className="grid h-full w-full place-items-center text-xs text-[#807585]">No image</div>
      )}
    </div>
  );
}

type Props = {
  data: CollectiveItem[];
  loading: boolean;
  onLoadMore?: () => void;
  onRefresh?: () => void | Promise<void>;
  onNavigationVisibilityChange?: (visible: boolean) => void;
  onOpenDesigner?: (portfolio: Portfolio) => void;
  savedScrollTop?: number;
  onScrollTopChange?: (scrollTop: number) => void;
  savedActiveTab?: SavedTab;
  onActiveTabChange?: (tab: SavedTab) => void;
  pageInfo?: {
    currentPage: number;
    totalPages: number;
    lastPage: boolean;
    totalItems: number;
  };
};

/**
 * docs/fiza-saved-hub-redesign-qa-v1.md
 * Typed saved records: Collective designs/catalog posts, verified reviews,
 * and business favorites have separate data sources and never share IDs.
 */
export default function SavedHub({
  data,
  loading,
  onLoadMore,
  onRefresh,
  onNavigationVisibilityChange,
  onOpenDesigner,
  savedScrollTop = 0,
  onScrollTopChange,
  savedActiveTab = 'all',
  onActiveTabChange,
  pageInfo,
}: Props) {
  const [activeTab, setActiveTab] = useState<SavedTab>(savedActiveTab);
  const [search, setSearch] = useState('');
  const [businesses, setBusinesses] = useState<Portfolio[]>([]);
  const [businessesLoaded, setBusinessesLoaded] = useState(false);
  const [loadingBusinesses, setLoadingBusinesses] = useState(false);
  const [businessError, setBusinessError] = useState('');
  const [businessPage, setBusinessPage] = useState(0);
  const [businessMore, setBusinessMore] = useState(false);
  const [hiddenPostIds, setHiddenPostIds] = useState<Set<number>>(new Set());
  const [hiddenBusinessIds, setHiddenBusinessIds] = useState<Set<number>>(new Set());
  const [removingKey, setRemovingKey] = useState('');
  const [feedback, setFeedback] = useState('');
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [selectedShop, setSelectedShop] = useState<CollectiveItem | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const tabScrollRef = useRef<Record<SavedTab, number>>({
    all: 0,
    designs: 0,
    shop: 0,
    reviews: 0,
    businesses: 0,
  });
  const pagingSentRef = useRef(-1);
  const businessPagingRef = useRef(false);
  const touchXRef = useRef<number | null>(null);

  const collections = useMemo(
    () => partitionSavedPosts(data.filter((row) => !hiddenPostIds.has(row.id))),
    [data, hiddenPostIds]
  );
  const designs = collections.designs;
  const shop = collections.shop;
  const displayedDesigns = useMemo(
    () => designs.filter((row) => activeTab !== 'designs' || matchesSavedSearch(row, search)),
    [designs, activeTab, search]
  );
  const displayedShop = useMemo(
    () => shop.filter((row) => activeTab !== 'shop' || matchesSavedSearch(row, search)),
    [shop, activeTab, search]
  );
  const displayedBusinesses = useMemo(() => {
    const q = activeTab === 'businesses' ? search.trim().toLowerCase() : '';

    return businesses.filter(
      (row) =>
        !hiddenBusinessIds.has(row.id) &&
        (!q ||
          [row.tailorName, row.userName, row.city, row.country, row.about].some((field) =>
            String(field || '')
              .toLowerCase()
              .includes(q)
          ))
    );
  }, [businesses, hiddenBusinessIds, activeTab, search]);

  const initialMedia = useMemo(() => {
    const rows =
      activeTab === 'shop' ? displayedShop : activeTab === 'designs' ? displayedDesigns : designs;

    return rows
      .slice(0, 6)
      .map((row) => savedImageUrl(row))
      .filter(Boolean);
  }, [activeTab, displayedShop, displayedDesigns, designs]);
  const initialReady = useImageBatchReady(initialMedia, {
    concurrency: 4,
    timeoutMs: 1400,
    minimumMs: 180,
  });

  useEffect(() => {
    const more = activeTab === 'shop' ? displayedShop : displayedDesigns;

    return warmImages(
      more
        .slice(6, 10)
        .map((item) => savedImageUrl(item))
        .filter(Boolean),
      {
        concurrency: 3,
        delayMs: 100,
      }
    );
  }, [activeTab, displayedDesigns, displayedShop]);

  useRestoreScrollPosition({
    scrollRef: listRef,
    savedScrollTop,
    onScrollTopChange,
    contentKey: 'saved-hub',
  });

  const changeTab = useCallback(
    (tab: SavedTab) => {
      if (tab === activeTab) {
        return;
      }
      tabScrollRef.current[activeTab] = listRef.current?.scrollTop || 0;
      setActiveTab(tab);
      setSearch('');
      setFeedback('');
      setViewerIndex(null);
      setSelectedShop(null);
      onActiveTabChange?.(tab);
      window.requestAnimationFrame(() => {
        if (listRef.current) {
          listRef.current.scrollTop = tabScrollRef.current[tab] || 0;
        }
      });
    },
    [activeTab, onActiveTabChange]
  );

  const loadBusinesses = useCallback(async (page = 0, append = false) => {
    if (businessPagingRef.current) {
      return;
    }
    businessPagingRef.current = true;
    setLoadingBusinesses(true);
    setBusinessError('');
    const requestedOwner = currentCartOwner();
    try {
      const response = await api.getRequest(
        `portfolio/fav-list?pageNo=${page}&pageSize=${BUSINESS_PAGE_SIZE}`,
        {},
        { silent: true }
      );

      if (!response?.status || !Array.isArray(response?.data?.content)) {
        throw new Error('Unable to load saved businesses.');
      }

      if (requestedOwner !== currentCartOwner()) {
        return;
      }
      const payload = response.data;
      const content = payload.content as Portfolio[];
      setBusinesses((previous) => {
        const rows = append ? [...previous, ...content] : content;

        return Array.from(new Map(rows.map((row) => [row.id, row])).values());
      });
      setBusinessPage(page);
      setBusinessMore(savedPageHasMore(payload, page));
      setBusinessesLoaded(true);
      console.debug('FIZA_SAVED_BUSINESSES_PAGE', { page, count: content.length });
    } catch {
      setBusinessError('Unable to load your saved businesses. Please retry.');

      if (!append) {
        setBusinessesLoaded(true);
      }
      console.warn('FIZA_SAVED_BUSINESSES_ERROR', { page });
    } finally {
      businessPagingRef.current = false;
      setLoadingBusinesses(false);
    }
  }, []);

  useEffect(() => {
    if ((activeTab === 'all' || activeTab === 'businesses') && !businessesLoaded) {
      void loadBusinesses();
    }
  }, [activeTab, businessesLoaded, loadBusinesses]);

  useEffect(() => {
    const changed = (event: Event) => {
      const detail = (
        event as CustomEvent<{
          kind?: 'post' | 'business';
          id?: number;
          saved?: boolean;
        }>
      ).detail;

      if (!detail) {
        return;
      }

      if (detail.kind === 'post' && detail.saved) {
        setHiddenPostIds((previous) => {
          const next = new Set(previous);
          next.delete(Number(detail.id));

          return next;
        });
      }

      if (detail.kind === 'business') {
        setHiddenBusinessIds(new Set());
        void loadBusinesses(0, false);
      }
    };
    window.addEventListener('fiza:favorites-changed', changed);

    return () => window.removeEventListener('fiza:favorites-changed', changed);
  }, [loadBusinesses]);

  const visibleCount =
    activeTab === 'all'
      ? Math.min(designs.length, shop.length)
      : activeTab === 'shop'
        ? displayedShop.length
        : displayedDesigns.length;
  const page = pageInfo?.currentPage ?? 0;

  useEffect(() => {
    pagingSentRef.current = -1;
  }, [activeTab, search]);

  useEffect(() => {
    if (
      !onLoadMore ||
      !pageInfo ||
      !shouldAutoPageSaved(activeTab, visibleCount, page, pageInfo.lastPage, loading) ||
      pagingSentRef.current === page
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      pagingSentRef.current = page;
      console.debug('FIZA_SAVED_POST_PAGE', { page, tab: activeTab });
      onLoadMore();
    }, 250);

    return () => window.clearTimeout(timer);
  }, [onLoadMore, activeTab, visibleCount, page, pageInfo?.lastPage, loading]);

  const loadNext = () => {
    if (
      !onLoadMore ||
      !pageInfo ||
      pageInfo.lastPage ||
      loading ||
      pagingSentRef.current === page
    ) {
      return;
    }
    pagingSentRef.current = page;
    onLoadMore();
  };

  const onScroll = () => {
    if (!listRef.current) {
      return;
    }
    const el = listRef.current;
    tabScrollRef.current[activeTab] = el.scrollTop;
    onScrollTopChange?.(el.scrollTop);

    const nearEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 550;

    if (nearEnd && (activeTab === 'designs' || activeTab === 'shop')) {
      loadNext();
    }

    if (nearEnd && activeTab === 'businesses' && businessMore && !loadingBusinesses) {
      void loadBusinesses(businessPage + 1, true);
    }
  };

  const removePost = async (itemId: number) => {
    if (removingKey) {
      return;
    }
    setRemovingKey(`post:${itemId}`);
    setFeedback('');
    setHiddenPostIds((previous) => new Set(previous).add(itemId));
    const previousViewer = viewerIndex;
    setViewerIndex(null);
    onNavigationVisibilityChange?.(true);

    try {
      const response = await api.putRequest(
        `fiza/collective/remove_from_fav?elementId=${itemId}`,
        {},
        false
      );

      if (!response?.status) {
        throw new Error('Could not remove saved item.');
      }
      window.dispatchEvent(
        new CustomEvent('fiza:favorites-changed', {
          detail: { kind: 'post', id: itemId, saved: false },
        })
      );
    } catch {
      setHiddenPostIds((previous) => {
        const next = new Set(previous);
        next.delete(itemId);

        return next;
      });
      setViewerIndex(previousViewer);
      setFeedback('Unable to remove this saved item. Please try again.');
    } finally {
      setRemovingKey('');
    }
  };

  const removeBusiness = async (business: Portfolio) => {
    if (removingKey) {
      return;
    }
    const id = Number(business.id);
    setRemovingKey(`business:${id}`);
    setFeedback('');
    setHiddenBusinessIds((previous) => new Set(previous).add(id));
    try {
      const response = await api.putRequest(
        `portfolio/remove-from-fav?portfolioId=${id}`,
        {},
        false
      );

      if (!response?.status) {
        throw new Error('Could not remove saved business.');
      }
      window.dispatchEvent(
        new CustomEvent('fiza:favorites-changed', {
          detail: { kind: 'business', id, saved: false },
        })
      );
    } catch {
      setHiddenBusinessIds((previous) => {
        const next = new Set(previous);
        next.delete(id);

        return next;
      });
      setFeedback('Unable to remove this business. Please try again.');
    } finally {
      setRemovingKey('');
    }
  };

  const viewerItem = viewerIndex === null ? null : displayedDesigns[viewerIndex] || null;
  const moveViewer = useCallback(
    (direction: number) => {
      if (!displayedDesigns.length) {
        return;
      }
      setViewerIndex((current) =>
        current === null
          ? null
          : (current + direction + displayedDesigns.length) % displayedDesigns.length
      );
    },
    [displayedDesigns.length]
  );

  useEffect(() => {
    if (viewerIndex === null) {
      return;
    }
    const keys = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setViewerIndex(null);
        onNavigationVisibilityChange?.(true);
      }

      if (event.key === 'ArrowLeft') {
        moveViewer(-1);
      }

      if (event.key === 'ArrowRight') {
        moveViewer(1);
      }
    };
    window.addEventListener('keydown', keys);

    return () => window.removeEventListener('keydown', keys);
  }, [viewerIndex, moveViewer, onNavigationVisibilityChange]);

  const openPost = (item: CollectiveItem, kind: 'designs' | 'shop') => {
    if (kind === 'shop') {
      setSelectedShop(item);

      return;
    }
    const index = displayedDesigns.findIndex((row) => row.id === item.id);

    if (index < 0) {
      return;
    }
    setViewerIndex(index);
    onNavigationVisibilityChange?.(false);
  };

  const postCard = (item: CollectiveItem, index: number, kind: 'designs' | 'shop') => (
    <div
      key={item.id}
      className="relative min-w-0 overflow-hidden rounded-[18px] border border-[#E8E1EA] bg-white shadow-[0_5px_18px_rgba(46,25,51,0.045)]"
    >
      <button
        type="button"
        onClick={() => openPost(item, kind)}
        aria-label={`Open ${savedPostName(item)}`}
        className="block w-full text-left"
      >
        <SavedImage
          src={savedImageUrl(item)}
          fallbackSrc={item.images?.[0]}
          reveal={index >= 6 || initialReady}
          eager={index < 6}
          className="aspect-[4/5] w-full"
        />
        <div className="min-w-0 px-3 py-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#916C8E]">
            {kind === 'shop'
              ? item.postKind === 'CATALOG_SERVICE'
                ? 'Service'
                : 'Product'
              : item.designSource === 'BUSINESS'
                ? 'Business design'
                : 'AI design'}
          </span>
          <p className="mt-0.5 truncate text-sm font-extrabold text-[#241C27]">
            {savedPostName(item)}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[#817684]">
            {item.userInfo?.fullName ||
              item.portfolioUserName ||
              (kind === 'shop' ? 'Darzee business' : 'Fiza AI')}
          </p>
          {kind === 'shop' && item.catalogPrice != null && item.catalogCurrency && (
            <p className="mt-1 text-xs font-bold text-[#5F3055]">
              {item.catalogCurrency} {Number(item.catalogPrice).toLocaleString()}
            </p>
          )}
        </div>
      </button>
      <button
        type="button"
        title="Remove from Saved"
        aria-label={`Remove ${savedPostName(item)} from Saved`}
        disabled={Boolean(removingKey)}
        onClick={() => void removePost(item.id)}
        className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-[#A43E76] shadow-sm disabled:opacity-50"
      >
        <span aria-hidden>♥</span>
      </button>
    </div>
  );

  const renderPosts = (items: CollectiveItem[], kind: 'designs' | 'shop') => (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {items.map((item, index) => postCard(item, index, kind))}
    </div>
  );

  const renderBusinesses = (rows: Portfolio[]) => (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {rows.map((business, index) => (
        <div
          key={business.id}
          className="relative flex min-w-0 items-center rounded-[18px] border border-[#E8E1EA] bg-white p-3 pr-12 shadow-[0_5px_18px_rgba(46,25,51,0.045)]"
        >
          <button
            type="button"
            onClick={() => onOpenDesigner?.(business)}
            className="flex min-w-0 flex-1 items-center gap-3 text-left"
            aria-label={`Open ${business.tailorName || business.userName}`}
          >
            <SavedImage
              src={publicBusinessProfileSrc(
                business.profilePictureCdnUrl,
                business.profilePictureUrl
              )}
              fallbackSrc={business.profilePictureUrl || ''}
              reveal={index >= 6 || initialReady}
              eager={index < 6}
              className="h-14 w-14 shrink-0 rounded-2xl"
            />
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="truncate text-sm font-extrabold text-[#241C27]">
                  {business.tailorName || business.userName}
                </span>
                {isTrustedBusiness(business) && <TrustedBusinessBadge size={13} />}
              </span>
              <span className="mt-1 block truncate text-[11px] text-[#807585]">
                {[business.city, business.country].filter(Boolean).join(', ') ||
                  `@${business.userName}`}
              </span>
            </span>
          </button>
          <button
            type="button"
            aria-label={`Remove ${business.tailorName || business.userName} from Saved`}
            title="Remove from Saved"
            disabled={Boolean(removingKey)}
            onClick={() => void removeBusiness(business)}
            className="absolute right-2 top-3 grid h-9 w-9 place-items-center rounded-full bg-[#F9EDF5] text-[#A43E76] disabled:opacity-50"
          >
            ♥
          </button>
        </div>
      ))}
    </div>
  );

  const empty = (title: string, description: string) => (
    <div className="rounded-3xl border border-dashed border-[#E2D7E5] bg-white px-5 py-12 text-center">
      <div className="mb-2 text-3xl text-[#A778A2]">♡</div>
      <p className="text-base font-extrabold text-[#2B2230]">{title}</p>
      <p className="mt-1 text-sm text-[#867C8A]">{description}</p>
    </div>
  );

  const heading = (title: string, count: number, tab: SavedTab) => (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h3 className="text-base font-extrabold text-[#251D29]">
        {title}
        <span className="ml-2 text-xs font-normal text-[#8B808E]">
          {count > 0 ? `· ${count} loaded` : ''}
        </span>
      </h3>
      {activeTab === 'all' && (
        <button
          type="button"
          onClick={() => changeTab(tab)}
          className="text-xs font-bold text-[#75406B]"
        >
          See all
        </button>
      )}
    </div>
  );

  return (
    <div
      ref={listRef}
      onScroll={onScroll}
      className="relative max-h-[calc(100dvh-72px)] w-full overflow-y-auto overscroll-y-contain bg-[#FAF9FB] pb-24 md:pb-12"
    >
      <header className="sticky top-0 z-20 border-b border-[#E8E1EA] bg-[#FAF9FB]/95 px-4 pb-3 pt-5 backdrop-blur-xl md:px-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#221A26]">Saved</h1>
            <p className="mt-0.5 text-xs text-[#817586]">
              Your designs, shop items, reviews and businesses
            </p>
          </div>
          <div className="grid h-10 w-10 place-items-center rounded-2xl bg-[#F3E8F0] text-xl text-[#A43E76]">
            ♥
          </div>
        </div>
        <nav
          aria-label="Saved categories"
          className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]"
        >
          {SAVED_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => changeTab(tab.id)}
              aria-current={activeTab === tab.id ? 'page' : undefined}
              className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-extrabold transition ${
                activeTab === tab.id
                  ? 'bg-[#5F3055] text-white shadow-sm'
                  : 'border border-[#E5DCE6] bg-white text-[#756A7B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
        {(activeTab === 'designs' || activeTab === 'shop' || activeTab === 'businesses') && (
          <input
            type="search"
            aria-label="Search saved items"
            placeholder={
              activeTab === 'businesses'
                ? 'Search saved businesses'
                : activeTab === 'shop'
                  ? 'Search saved products and services'
                  : 'Search saved designs'
            }
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="mt-3 w-full rounded-2xl border border-[#E6DCE7] bg-white px-4 py-3 text-sm outline-none focus:border-[#8D6A86]"
          />
        )}
      </header>

      <main className="mx-auto w-full max-w-[1400px] space-y-7 px-3 py-5 md:px-6">
        {feedback && (
          <p role="alert" className="rounded-xl bg-[#FFF1F3] px-3 py-2 text-sm text-[#A23E56]">
            {feedback}
          </p>
        )}
        {activeTab === 'all' && (
          <>
            <section aria-label="Saved designs">
              {heading('Designs', designs.length, 'designs')}
              {designs.length
                ? renderPosts(designs.slice(0, 4), 'designs')
                : !loading
                  ? empty('No saved designs yet', 'Save a design from Collective to find it here.')
                  : null}
            </section>
            <section aria-label="Saved shop items">
              {heading('Shop Items', shop.length, 'shop')}
              {shop.length
                ? renderPosts(shop.slice(0, 4), 'shop')
                : !loading
                  ? empty(
                      'No saved shop items yet',
                      'Save a published product or service in Collective.'
                    )
                  : null}
            </section>
            <SavedVerifiedReviewFavorites
              previewLimit={4}
              emptyState
              onViewAll={() => changeTab('reviews')}
            />
            <section aria-label="Saved businesses">
              {heading('Businesses', displayedBusinesses.length, 'businesses')}
              {businessError && (
                <p role="alert" className="mb-3 text-sm text-[#A23E56]">
                  {businessError}
                </p>
              )}
              {displayedBusinesses.length
                ? renderBusinesses(displayedBusinesses.slice(0, 4))
                : !loadingBusinesses && businessesLoaded
                  ? empty(
                      'No saved businesses yet',
                      'Save a business from Explore to revisit it here.'
                    )
                  : null}
            </section>
          </>
        )}

        {activeTab === 'designs' && (
          <section aria-label="Saved designs">
            {heading('Designs', displayedDesigns.length, 'designs')}
            {displayedDesigns.length
              ? renderPosts(displayedDesigns, 'designs')
              : !loading
                ? empty(
                    search ? 'No matching designs' : 'No saved designs yet',
                    'Saved designs from Collective will appear here.'
                  )
                : null}
          </section>
        )}
        {activeTab === 'shop' && (
          <section aria-label="Saved shop items">
            {heading('Shop Items', displayedShop.length, 'shop')}
            {displayedShop.length
              ? renderPosts(displayedShop, 'shop')
              : !loading
                ? empty(
                    search ? 'No matching shop items' : 'No saved shop items yet',
                    'Save a product or service from a published Collective shop post.'
                  )
                : null}
          </section>
        )}
        {activeTab === 'reviews' && <SavedVerifiedReviewFavorites emptyState />}
        {activeTab === 'businesses' && (
          <section aria-label="Saved businesses">
            {heading('Businesses', displayedBusinesses.length, 'businesses')}
            {businessError && (
              <div role="alert" className="mb-3 flex items-center gap-3 text-sm text-[#A23E56]">
                {businessError}
                <button
                  type="button"
                  className="font-bold underline"
                  onClick={() => void loadBusinesses(0, false)}
                >
                  Retry
                </button>
              </div>
            )}
            {displayedBusinesses.length
              ? renderBusinesses(displayedBusinesses)
              : businessesLoaded && !loadingBusinesses && !businessError
                ? empty(
                    search ? 'No matching businesses' : 'No saved businesses yet',
                    'Businesses you save from Explore will appear here.'
                  )
                : null}
            {loadingBusinesses && (
              <p role="status" className="py-5 text-center text-sm text-[#867C8A]">
                Loading saved businesses…
              </p>
            )}
            {businessMore && !loadingBusinesses && (
              <button
                type="button"
                onClick={() => void loadBusinesses(businessPage + 1, true)}
                className="mx-auto block rounded-xl border border-[#E2D7E5] bg-white px-5 py-3 text-sm font-bold text-[#5F3055]"
              >
                Load more businesses
              </button>
            )}
          </section>
        )}

        {(activeTab === 'designs' || activeTab === 'shop' || activeTab === 'all') && loading && (
          <p role="status" className="py-5 text-center text-sm text-[#817586]">
            Loading saved items…
          </p>
        )}
        {(activeTab === 'designs' || activeTab === 'shop') &&
          pageInfo &&
          !pageInfo.lastPage &&
          !loading && (
            <button
              type="button"
              onClick={loadNext}
              className="mx-auto block rounded-xl border border-[#E2D7E5] bg-white px-5 py-3 text-sm font-bold text-[#5F3055]"
            >
              Load more saved items
            </button>
          )}
        {activeTab === 'all' && (
          <button
            type="button"
            onClick={() => void onRefresh?.()}
            className="mx-auto block text-xs font-bold text-[#755F79] underline underline-offset-4"
          >
            Refresh Saved
          </button>
        )}
      </main>

      {viewerItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Saved design gallery"
          className="fixed inset-0 z-[260] flex flex-col bg-[#18131B]/95 text-white md:p-5"
        >
          <div className="mx-auto flex h-full w-full max-w-5xl flex-col overflow-hidden md:rounded-3xl md:bg-[#251C29]">
            <div className="flex h-16 shrink-0 items-center justify-between gap-3 px-5">
              <button
                type="button"
                aria-label="Close saved design"
                onClick={() => {
                  setViewerIndex(null);
                  onNavigationVisibilityChange?.(true);
                }}
                className="rounded-full bg-white/10 px-4 py-2 text-sm font-bold"
              >
                Close
              </button>
              <span className="text-xs text-white/70">
                {(viewerIndex ?? 0) + 1} / {displayedDesigns.length}
              </span>
              <button
                type="button"
                aria-label="Remove this saved design"
                onClick={() => void removePost(viewerItem.id)}
                className="rounded-full bg-white/10 px-4 py-2 text-sm font-bold"
              >
                ♥ Remove
              </button>
            </div>
            <div
              className="relative flex min-h-0 flex-1 items-center justify-center"
              onTouchStart={(event) => {
                touchXRef.current = event.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(event) => {
                const end = event.changedTouches[0]?.clientX;

                if (end === undefined || touchXRef.current === null) {
                  return;
                }
                const delta = end - touchXRef.current;

                if (delta < -45) {
                  moveViewer(1);
                } else if (delta > 45) {
                  moveViewer(-1);
                }
                touchXRef.current = null;
              }}
            >
              <SavedImage
                src={savedImageUrl(viewerItem, true)}
                fallbackSrc={viewerItem.images?.[0]}
                reveal
                contain
                eager
                className="h-full w-full"
              />
              {displayedDesigns.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous saved design"
                    onClick={() => moveViewer(-1)}
                    className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/35 px-3 py-2 text-xl md:left-5"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    aria-label="Next saved design"
                    onClick={() => moveViewer(1)}
                    className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/35 px-3 py-2 text-xl md:right-5"
                  >
                    ›
                  </button>
                </>
              )}
            </div>
            <div className="shrink-0 px-5 py-4">
              <h3 className="truncate text-lg font-extrabold">{savedPostName(viewerItem)}</h3>
              <p className="mt-0.5 truncate text-xs text-white/65">
                {viewerItem.userInfo?.fullName || viewerItem.portfolioUserName || 'Fiza AI'}
              </p>
            </div>
          </div>
        </div>
      )}

      {selectedShop && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-[280] grid place-items-center bg-black/50 text-white">
              Opening item…
            </div>
          }
        >
          <SavedCatalogItemSheet post={selectedShop} onClose={() => setSelectedShop(null)} />
        </Suspense>
      )}
    </div>
  );
}
