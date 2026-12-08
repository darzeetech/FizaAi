import React, { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../../utils/apiRequest';
import { FIZA_CACHE_TTL, requestWithCache } from '../../../features/fiza-data';
import { isImageReady, markImageReady, warmImages } from '../../../features/fiza-data/imagePreload';
import GlassMediaLoader from '../../../features/fiza-media/GlassMediaLoader';
import { resolvePublishedPreviewUrl } from '../publicPreviewUrl';
import { resolvePublicPortfolioCdnUrl } from '../publicPortfolioCdn';
import { publicBusinessProfileSrc } from '../publicBusinessProfileCdn';
import SavedVerifiedReviewFavorites from '../../../features/commerce/collective/SavedVerifiedReviewFavorites';
import { useImageBatchReady } from '../../../features/fiza-media/useImageBatchReady';
import type { Portfolio } from '../Lookbook';
import type { CollectiveItem } from '../CollectiveCard';
import TrustedBusinessBadge from '../../../features/fiza-business/TrustedBusinessBadge';
import { isTrustedBusiness } from '../../../features/fiza-business/trustedBusiness';
import { useRestoreScrollPosition } from '../../../features/navigation/useRestoreScrollPosition';

type FavouriteItem = CollectiveItem;

/** docs/fiza-public-preview-frontend-pass-a.md: authorized public-only URLs. */
function favouriteMediaUrl(item: FavouriteItem | null | undefined, width: 480 | 960): string {
  if (!item) {
    return '';
  }

  const apiBase = process.env.REACT_APP_BASE_API_URL || '';
  const preview = width === 480 ? item.thumbnailUrls?.[0] : item.displayUrls?.[0];
  const fallbackPreview = width === 480 ? item.displayUrls?.[0] : item.thumbnailUrls?.[0];
  const original = item.images?.[0] || '';

  return (
    resolvePublishedPreviewUrl(preview, apiBase) ||
    resolvePublishedPreviewUrl(fallbackPreview, apiBase) ||
    resolvePublicPortfolioCdnUrl(original) ||
    original
  );
}

function GlassFeedImage({
  src,
  fallbackSrc,
  reveal = true,
  eager = false,
  className = '',
  imageClassName = '',
  fallback,
}: {
  src?: string | null;
  fallbackSrc?: string | null;
  reveal?: boolean;
  eager?: boolean;
  className?: string;
  imageClassName?: string;
  fallback?: React.ReactNode;
}) {
  const normalized = String(src || '').trim();
  const originalFallback = String(fallbackSrc || '').trim();
  const [failedPrimary, setFailedPrimary] = useState(false);
  const activeSrc = failedPrimary && originalFallback ? originalFallback : normalized;
  const [loaded, setLoaded] = useState(() => isImageReady(activeSrc));

  useEffect(() => {
    setFailedPrimary(false);
    setLoaded(isImageReady(normalized));
  }, [normalized, reveal]);

  if (!activeSrc) {
    return <>{fallback || null}</>;
  }

  const visible = loaded && reveal;

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {!visible && <GlassMediaLoader />}
      <img
        src={activeSrc}
        alt=""
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => {
          markImageReady(activeSrc);
          setLoaded(true);
        }}
        onError={() => {
          if (!failedPrimary && originalFallback && originalFallback !== activeSrc) {
            console.warn('[Fiza CDN] favourite preview unavailable; using original');
            setFailedPrimary(true);
          }

          setLoaded(false);
        }}
        className={`${imageClassName} transition-opacity duration-300 ease-out ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}

interface FavouritesProps {
  data: FavouriteItem[];
  loading: boolean;
  onLoadMore?: () => void;
  onRefresh?: () => void | Promise<void>;
  onNavigationVisibilityChange?: (visible: boolean) => void;
  onOpenDesigner?: (portfolio: Portfolio) => void;
  savedScrollTop?: number;
  onScrollTopChange?: (scrollTop: number) => void;
  savedActiveTab?: 'outfits' | 'designers';
  onActiveTabChange?: (tab: 'outfits' | 'designers') => void;
  pageInfo?: {
    currentPage: number;
    totalPages: number;
    lastPage: boolean;
    totalItems: number;
  };
}

const Favourites: React.FC<FavouritesProps> = ({
  data,
  loading,
  onLoadMore,
  onRefresh,
  onNavigationVisibilityChange,
  onOpenDesigner,
  savedScrollTop = 0,
  onScrollTopChange,
  savedActiveTab = 'outfits',
  onActiveTabChange,
  pageInfo,
}) => {
  const [activeTab, setActiveTab] = useState<'outfits' | 'designers'>(savedActiveTab);
  const [hasSavedReviews, setHasSavedReviews] = useState(false);
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [loadingPortfolios, setLoadingPortfolios] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [removedOutfitIds, setRemovedOutfitIds] = useState<Set<number>>(new Set());
  const [removingOutfitId, setRemovingOutfitId] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const lastScrollTopRef = useRef(0);
  const scrollRafRef = useRef<number | null>(null);
  const touchYRef = useRef<number | null>(null);
  const swipeXRef = useRef<number | null>(null);
  const pullStartYRef = useRef<number | null>(null);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchPortfolios = async () => {
    setLoadingPortfolios(true);
    try {
      const url = 'portfolio/fav-list?pageNo=0&pageSize=50';
      const res = await requestWithCache('favorites:businesses', () => api.getRequest(url), {
        ttlMs: FIZA_CACHE_TTL.businessLists,
      });
      setPortfolios(res?.status && Array.isArray(res.data?.content) ? res.data.content : []);
    } catch {
      setPortfolios([]);
    } finally {
      setLoadingPortfolios(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'designers' && portfolios.length === 0 && !loadingPortfolios) {
      fetchPortfolios();
    }
  }, [activeTab]);

  useRestoreScrollPosition({
    scrollRef: listRef,
    savedScrollTop,
    onScrollTopChange,
    contentKey: `${activeTab}:${data.length}:${portfolios.length}`,
  });

  useEffect(() => {
    const el = listRef.current;

    if (!el) {
      return;
    }

    const onScroll = () => {
      if (scrollRafRef.current !== null) {
        return;
      }

      scrollRafRef.current = window.requestAnimationFrame(() => {
        const current = el.scrollTop;
        const delta = current - lastScrollTopRef.current;
        onScrollTopChange?.(current);

        if (current < 16) {
          onNavigationVisibilityChange?.(true);
        } else if (delta > 5) {
          onNavigationVisibilityChange?.(false);
        } else if (delta < -2) {
          onNavigationVisibilityChange?.(true);
        }

        lastScrollTopRef.current = current;

        if (
          activeTab === 'outfits' &&
          onLoadMore &&
          !loading &&
          pageInfo &&
          !pageInfo.lastPage &&
          current + el.clientHeight >= el.scrollHeight - 700
        ) {
          onLoadMore();
        }

        scrollRafRef.current = null;
      });
    };

    const onTouchStart = (event: TouchEvent) => {
      touchYRef.current = event.touches[0]?.clientY ?? null;
    };
    const onTouchMove = (event: TouchEvent) => {
      const y = event.touches[0]?.clientY;

      if (touchYRef.current === null || y === undefined) {
        return;
      }
      const delta = y - touchYRef.current;

      if (delta > 3) {
        onNavigationVisibilityChange?.(true);
      } else if (delta < -8 && el.scrollTop > 16) {
        onNavigationVisibilityChange?.(false);
      }
      touchYRef.current = y;
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: true });

    return () => {
      el.removeEventListener('scroll', onScroll);
      onScrollTopChange?.(el.scrollTop);

      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current);
        scrollRafRef.current = null;
      }
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      onNavigationVisibilityChange?.(true);
    };
  }, [activeTab, loading, onLoadMore, onNavigationVisibilityChange, onScrollTopChange, pageInfo]);

  const visibleOutfits = useMemo(
    () => data.filter((item) => !removedOutfitIds.has(item.id)),
    [data, removedOutfitIds]
  );

  const visibleDesigners = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    if (!q) {
      return portfolios;
    }

    return portfolios.filter((portfolio) =>
      [portfolio.tailorName, portfolio.userName, portfolio.city, portfolio.country, portfolio.about]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(q))
    );
  }, [portfolios, searchTerm]);

  const initialFavoritesBatchUrls = useMemo(
    () =>
      activeTab === 'outfits'
        ? visibleOutfits
            .slice(0, 6)
            .map((item) => favouriteMediaUrl(item, 480))
            .filter(Boolean)
        : visibleDesigners
            .slice(0, 6)
            .map((portfolio) =>
              publicBusinessProfileSrc(portfolio.profilePictureCdnUrl, portfolio.profilePictureUrl)
            )
            .filter(Boolean),
    [activeTab, visibleDesigners, visibleOutfits]
  );

  const initialFavoritesBatchReady = useImageBatchReady(initialFavoritesBatchUrls, {
    concurrency: 4,
    timeoutMs: 1400,
    minimumMs: 180,
  });

  useEffect(() => {
    const warmUrls =
      activeTab === 'outfits'
        ? visibleOutfits
            .slice(6, 10)
            .map((item) => favouriteMediaUrl(item, 480))
            .filter(Boolean)
        : visibleDesigners
            .slice(6, 10)
            .map((portfolio) =>
              publicBusinessProfileSrc(portfolio.profilePictureCdnUrl, portfolio.profilePictureUrl)
            )
            .filter(Boolean);

    return warmImages(warmUrls, { concurrency: 3, delayMs: 100 });
  }, [activeTab, visibleDesigners, visibleOutfits]);

  const viewerItem = viewerIndex === null ? null : visibleOutfits[viewerIndex];
  const viewerImage = favouriteMediaUrl(viewerItem, 960);

  const moveViewer = (direction: number) => {
    if (!visibleOutfits.length || viewerIndex === null) {
      return;
    }
    setViewerIndex((viewerIndex + direction + visibleOutfits.length) % visibleOutfits.length);
  };

  const removeSavedOutfit = async (itemId: number) => {
    if (removingOutfitId !== null) {
      return;
    }

    const previousViewerIndex = viewerIndex;
    setRemovingOutfitId(itemId);
    setRemovedOutfitIds((current) => new Set(current).add(itemId));

    const remainingCount = visibleOutfits.length - 1;

    if (viewerIndex !== null) {
      if (remainingCount <= 0) {
        setViewerIndex(null);
        onNavigationVisibilityChange?.(true);
      } else {
        setViewerIndex(Math.min(viewerIndex, remainingCount - 1));
      }
    }

    try {
      const response = await api.putRequest(`fiza/collective/remove_from_fav?elementId=${itemId}`);

      if (response?.status === false) {
        throw new Error(response?.message || 'Could not remove favorite');
      }
    } catch {
      setRemovedOutfitIds((current) => {
        const next = new Set(current);
        next.delete(itemId);

        return next;
      });
      setViewerIndex(previousViewerIndex);
    } finally {
      setRemovingOutfitId(null);
    }
  };

  const handlePullStart = (event: React.TouchEvent<HTMLDivElement>) => {
    const el = listRef.current;

    if (!el || el.scrollTop > 0 || isRefreshing || viewerIndex !== null) {
      pullStartYRef.current = null;

      return;
    }

    pullStartYRef.current = event.touches[0]?.clientY ?? null;
  };

  const handlePullMove = (event: React.TouchEvent<HTMLDivElement>) => {
    const el = listRef.current;
    const startY = pullStartYRef.current;
    const currentY = event.touches[0]?.clientY;

    if (!el || startY === null || currentY === undefined || el.scrollTop > 0) {
      setPullDistance(0);

      return;
    }

    setPullDistance(Math.max(0, Math.min(72, (currentY - startY) * 0.45)));
  };

  const handlePullEnd = async () => {
    const shouldRefresh = pullDistance >= 48 && !isRefreshing;

    pullStartYRef.current = null;
    setPullDistance(0);

    if (!shouldRefresh) {
      return;
    }

    setIsRefreshing(true);

    try {
      if (activeTab === 'designers') {
        await fetchPortfolios();
      } else {
        await Promise.resolve(onRefresh?.());
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div
      ref={listRef}
      onTouchStart={handlePullStart}
      onTouchMove={handlePullMove}
      onTouchEnd={handlePullEnd}
      onTouchCancel={() => {
        pullStartYRef.current = null;
        setPullDistance(0);
      }}
      className="relative max-h-[calc(100vh-72px)] w-full overflow-y-auto overscroll-y-contain bg-[#F8F9FB] pb-24 md:pb-12"
    >
      {(pullDistance > 0 || isRefreshing) && (
        <div
          className="md:hidden flex items-center justify-center overflow-hidden text-[11px] font-bold text-[#6D6170]"
          style={{ height: isRefreshing ? 34 : Math.max(18, pullDistance) }}
        >
          {isRefreshing ? (
            <span className="flex items-center gap-2">
              <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#D9CFDB] border-t-[#5F3055]" />
              Refreshing…
            </span>
          ) : (
            <span>{pullDistance >= 48 ? 'Release to refresh' : 'Pull to refresh'}</span>
          )}
        </div>
      )}
      <div className="sticky top-0 z-20 bg-[#F8F9FB]/95 backdrop-blur-xl border-b border-[#ECE9F8] px-4 pt-4 pb-3">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-[24px] leading-7 font-extrabold tracking-[-0.02em] text-[#18111C]">
              Favorites
            </h2>
            <p className="text-xs text-[#7A707D] mt-1">
              Your saved creations, reviews and businesses
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#EEEAF0]">
          <button
            type="button"
            onClick={() => {
              setActiveTab('outfits');
              onActiveTabChange?.('outfits');
            }}
            className={`py-2.5 rounded-xl text-sm font-extrabold transition ${
              activeTab === 'outfits' ? 'bg-white text-[#5F3055] shadow-sm' : 'text-[#756C78]'
            }`}
          >
            Designs
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('designers');
              onActiveTabChange?.('designers');
            }}
            className={`py-2.5 rounded-xl text-sm font-extrabold transition ${
              activeTab === 'designers' ? 'bg-white text-[#5F3055] shadow-sm' : 'text-[#756C78]'
            }`}
          >
            Businesses
          </button>
        </div>
      </div>

      {activeTab === 'outfits' ? (
        <div className="px-3 py-3">
          <SavedVerifiedReviewFavorites onPresence={setHasSavedReviews} />
          {loading && visibleOutfits.length === 0 ? (
            <div
              className="mx-auto grid max-w-[1400px] grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
              aria-label="Loading favorites"
            >
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="overflow-hidden rounded-[20px] border border-[#E6DEE9] bg-white"
                >
                  <div className="relative aspect-[4/5] bg-[#EEE9EF]">
                    <GlassMediaLoader />
                  </div>
                  <div className="space-y-2 p-2.5">
                    <div className="h-3 w-2/3 rounded-full bg-[#EEE9EF]" />
                    <div className="h-2.5 w-1/2 rounded-full bg-[#F3EFF4]" />
                  </div>
                </div>
              ))}
            </div>
          ) : visibleOutfits.length === 0 ? (
            <div
              className="py-16 text-center"
              style={{ display: hasSavedReviews ? 'none' : undefined }}
            >
              <p className="font-extrabold text-[#18111C]">No saved designs yet</p>
              <p className="text-sm text-[#7A707D] mt-1">
                Save a creation and it will appear here.
              </p>
            </div>
          ) : (
            <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {visibleOutfits.map((item, index) => {
                const image = favouriteMediaUrl(item, 480);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setViewerIndex(index);
                      onNavigationVisibilityChange?.(false);
                    }}
                    className="relative text-left rounded-[20px] overflow-hidden bg-white border border-[#E6DEE9] shadow-[0_6px_18px_rgba(41,20,35,0.05)] active:scale-[0.99] transition"
                  >
                    <div className="aspect-[4/5] bg-[#EEE9EF] overflow-hidden">
                      <GlassFeedImage
                        src={image}
                        fallbackSrc={item.images?.[0]}
                        eager={index < 6}
                        reveal={index >= 6 || initialFavoritesBatchReady}
                        className="h-full w-full"
                        imageClassName="h-full w-full object-cover"
                        fallback={
                          <div className="w-full h-full grid place-items-center text-xs text-[#8A808D]">
                            No image
                          </div>
                        }
                      />
                    </div>
                    <div className="p-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[13px] leading-4 font-extrabold text-[#211A23] line-clamp-1">
                          {item.dressInfo?.selectedOutfit || 'Saved creation'}
                        </p>
                        <span className="text-[#5F3055]">♥</span>
                      </div>
                      <p className="text-[11px] text-[#7A707D] mt-1 truncate">
                        {item.userInfo?.fullName || item.portfolioUserName || 'Fiza creation'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
          {loading && visibleOutfits.length > 0 && (
            <div className="py-4 text-center text-xs text-[#7A707D]">Loading more…</div>
          )}
        </div>
      ) : (
        <div className="px-3 py-3">
          <div className="relative mb-3">
            <span className="absolute left-3 top-1/2 -translate-y-1/2">⌕</span>
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search saved designers"
              className="w-full pl-9 pr-3 py-3 rounded-2xl bg-white border border-[#E6DEE9] text-sm outline-none focus:border-[#8D6A86]"
            />
          </div>
          {loadingPortfolios ? (
            <div className="space-y-2.5" aria-label="Loading saved designers">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 rounded-[20px] border border-[#E6DEE9] bg-white p-3"
                >
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-[#EEE9EF]">
                    <GlassMediaLoader />
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-2/5 rounded-full bg-[#EEE9EF]" />
                    <div className="h-2.5 w-1/3 rounded-full bg-[#F3EFF4]" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mx-auto grid max-w-[1400px] grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleDesigners.map((p, index) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onOpenDesigner?.(p)}
                  className="w-full text-left rounded-[20px] bg-white border border-[#E6DEE9] p-3 flex items-center gap-3 shadow-[0_5px_16px_rgba(41,20,35,0.04)] active:scale-[0.99] transition"
                >
                  <GlassFeedImage
                    src={publicBusinessProfileSrc(p.profilePictureCdnUrl, p.profilePictureUrl)}
                    fallbackSrc={p.profilePictureUrl}
                    eager={index < 6}
                    reveal={index >= 6 || initialFavoritesBatchReady}
                    className="w-14 h-14 rounded-2xl flex-shrink-0 bg-[#F0EBF2]"
                    imageClassName="w-full h-full object-cover"
                    fallback={
                      <div className="w-14 h-14 rounded-2xl bg-[#F0EBF2] grid place-items-center font-extrabold text-[#5F3055] flex-shrink-0">
                        {p.tailorName?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                    }
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <p className="font-extrabold text-[15px] text-[#211A23] truncate">
                        {p.tailorName}
                      </p>
                      {isTrustedBusiness(p) && <TrustedBusinessBadge size={13} />}
                    </div>
                    <p className="text-[11px] text-[#7A707D] truncate">
                      {[p.city, p.country].filter(Boolean).join(', ') || p.userName}
                    </p>
                    {p.about && (
                      <p className="text-[11px] leading-4 text-[#655C68] mt-1 line-clamp-1">
                        {p.about}
                      </p>
                    )}
                  </div>
                  <span className="text-[#8A808D] text-lg">›</span>
                </button>
              ))}
              {!visibleDesigners.length && (
                <div className="py-12 text-center text-sm text-[#7A707D]">
                  No saved designers found.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {viewerItem && viewerImage && (
        <div className="fixed inset-0 z-[160] bg-[#171217]/95 md:hidden flex flex-col">
          <div className="h-14 px-4 flex items-center justify-between text-white">
            <button
              type="button"
              onClick={() => {
                setViewerIndex(null);
                onNavigationVisibilityChange?.(true);
              }}
              className="w-10 h-10 rounded-full bg-white/10 grid place-items-center text-2xl"
              aria-label="Close"
            >
              ×
            </button>
            <span className="text-xs font-bold text-white/75">
              {(viewerIndex ?? 0) + 1} / {visibleOutfits.length}
            </span>
            <span className="w-10" />
          </div>
          <div
            className="flex-1 min-h-0 flex items-center justify-center relative"
            onTouchStart={(e) => {
              swipeXRef.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              const endX = e.changedTouches[0]?.clientX;

              if (swipeXRef.current === null || endX === undefined) {
                return;
              }
              const delta = endX - swipeXRef.current;

              if (delta < -45) {
                moveViewer(1);
              } else if (delta > 45) {
                moveViewer(-1);
              }
              swipeXRef.current = null;
            }}
          >
            <GlassFeedImage
              src={viewerImage}
              fallbackSrc={viewerItem?.images?.[0]}
              eager
              className="w-full h-full"
              imageClassName="w-full h-full object-contain"
            />
          </div>
          <div className="bg-white rounded-t-[24px] px-4 pt-4 pb-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[17px] font-extrabold text-[#18111C]">
                  {viewerItem.dressInfo?.selectedOutfit || 'Saved look'}
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  <p className="text-xs text-[#7A707D]">
                    {viewerItem.userInfo?.fullName ||
                      viewerItem.portfolioUserName ||
                      'Fiza creation'}
                  </p>
                  {Boolean(viewerItem.portfolioUserName || viewerItem.platForm === 'DARZEE') &&
                    isTrustedBusiness(viewerItem.userInfo, viewerItem) && (
                      <TrustedBusinessBadge size={12} />
                    )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void removeSavedOutfit(viewerItem.id)}
                disabled={removingOutfitId === viewerItem.id}
                className="grid h-10 w-10 place-items-center rounded-full bg-[#F7EFF5] text-[#5F3055] text-xl active:scale-[0.94] transition disabled:opacity-50"
                aria-label="Remove from favorites"
              >
                ♥
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Favourites;
