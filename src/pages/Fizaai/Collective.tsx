import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CollectiveCard, { type CollectiveItem } from './CollectiveCard';
import { resolvePublishedPreviewUrl } from './publicPreviewUrl';
import { publicPortfolioImageSrc } from './publicPortfolioCdn';
import type { BusinessStudioCreation } from '../../features/studio/business/businessStudioCreation';
import type { FreeDesignReference } from '../../features/studio/business/collectiveDesignRouting';
import CollectiveCatalogPosts, {
  type PublishedCatalogPost,
} from '../../features/commerce/collective/CollectiveCatalogPosts';
import GlassMediaLoader from '../../features/fiza-media/GlassMediaLoader';
import {
  getVerifiedCollectiveReviews,
  type VerifiedCollectiveReview,
} from '../../features/commerce/collective/collectiveVerifiedReviews';
import {
  CollectiveVerifiedReviewCards,
  CollectiveVerifiedReviewCard,
  CollectiveSpotlight,
} from '../../features/commerce/collective/CollectiveVerifiedReviewViews';
import CollectiveReviewShopSheet from '../../features/commerce/collective/CollectiveReviewShopSheet';
import CollectiveReviewDetailsSheet from '../../features/commerce/collective/CollectiveReviewDetailsSheet';
import { useRestoreScrollPosition } from '../../features/navigation/useRestoreScrollPosition';
import {
  matchLoadedCollective,
  collectiveContentScope,
  type CollectiveFeedSort,
  type CollectiveContentScope,
  shouldShowCollectiveDesignSkeleton,
  collectiveSourceReadiness,
} from '../../features/fiza-data/collectiveFeedUtils';
import { canAutoPageCollective } from '../../features/fiza-data/collectiveAutoPaging';
import {
  acceptTimelineUpdates,
  reconcileTimeline,
  seedTimeline,
  type TimelineState,
} from '../../features/fiza-data/collectiveTimeline';

type CollectiveFilter = 'All' | 'AI Creations' | 'Brought to Life' | 'Reviews' | 'Shop';

function humanizeFilterValue(value: string) {
  return value
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function parseCollectiveData(item: CollectiveItem): Record<string, any> {
  if (!item.data) {
    return {};
  }

  try {
    return typeof item.data === 'string' ? JSON.parse(item.data) : item.data;
  } catch {
    return {};
  }
}

function normalizeFilterValues(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((entry) => normalizeFilterValues(entry)).filter(Boolean);
  }

  if (typeof value === 'string' && value.trim()) {
    return [humanizeFilterValue(value)];
  }

  return [];
}

function getCollectiveOutfit(item: CollectiveItem) {
  const parsed = parseCollectiveData(item);
  const value =
    item.dressInfo?.selectedOutfit ||
    parsed?.dressInfo?.selectedOutfit ||
    parsed?.selectedOutfit ||
    '';

  return typeof value === 'string' ? humanizeFilterValue(value) : '';
}

function getCollectiveSubOutfits(item: CollectiveItem) {
  const parsed = parseCollectiveData(item);

  return Array.from(
    new Set(
      [
        ...normalizeFilterValues(item.dressInfo?.selectedSubOutfit),
        ...normalizeFilterValues(item.dressInfo?.subOutfit),
        ...normalizeFilterValues(parsed?.dressInfo?.selectedSubOutfit),
        ...normalizeFilterValues(parsed?.dressInfo?.subOutfit),
        ...normalizeFilterValues(parsed?.selectedSubOutfit),
        ...normalizeFilterValues(parsed?.subOutfit),
        ...normalizeFilterValues(parsed?.sub_outfit),
      ].filter(Boolean)
    )
  );
}

const normalizeLocation = (value?: string | null) =>
  String(value || '')
    .trim()
    .toLocaleLowerCase();

interface CollectiveProps {
  data: CollectiveItem[];
  loading: boolean;
  feedError?: string;
  onLoadMore?: () => void;
  onRefresh?: () => void | Promise<void>;
  feedSort: CollectiveFeedSort;
  /** True only after the selected design sort's first page has been accepted. */
  designFeedReady?: boolean;
  onFeedSortChange: (next: CollectiveFeedSort) => void;
  onContentFilterChange: (scope: CollectiveContentScope) => void;
  onOpenDesigner?: (username: string) => void;
  onOpenBusinessCreation?: (creation: BusinessStudioCreation, intent: 'shop' | 'customize') => void;
  onFindBusinesses?: (reference: FreeDesignReference) => void;
  /** Optional stage-only preview of real merchant catalog posts. */
  mobileHeader?: React.ReactNode;
  savedScrollTop?: number;
  onScrollTopChange?: (scrollTop: number) => void;
  pageInfo?: {
    currentPage: number;
    totalPages: number;
    lastPage: boolean;
    totalItems: number;
  };
}

const Collective: React.FC<CollectiveProps> = ({
  data,
  loading,
  feedError,
  onLoadMore,
  onRefresh,
  feedSort,
  designFeedReady = false,
  onFeedSortChange,
  onContentFilterChange,
  pageInfo,
  onOpenDesigner,
  onOpenBusinessCreation,
  onFindBusinesses,
  mobileHeader,
  savedScrollTop = 0,
  onScrollTopChange,
}) => {
  const listRef = useRef<HTMLDivElement | null>(null);
  const [activeFilter, setActiveFilter] = useState<CollectiveFilter>('All');
  const [shopRefreshVersion, setShopRefreshVersion] = useState(0);
  const selectContentFilter = (filter: CollectiveFilter) => {
    if (filter === activeFilter) {
      return;
    }
    requestedPageRef.current = '';
    lastAutoPageRef.current = null;
    listRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    onScrollTopChange?.(0);
    setActiveFilter(filter);
    onContentFilterChange(collectiveContentScope(filter));
  };
  const [verifiedReviews, setVerifiedReviews] = useState<VerifiedCollectiveReview[]>([]);
  const [verifiedReviewLoading, setVerifiedReviewLoading] = useState(false);
  const [verifiedReviewError, setVerifiedReviewError] = useState('');
  const [verifiedReviewPage, setVerifiedReviewPage] = useState(0);
  const [verifiedReviewMore, setVerifiedReviewMore] = useState(false);
  const reviewLoadedRef = useRef(false);
  const reviewLoadedSortRef = useRef<CollectiveFeedSort | null>(null);
  const reviewRequestRef = useRef(0);
  const reviewPagingRef = useRef(false);
  const [reviewsReadySort, setReviewsReadySort] = useState<CollectiveFeedSort | null>(null);
  const reviewsReady = reviewsReadySort === (activeFilter === 'Reviews' ? feedSort : 'latest');
  const [spotlightOpen, setSpotlightOpen] = useState(false);
  const [spotlightVideos, setSpotlightVideos] = useState<VerifiedCollectiveReview[]>([]);
  const [spotlightLoading, setSpotlightLoading] = useState(false);
  const [spotlightError, setSpotlightError] = useState('');
  const [spotlightPage, setSpotlightPage] = useState(0);
  const [spotlightMore, setSpotlightMore] = useState(false);
  const spotlightLoadedRef = useRef(false);
  const [reviewToShop, setReviewToShop] = useState<VerifiedCollectiveReview | null>(null);
  const [reviewDetails, setReviewDetails] = useState<VerifiedCollectiveReview | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedGender, setSelectedGender] = useState('');
  const [selectedOutfit, setSelectedOutfit] = useState('');
  const [selectedSubOutfit, setSelectedSubOutfit] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [filtersCollapsed, setFiltersCollapsed] = useState(false);
  const scrollRafRef = useRef<number | null>(null);
  const mobileHeaderRef = useRef<HTMLDivElement | null>(null);
  const pullStartYRef = useRef<number | null>(null);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [compactControlsVisible, setCompactControlsVisible] = useState(true);
  const lastScrollDirectionRef = useRef(0);
  const pageSentinelRef = useRef<HTMLDivElement | null>(null);
  const requestedPageRef = useRef('');
  const lastAutoPageRef = useRef<{ scope: string; page: number; visibleCount: number } | null>(
    null
  );
  const [refreshSuggested, setRefreshSuggested] = useState(false);
  const onOpenDesignerRef = useRef(onOpenDesigner);

  useEffect(() => {
    onOpenDesignerRef.current = onOpenDesigner;
  }, [onOpenDesigner]);

  const openDesignerStable = useCallback((username: string) => {
    onOpenDesignerRef.current?.(username);
  }, []);

  const loadVerifiedReviews = useCallback(
    async (nextPage: number, sort: CollectiveFeedSort = 'latest') => {
      // One active review page at a time; a page-0 refresh supersedes older replies.
      if (nextPage > 0 && reviewPagingRef.current) {
        return;
      }
      const revision = nextPage === 0 ? ++reviewRequestRef.current : reviewRequestRef.current;
      reviewPagingRef.current = true;

      if (nextPage === 0) {
        setReviewsReadySort(null);
      }

      setVerifiedReviewLoading(true);
      setVerifiedReviewError('');
      try {
        const response = await getVerifiedCollectiveReviews(false, nextPage, sort);

        if (revision !== reviewRequestRef.current) {
          return;
        }
        setVerifiedReviews((current) =>
          nextPage === 0
            ? response.content
            : Array.from(new Map([...current, ...response.content].map((r) => [r.id, r])).values())
        );
        setVerifiedReviewPage(nextPage);
        setVerifiedReviewMore(!response.last);
      } catch (reason: any) {
        if (revision === reviewRequestRef.current) {
          setVerifiedReviewError(reason?.message || 'Verified reviews are unavailable.');
        }
      } finally {
        if (revision === reviewRequestRef.current) {
          reviewLoadedRef.current = true;
          reviewPagingRef.current = false;
          setReviewsReadySort(sort);
          setVerifiedReviewLoading(false);
        }
      }
    },
    []
  );

  const loadSpotlight = useCallback(async (nextPage: number) => {
    setSpotlightLoading(true);
    setSpotlightError('');
    try {
      const response = await getVerifiedCollectiveReviews(true, nextPage);
      const videos = response.content.filter((r) => r.media.some((m) => m.type === 'VIDEO'));
      setSpotlightVideos((current) =>
        nextPage === 0
          ? videos
          : Array.from(new Map([...current, ...videos].map((r) => [r.id, r])).values())
      );
      setSpotlightPage(nextPage);
      setSpotlightMore(!response.last);
    } catch (reason: any) {
      setSpotlightError(reason?.message || 'Spotlight videos are unavailable.');
    } finally {
      spotlightLoadedRef.current = true;
      setSpotlightLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeFilter !== 'All' && activeFilter !== 'Reviews') {
      return;
    }
    // All retains Latest reviews in its mixed design timeline. Reviews has
    // independent server-ranked Latest / Popular paging.
    const requestedSort = activeFilter === 'Reviews' ? feedSort : 'latest';

    if (reviewLoadedRef.current && reviewLoadedSortRef.current === requestedSort) {
      return;
    }
    reviewLoadedRef.current = true;
    reviewLoadedSortRef.current = requestedSort;
    setVerifiedReviews([]);
    setVerifiedReviewPage(0);
    setVerifiedReviewMore(false);
    // Page zero supersedes any in-flight response from the previous sort.
    void loadVerifiedReviews(0, requestedSort);
  }, [activeFilter, feedSort, loadVerifiedReviews]);

  const openSpotlight = useCallback(() => {
    setSpotlightOpen(true);

    if (!spotlightLoadedRef.current) {
      spotlightLoadedRef.current = true;
      void loadSpotlight(0);
    }
  }, [loadSpotlight]);

  const shopReview = useCallback((review: VerifiedCollectiveReview) => {
    // Keep Spotlight mounted and its scroll/playback position intact.
    // Commerce detail is a separate higher-layer bottom sheet.
    setReviewToShop(review);
  }, []);

  const openReviewBusiness = useCallback(
    (username: string) => {
      setSpotlightOpen(false);
      setReviewDetails(null);
      openDesignerStable(username);
    },
    [openDesignerStable]
  );

  // docs/fiza-collective-staging-integration.md: real public reviews only.
  const reviewCards = verifiedReviews;
  const videosToDisplay = spotlightVideos;

  const countries = useMemo(
    () =>
      Array.from(
        new Set(
          data
            .map((item) => item.address?.country?.trim())
            .filter((value): value is string => Boolean(value))
        )
      ).sort((a, b) => a.localeCompare(b)),
    [data]
  );

  const cities = useMemo(
    () =>
      Array.from(
        new Set(
          data
            .filter(
              (item) =>
                !selectedCountry ||
                normalizeLocation(item.address?.country) === normalizeLocation(selectedCountry)
            )
            .map((item) => item.address?.city?.trim())
            .filter((value): value is string => Boolean(value))
        )
      ).sort((a, b) => a.localeCompare(b)),
    [data, selectedCountry]
  );

  const catalogPosts = useMemo<PublishedCatalogPost[]>(
    () =>
      data
        .filter(
          (item) =>
            (item.postKind === 'CATALOG_PRODUCT' || item.postKind === 'CATALOG_SERVICE') &&
            Number(item.catalogItemId) > 0 &&
            Boolean(item.portfolioUserName)
        )
        .map((item) => ({
          id: item.id,
          catalogItemId: Number(item.catalogItemId),
          catalogItemType:
            item.postKind === 'CATALOG_SERVICE' ? ('service' as const) : ('product' as const),
          username: String(item.portfolioUserName),
          name: String(item.catalogName || item.dressInfo?.selectedOutfit || 'Darzee item'),
          images: item.images || [],
          currency: item.catalogCurrency || null,
          basePrice: Number(item.catalogPrice || 0),
          likeCount: Number(item.likeCount || 0),
          favCount: Number(item.favCount || 0),
          likeByCurrentUser: Boolean(item.likeByCurrentUser),
          addedToFav: Boolean(item.addedToFav),
          commentsCount:
            Number.isSafeInteger(item.commentsCount) && Number(item.commentsCount) >= 0
              ? item.commentsCount
              : undefined,
          createdAt: item.createdAt,
          merchantName: item.userInfo?.fullName || item.portfolioUserName,
        })),
    [data]
  );

  const normalizedItems = useMemo(
    () =>
      data.map((item) => ({
        item,
        gender: String(item.dressInfo?.gender || '')
          .trim()
          .toLowerCase(),
        outfit: getCollectiveOutfit(item),
        subOutfits: getCollectiveSubOutfits(item),
      })),
    [data]
  );

  const outfitOptions = useMemo(
    () =>
      Array.from(new Set(normalizedItems.map(({ outfit }) => outfit).filter(Boolean))).sort(
        (a, b) => a.localeCompare(b)
      ),
    [normalizedItems]
  );

  const subOutfitOptions = useMemo(
    () =>
      Array.from(
        new Set(
          normalizedItems
            .filter(({ outfit }) => !selectedOutfit || outfit === selectedOutfit)
            .flatMap(({ subOutfits }) => subOutfits)
            .filter(Boolean)
        )
      ).sort((a, b) => a.localeCompare(b)),
    [normalizedItems, selectedOutfit]
  );

  const filteredData = useMemo(
    () =>
      normalizedItems
        .filter(({ item, gender, outfit, subOutfits }) => {
          // Catalog posts get full social identities but are rendered by
          // the commerce-aware post card instead of the legacy AI card.
          if (item.postKind === 'CATALOG_PRODUCT' || item.postKind === 'CATALOG_SERVICE') {
            return false;
          }

          if (activeFilter === 'Shop' || activeFilter === 'Reviews') {
            return false;
          }

          if (activeFilter === 'AI Creations' && item.platForm === 'DARZEE') {
            return false;
          }

          if (activeFilter === 'Brought to Life' && item.platForm !== 'DARZEE') {
            return false;
          }

          if (selectedGender === 'Men' && !['male', 'man', 'men'].includes(gender)) {
            return false;
          }

          if (selectedGender === 'Women' && !['female', 'woman', 'women'].includes(gender)) {
            return false;
          }

          if (selectedOutfit && outfit !== selectedOutfit) {
            return false;
          }

          if (selectedSubOutfit && !subOutfits.includes(selectedSubOutfit)) {
            return false;
          }

          if (
            selectedCountry &&
            normalizeLocation(item.address?.country) !== normalizeLocation(selectedCountry)
          ) {
            return false;
          }

          if (
            selectedCity &&
            normalizeLocation(item.address?.city) !== normalizeLocation(selectedCity)
          ) {
            return false;
          }

          return true;
        })
        .map(({ item }) => item),
    [
      activeFilter,
      normalizedItems,
      selectedCity,
      selectedCountry,
      selectedGender,
      selectedOutfit,
      selectedSubOutfit,
    ]
  );

  // docs/fiza-collective-progressive-v1.md: only settled source data can seed
  // the timeline. Latest can show either source first; Popular keeps design rank.
  const sourceReadiness = collectiveSourceReadiness(
    activeFilter,
    feedSort,
    designFeedReady || Boolean(feedError),
    reviewsReady
  );
  const combinedAllPosts = useMemo(() => {
    // One mixed session timeline; late replies never move already visible cards.
    const designs = (sourceReadiness.designs ? filteredData : []).map((item) => ({
      kind: 'design' as const,
      key: `design:${item.id}`,
      date: item.createdAt || '',
      item,
    }));
    const customerPosts = (sourceReadiness.reviews ? verifiedReviews : []).map((review) => ({
      kind: 'review' as const,
      key: `review:${review.id}`,
      date: review.createdAt || '',
      review,
    }));

    if (feedSort === 'popular') {
      // Review posts do not yet have engagement ranking. Preserve the existing
      // popular design order and weave loaded customer posts between them.
      const mixed: Array<(typeof designs)[number] | (typeof customerPosts)[number]> = [];
      let reviewIndex = 0;
      designs.forEach((design, index) => {
        mixed.push(design);

        if (index % 2 === 1 && reviewIndex < customerPosts.length) {
          mixed.push(customerPosts[reviewIndex++]);
        }
      });
      mixed.push(...customerPosts.slice(reviewIndex));

      return mixed;
    }

    // The shared session timeline sorts only once. Subsequent pages append.
    return [...designs, ...customerPosts];
  }, [filteredData, verifiedReviews, feedSort, sourceReadiness.designs, sourceReadiness.reviews]);

  const [timelineRevision, setTimelineRevision] = useState(0);
  const timelineScope = [
    feedSort,
    activeFilter,
    selectedGender,
    selectedOutfit,
    selectedSubOutfit,
    selectedCountry,
    selectedCity,
    timelineRevision,
  ].join('|');
  type FeedEntry = (typeof combinedAllPosts)[number];
  const [timeline, setTimeline] = useState<TimelineState<FeedEntry>>(() =>
    seedTimeline(timelineScope, [], feedSort)
  );
  useEffect(() => {
    if (!sourceReadiness.canRender) {
      return;
    }
    setTimeline((previous) =>
      reconcileTimeline(previous, timelineScope, combinedAllPosts, feedSort)
    );
  }, [sourceReadiness.canRender, timelineScope, combinedAllPosts, feedSort]);
  const visibleAllPosts = timeline.scope === timelineScope ? timeline.items : [];
  const pendingNewPosts = timeline.scope === timelineScope ? timeline.pending.length : 0;
  const pagingScope = [
    feedSort,
    activeFilter,
    selectedGender,
    selectedOutfit,
    selectedSubOutfit,
    selectedCountry,
    selectedCity,
  ].join('|');
  const pagingVisibleCount = activeFilter === 'All' ? visibleAllPosts.length : filteredData.length;
  const previousAutoPage =
    lastAutoPageRef.current?.scope === pagingScope ? lastAutoPageRef.current : null;
  const autoPagingStalled = Boolean(
    previousAutoPage &&
      pageInfo &&
      pageInfo.currentPage > previousAutoPage.page &&
      pagingVisibleCount <= previousAutoPage.visibleCount
  );

  const searchMatches = useMemo(
    () => matchLoadedCollective(data, searchQuery),
    [data, searchQuery]
  );

  const appliedFilterCount =
    Number(Boolean(selectedGender)) +
    Number(Boolean(selectedOutfit)) +
    Number(Boolean(selectedSubOutfit)) +
    Number(Boolean(selectedCountry)) +
    Number(Boolean(selectedCity));

  const clearFilters = () => {
    selectContentFilter('All');
    setSelectedGender('');
    setSelectedOutfit('');
    setSelectedSubOutfit('');
    setSelectedCountry('');
    setSelectedCity('');
  };

  useRestoreScrollPosition({
    scrollRef: listRef,
    savedScrollTop,
    onScrollTopChange,
    contentKey: `${timelineScope}:${visibleAllPosts.length}`,
  });

  useEffect(() => {
    const el = listRef.current;

    if (!el) {
      return;
    }
    const handleScroll = () => {
      if (scrollRafRef.current !== null) {
        return;
      }
      scrollRafRef.current = window.requestAnimationFrame(() => {
        const top = el.scrollTop;
        onScrollTopChange?.(top);

        if (top < 28) {
          setCompactControlsVisible(true);
        } else if (top - lastScrollDirectionRef.current > 16) {
          setCompactControlsVisible(false);
        } else if (lastScrollDirectionRef.current - top > 16) {
          setCompactControlsVisible(true);
        }

        if (Math.abs(top - lastScrollDirectionRef.current) > 16 || top < 28) {
          lastScrollDirectionRef.current = top;
        }
        scrollRafRef.current = null;
      });
    };
    el.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      el.removeEventListener('scroll', handleScroll);
      onScrollTopChange?.(el.scrollTop);

      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current);
        scrollRafRef.current = null;
      }
    };
  }, [onScrollTopChange]);

  useEffect(() => {
    const root = listRef.current;
    const sentinel = pageSentinelRef.current;
    const reviewCanPage =
      activeFilter === 'All' && reviewsReady && verifiedReviewMore && !verifiedReviewError;

    if (
      !root ||
      !sentinel ||
      !pageInfo ||
      (pageInfo.lastPage && !reviewCanPage) ||
      loading ||
      (activeFilter === 'All' && (verifiedReviewLoading || !reviewsReady)) ||
      pendingNewPosts > 0 ||
      searchOpen ||
      activeFilter === 'Shop' ||
      activeFilter === 'Reviews' ||
      !('IntersectionObserver' in window)
    ) {
      return;
    }
    const visibleCount = activeFilter === 'All' ? visibleAllPosts.length : filteredData.length;
    const scope = [
      feedSort,
      activeFilter,
      selectedGender,
      selectedOutfit,
      selectedSubOutfit,
      selectedCountry,
      selectedCity,
    ].join('|');
    const prior = lastAutoPageRef.current?.scope === scope ? lastAutoPageRef.current : null;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) {
          return;
        }

        // A filtered-empty or unchanged feed must not auto-fetch every remaining
        // server page while a stationary sentinel is visible.
        if (
          !canAutoPageCollective({
            visibleCount,
            page: pageInfo.currentPage,
            scrollTop: root.scrollTop,
            scrollHeight: root.scrollHeight,
            clientHeight: root.clientHeight,
            previousAutoRequest: prior,
          })
        ) {
          return;
        }
        const signature = `${feedSort}:${pageInfo.currentPage}:${pageInfo.totalItems}:${verifiedReviewPage}:${verifiedReviewMore}`;

        if (requestedPageRef.current === signature) {
          return;
        }
        requestedPageRef.current = signature;

        if (!pageInfo.lastPage) {
          lastAutoPageRef.current = { scope, page: pageInfo.currentPage, visibleCount };
          onLoadMore?.();
        }

        if (reviewCanPage) {
          void loadVerifiedReviews(verifiedReviewPage + 1, 'latest');
        }
      },
      { root, rootMargin: '260px 0px' }
    );
    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [
    onLoadMore,
    pageInfo?.currentPage,
    pageInfo?.lastPage,
    pageInfo?.totalItems,
    feedSort,
    loading,
    searchOpen,
    activeFilter,
    verifiedReviewPage,
    verifiedReviewMore,
    verifiedReviewLoading,
    verifiedReviewError,
    reviewsReady,
    pendingNewPosts,
    loadVerifiedReviews,
    visibleAllPosts.length,
    filteredData.length,
    selectedGender,
    selectedOutfit,
    selectedSubOutfit,
    selectedCountry,
    selectedCity,
  ]);

  const selectSearchResult = (item: CollectiveItem) => {
    setSearchOpen(false);
    clearFilters();

    if (item.postKind === 'CATALOG_PRODUCT' || item.postKind === 'CATALOG_SERVICE') {
      selectContentFilter('Shop');
      listRef.current?.scrollTo({ top: 0, behavior: 'smooth' });

      return;
    }
    window.setTimeout(() => {
      const node = document.getElementById(`collective-post-${item.id}`);
      node?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  useEffect(() => {
    const root = listRef.current;
    const header = mobileHeaderRef.current;

    if (!root || !header || window.innerWidth >= 768 || !('IntersectionObserver' in window)) {
      setFiltersCollapsed(false);

      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setFiltersCollapsed(!entry.isIntersecting);
      },
      {
        root,
        threshold: 0.05,
      }
    );

    observer.observe(header);

    return () => observer.disconnect();
  }, [mobileHeader]);

  const handlePullStart = (event: React.TouchEvent<HTMLDivElement>) => {
    const el = listRef.current;

    if (!el || el.scrollTop > 0 || isRefreshing) {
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

    const distance = Math.max(0, Math.min(72, (currentY - startY) * 0.45));
    setPullDistance(distance);
  };

  const refreshFeed = async () => {
    if (activeFilter === 'Shop') {
      setShopRefreshVersion((x) => x + 1);

      return;
    }
    requestedPageRef.current = '';
    listRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    onScrollTopChange?.(0);
    setRefreshSuggested(false);
    // Only an explicit user refresh reloads the top. Do not reorder a reading session.
    await Promise.all([
      Promise.resolve(onRefresh?.()),
      loadVerifiedReviews(0, activeFilter === 'Reviews' ? feedSort : 'latest'),
    ]);
    setTimelineRevision((value) => value + 1);
  };

  // A reminder to check, not a claim that an unverified new post was published.
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible' || searchOpen) {
        return;
      }

      if ((listRef.current?.scrollTop ?? 0) > 72) {
        setRefreshSuggested(true);
      }
    }, 60000);

    return () => window.clearInterval(interval);
  }, [searchOpen]);

  const handlePullEnd = async () => {
    const shouldRefresh = pullDistance >= 48 && Boolean(onRefresh) && !isRefreshing;

    pullStartYRef.current = null;
    setPullDistance(0);

    if (!shouldRefresh) {
      return;
    }

    setIsRefreshing(true);

    try {
      await refreshFeed();
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    // <div className="relative max-h-[calc(100vh-72px)] overflow-y-auto px-6 py-6 w-full">
    //   {/* Overlay covering whole page when info shown */}
    //   {isAnyInfoShown && (
    //     <div className="fixed inset-0 bg-black opacity-25 z-50 pointer-events-none" />
    //   )}

    <div
      ref={listRef}
      data-collective-scroll="true"
      onTouchStart={handlePullStart}
      onTouchMove={handlePullMove}
      onTouchEnd={handlePullEnd}
      onTouchCancel={() => {
        pullStartYRef.current = null;
        setPullDistance(0);
      }}
      className="relative max-h-[calc(100vh-72px)] overflow-y-auto overscroll-y-contain px-0 md:px-6 md:py-5 pb-24 w-full bg-[#F8F9FB] custom-scrollbar"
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
      <div className="flex flex-col gap-4 md:gap-6 max-w-[1120px] mx-auto">
        {mobileHeader && (
          <div ref={mobileHeaderRef} className="md:hidden">
            {mobileHeader}
          </div>
        )}
        <div className="space-y-3 px-3 pt-2 md:px-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex w-full items-center gap-3 rounded-2xl border border-[#E4DCE5] bg-white px-4 py-3 text-left text-sm text-[#867989]"
          >
            <span aria-hidden="true" className="text-lg">
              ⌕
            </span>
            <span className="flex-1">Search designs, services, businesses…</span>
            <span className="text-xs text-[#9C899A]">Search</span>
          </button>
          <div className="flex items-center gap-2">
            {(['latest', 'popular'] as CollectiveFeedSort[]).map((option) => (
              <button
                type="button"
                key={option}
                aria-pressed={feedSort === option}
                onClick={() => {
                  if (option === feedSort) {
                    return;
                  }
                  requestedPageRef.current = '';
                  listRef.current?.scrollTo({ top: 0, behavior: 'auto' });
                  onScrollTopChange?.(0);
                  lastScrollDirectionRef.current = 0;
                  onFeedSortChange(option);
                }}
                className={`rounded-full px-4 py-2 text-xs font-extrabold ${
                  feedSort === option
                    ? 'bg-[#5F3055] text-white'
                    : 'border border-[#E4DAE5] bg-white text-[#65536A]'
                }`}
              >
                {option === 'latest' ? 'Latest' : 'Popular'}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                if (activeFilter === 'Reviews') {
                  void loadVerifiedReviews(0, feedSort);
                } else {
                  void refreshFeed();
                }
              }}
              className="ml-auto rounded-full border border-[#E4DAE5] bg-white px-3 py-2 text-xs font-bold text-[#5F3055]"
            >
              Refresh ↻
            </button>
          </div>
        </div>

        <div
          className={`sticky top-0 z-30 h-10 bg-[#F8F9FB] px-2 transition-transform duration-150 md:rounded-2xl md:bg-[#F8F9FB]/98 md:px-0 md:backdrop-blur ${
            filtersCollapsed && !compactControlsVisible
              ? 'pointer-events-none -translate-y-full opacity-0'
              : 'translate-y-0 opacity-100'
          }`}
        >
          <div className="relative h-10">
            <div
              className={`absolute inset-0 flex items-center transition-all duration-150 ease-out ${
                filtersCollapsed
                  ? 'pointer-events-none -translate-y-1 opacity-0'
                  : 'translate-y-0 opacity-100'
              }`}
            >
              <div className="flex w-full items-center gap-1.5 overflow-x-auto scrollbar-hide">
                {(
                  [
                    'All',
                    'AI Creations',
                    'Brought to Life',
                    'Reviews',
                    'Shop',
                  ] as CollectiveFilter[]
                ).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => selectContentFilter(filter)}
                    className={
                      activeFilter === filter
                        ? 'whitespace-nowrap rounded-full border border-[#5F3055] bg-[#5F3055] px-3 py-1.5 text-[11px] font-extrabold text-white'
                        : 'whitespace-nowrap rounded-full border border-[#E4DCE6] bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#655B68]'
                    }
                  >
                    {filter === 'AI Creations' ? 'AI' : filter}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={openSpotlight}
                  className="whitespace-nowrap rounded-full border border-[#DFD1E1] bg-white px-3 py-1.5 text-[11px] font-extrabold text-[#5F3055]"
                  aria-label="Open Spotlight shoppable verified videos"
                >
                  ▶ Spotlight
                </button>
                <button
                  type="button"
                  onClick={() => setShowFilters(true)}
                  className={
                    appliedFilterCount > 0
                      ? 'relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#5F3055] bg-[#F6F0F5] text-[#5F3055]'
                      : 'relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E4DCE6] bg-white text-[#655B68]'
                  }
                  aria-label="Open Collective filters"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-3.5 w-3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
                  </svg>
                  {appliedFilterCount > 0 && (
                    <span className="absolute right-0 top-0 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#5F3055] px-1 text-[8px] font-black text-white">
                      {appliedFilterCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            <div
              className={`absolute inset-0 flex items-center transition-all duration-150 ease-out ${
                filtersCollapsed
                  ? 'translate-y-0 opacity-100'
                  : 'pointer-events-none translate-y-1 opacity-0'
              }`}
            >
              <button
                type="button"
                onClick={() => setShowFilters(true)}
                className="relative flex h-8 items-center gap-1.5 rounded-full border border-[#E4DCE6] bg-white px-3 text-[11px] font-extrabold text-[#5F3055] shadow-sm active:scale-[0.97] transition-transform"
                aria-label="Open Collective filters"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
                </svg>
                <span>Filters</span>
                {appliedFilterCount > 0 && (
                  <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#5F3055] px-1 text-[9px] font-black text-white">
                    {appliedFilterCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="ml-2 flex h-8 items-center rounded-full border border-[#E4DCE6] bg-white px-3 text-[11px] font-bold text-[#5F3055]"
                aria-label="Search Collective"
              >
                ⌕ Search
              </button>
            </div>
          </div>
        </div>

        {(refreshSuggested || pendingNewPosts > 0) && (
          // Keep refresh prompt in normal flow so it cannot cover feed images.
          <div className="flex justify-center px-3 py-2">
            <button
              type="button"
              onClick={() => {
                setRefreshSuggested(false);
                setCompactControlsVisible(true);
                lastScrollDirectionRef.current = 0;
                listRef.current?.scrollTo({ top: 0, behavior: 'auto' });

                if (pendingNewPosts > 0) {
                  setTimeline((previous) => acceptTimelineUpdates(previous, feedSort));
                } else {
                  void refreshFeed();
                }
              }}
              className="rounded-full bg-[#5F3055] px-4 py-2 text-xs font-bold text-white shadow"
            >
              {pendingNewPosts > 0
                ? `${pendingNewPosts} new post${pendingNewPosts === 1 ? '' : 's'} · Show`
                : 'Check for new posts'}
            </button>
          </div>
        )}
        {showFilters && (
          <div
            className="fixed inset-0 z-[150] flex items-end bg-black/35 md:items-center md:justify-center md:p-4"
            onClick={() => setShowFilters(false)}
          >
            <div
              className="w-full max-h-[86dvh] overflow-y-auto rounded-t-[28px] bg-white p-5 md:max-w-[520px] md:rounded-[28px]"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#968A99]">
                    Collective
                  </p>
                  <h2 className="mt-1 text-xl font-black text-[#251D27]">Filters</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowFilters(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F2F6] text-xl"
                >
                  ×
                </button>
              </div>

              <div className="mt-5">
                <div className="text-xs font-extrabold text-[#4B414E]">Content</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {(
                    [
                      'All',
                      'AI Creations',
                      'Brought to Life',
                      'Reviews',
                      'Shop',
                    ] as CollectiveFilter[]
                  ).map((filter) => (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => selectContentFilter(filter)}
                      className={
                        activeFilter === filter
                          ? 'rounded-full border border-[#5F3055] bg-[#5F3055] px-3 py-2 text-xs font-extrabold text-white'
                          : 'rounded-full border border-[#E4DCE6] px-3 py-2 text-xs font-extrabold text-[#655B68]'
                      }
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-5">
                <div className="text-xs font-extrabold text-[#4B414E]">For</div>
                <div className="mt-2 flex gap-2">
                  {['', 'Men', 'Women'].map((gender) => (
                    <button
                      key={gender || 'Everyone'}
                      type="button"
                      onClick={() => setSelectedGender(gender)}
                      className={
                        selectedGender === gender
                          ? 'rounded-full border border-[#5F3055] bg-[#F6F0F5] px-3 py-2 text-xs font-extrabold text-[#5F3055]'
                          : 'rounded-full border border-[#E4DCE6] px-3 py-2 text-xs font-extrabold text-[#655B68]'
                      }
                    >
                      {gender || 'Everyone'}
                    </button>
                  ))}
                </div>
              </div>

              {outfitOptions.length > 0 && (
                <div className="mt-5">
                  <div className="text-xs font-extrabold text-[#4B414E]">Outfit</div>
                  <select
                    value={selectedOutfit}
                    onChange={(event) => {
                      setSelectedOutfit(event.target.value);
                      setSelectedSubOutfit('');
                    }}
                    className="mt-2 w-full rounded-2xl border border-[#E4DCE6] bg-white px-4 py-3 text-sm"
                  >
                    <option value="">All outfits</option>
                    {outfitOptions.map((outfit) => (
                      <option key={outfit} value={outfit}>
                        {outfit}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {subOutfitOptions.length > 0 && (
                <div className="mt-4">
                  <div className="text-xs font-extrabold text-[#4B414E]">Sub-outfit / style</div>
                  <select
                    value={selectedSubOutfit}
                    onChange={(event) => setSelectedSubOutfit(event.target.value)}
                    className="mt-2 w-full rounded-2xl border border-[#E4DCE6] bg-white px-4 py-3 text-sm"
                  >
                    <option value="">All styles</option>
                    {subOutfitOptions.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  value={selectedCountry}
                  onChange={(event) => {
                    setSelectedCountry(event.target.value);
                    setSelectedCity('');
                  }}
                  className="w-full rounded-2xl border border-[#E4DCE6] bg-white px-4 py-3 text-sm"
                >
                  <option value="">All countries</option>
                  {countries.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </select>
                <select
                  value={selectedCity}
                  onChange={(event) => setSelectedCity(event.target.value)}
                  className="w-full rounded-2xl border border-[#E4DCE6] bg-white px-4 py-3 text-sm"
                >
                  <option value="">All cities</option>
                  {cities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-6 flex gap-2">
                <button
                  type="button"
                  onClick={clearFilters}
                  disabled={appliedFilterCount === 0}
                  className="flex-1 rounded-2xl border border-[#DED5E0] py-3 text-sm font-extrabold text-[#5F3055] disabled:opacity-40"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => setShowFilters(false)}
                  className="flex-1 rounded-2xl bg-[#5F3055] py-3 text-sm font-extrabold text-white"
                >
                  Show {filteredData.length}
                </button>
              </div>
            </div>
          </div>
        )}

        {shouldShowCollectiveDesignSkeleton(activeFilter, loading, data.length) &&
          (activeFilter !== 'All' || visibleAllPosts.length === 0) && (
            <div className="space-y-4 px-3 py-3 md:px-0" aria-label="Loading Collective">
              {[0, 1].map((item) => (
                <div
                  key={item}
                  className="overflow-hidden rounded-[26px] border border-[#E6DEE9] bg-white"
                >
                  <div className="relative aspect-[4/5] w-full bg-[#EEE9EF] md:aspect-[16/10]">
                    <GlassMediaLoader />
                  </div>
                  <div className="space-y-2 p-4">
                    <div className="h-3 w-1/3 rounded-full bg-[#EEE9EF]" />
                    <div className="h-3 w-2/3 rounded-full bg-[#F3EFF4]" />
                  </div>
                </div>
              ))}
            </div>
          )}
        {activeFilter !== 'Shop' && activeFilter !== 'Reviews' && feedError && (
          <div
            role="alert"
            className="mx-3 rounded-2xl border border-[#EDD3D7] bg-[#FFF7F8] p-4 text-sm text-[#9D4C5C]"
          >
            {feedError}
            <button
              type="button"
              onClick={() => void refreshFeed()}
              className="ml-2 font-bold underline"
            >
              Retry
            </button>
          </div>
        )}
        {!loading &&
          !feedError &&
          data.length === 0 &&
          activeFilter !== 'Shop' &&
          activeFilter !== 'Reviews' &&
          (activeFilter !== 'All' ||
            (sourceReadiness.allSettled &&
              visibleAllPosts.length === 0 &&
              reviewCards.length === 0)) && (
            <div className="w-full text-center text-gray-500 py-12">No collective items yet.</div>
          )}
        {!loading &&
          data.length > 0 &&
          filteredData.length === 0 &&
          activeFilter !== 'Shop' &&
          activeFilter !== 'Reviews' &&
          (activeFilter !== 'All' ||
            (sourceReadiness.allSettled &&
              visibleAllPosts.length === 0 &&
              reviewCards.length === 0 &&
              catalogPosts.length === 0)) && (
            <div className="mx-3 rounded-[24px] border border-[#E5DDE7] bg-white p-7 text-center md:mx-0">
              <div className="text-sm font-extrabold text-[#342B36]">No matching posts</div>
              <div className="mt-1 text-xs text-[#827785]">
                Try another filter or clear the current filters.
              </div>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 rounded-xl border border-[#DED5E0] px-4 py-2.5 text-xs font-extrabold text-[#5F3055]"
              >
                Clear filters
              </button>
              {pageInfo && !pageInfo.lastPage && onLoadMore && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => onLoadMore()}
                  className="ml-2 mt-4 rounded-xl border border-[#DED5E0] px-4 py-2.5 text-xs font-extrabold text-[#5F3055] disabled:opacity-40"
                >
                  {loading ? 'Loading…' : 'Load more posts'}
                </button>
              )}
            </div>
          )}
        {activeFilter === 'Shop' && (
          <CollectiveCatalogPosts
            key={`shop-${feedSort}-${shopRefreshVersion}`}
            posts={[]}
            browseAll
            feedSort={feedSort}
            scrollRootRef={listRef}
            onOpenBusiness={openDesignerStable}
          />
        )}
        {activeFilter === 'Reviews' && (
          <CollectiveVerifiedReviewCards
            reviews={reviewCards}
            loading={verifiedReviewLoading}
            error={verifiedReviewError}
            more={verifiedReviewMore}
            onMore={() => void loadVerifiedReviews(verifiedReviewPage + 1, feedSort)}
            onShop={shopReview}
            onBusiness={openReviewBusiness}
            onDetails={setReviewDetails}
          />
        )}
        {activeFilter === 'All'
          ? visibleAllPosts.map((entry, index) => (
              <div
                id={
                  entry.kind === 'design'
                    ? `collective-post-${entry.item.id}`
                    : `collective-review-${entry.review.id}`
                }
                key={entry.key}
                className="scroll-mt-12"
              >
                {entry.kind === 'review' ? (
                  <CollectiveVerifiedReviewCard
                    review={entry.review}
                    onShop={shopReview}
                    onBusiness={openReviewBusiness}
                    onDetails={setReviewDetails}
                  />
                ) : (
                  <CollectiveCard
                    item={entry.item}
                    priority={index === 0}
                    revealMedia={true}
                    onOpenDesigner={openDesignerStable}
                    onOpenBusinessCreation={onOpenBusinessCreation}
                    onFindBusinesses={onFindBusinesses}
                  />
                )}
              </div>
            ))
          : filteredData.map((item, index) => (
              <div id={`collective-post-${item.id}`} key={item.id} className="scroll-mt-12">
                <CollectiveCard
                  item={item}
                  priority={index === 0}
                  revealMedia={true}
                  onOpenDesigner={openDesignerStable}
                  onOpenBusinessCreation={onOpenBusinessCreation}
                  onFindBusinesses={onFindBusinesses}
                />
              </div>
            ))}
        {activeFilter === 'All' && !reviewsReady && verifiedReviewLoading && (
          <div role="status" className="px-3 py-2 text-center text-xs text-[#827785]">
            Loading more posts…
          </div>
        )}
        {activeFilter === 'All' && reviewsReady && verifiedReviewError && (
          <div
            role="alert"
            className="mx-3 my-2 rounded-xl bg-[#FFF7F8] p-3 text-xs text-[#9D4C5C]"
          >
            {verifiedReviewError}
            <button
              type="button"
              onClick={() => void loadVerifiedReviews(0, 'latest')}
              className="ml-2 font-bold underline"
            >
              Retry reviews
            </button>
          </div>
        )}
        {/* Catalog remains a separate backend-paged source until a unified
            server cursor exists. Put it AFTER loaded Latest cards so a delayed
            catalog fetch never shifts a reader's current post downward. */}
        {activeFilter === 'All' && (
          <CollectiveCatalogPosts
            key={`all-catalog-${feedSort}`}
            posts={catalogPosts.slice(0, 2)}
            browseAll={false}
            feedSort={feedSort}
            onOpenBusiness={openDesignerStable}
          />
        )}
        {activeFilter !== 'Shop' &&
          activeFilter !== 'Reviews' &&
          autoPagingStalled &&
          pagingVisibleCount > 0 &&
          pageInfo &&
          !pageInfo.lastPage &&
          onLoadMore && (
            <div className="flex justify-center px-3 pb-3">
              <button
                type="button"
                disabled={loading}
                onClick={() => onLoadMore()}
                className="rounded-xl border border-[#DED5E0] px-4 py-2.5 text-xs font-bold text-[#5F3055] disabled:opacity-40"
              >
                {loading ? 'Loading…' : 'Load more posts'}
              </button>
            </div>
          )}
        {activeFilter !== 'Shop' && activeFilter !== 'Reviews' && (
          <div ref={pageSentinelRef} aria-hidden="true" className="h-1" />
        )}
        {activeFilter !== 'Shop' && activeFilter !== 'Reviews' && loading && data.length > 0 && (
          <div className="flex items-center justify-center py-4 text-sm text-gray-500">
            Loading more…
          </div>
        )}
      </div>
      <CollectiveSpotlight
        open={spotlightOpen}
        suspended={Boolean(reviewToShop || reviewDetails)}
        reviews={videosToDisplay}
        loading={spotlightLoading}
        error={spotlightError}
        more={spotlightMore}
        onMore={() => void loadSpotlight(spotlightPage + 1)}
        onClose={() => setSpotlightOpen(false)}
        onShop={shopReview}
        onBusiness={openReviewBusiness}
        onDetails={setReviewDetails}
      />
      <CollectiveReviewDetailsSheet
        review={reviewDetails}
        onClose={() => setReviewDetails(null)}
        onBusiness={openReviewBusiness}
        onShop={shopReview}
      />
      <CollectiveReviewShopSheet review={reviewToShop} onClose={() => setReviewToShop(null)} />
      {searchOpen && (
        <section
          role="dialog"
          aria-modal="true"
          aria-label="Search Collective"
          onTouchStart={(event) => event.stopPropagation()}
          onTouchMove={(event) => event.stopPropagation()}
          onTouchEnd={(event) => event.stopPropagation()}
          className="fixed inset-0 z-[210] flex flex-col bg-white pb-[calc(5rem+env(safe-area-inset-bottom))]"
        >
          <div className="flex shrink-0 gap-2 border-b border-[#ECE4ED] p-3">
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search loaded Collective posts"
              aria-label="Search loaded Collective posts"
              className="min-w-0 flex-1 rounded-xl border border-[#DFD3E1] px-3 py-3 text-sm"
            />
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="rounded-xl px-3 text-sm font-bold text-[#5F3055]"
            >
              Cancel
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <p className="text-xs leading-5 text-[#817586]">
              Search currently checks the {data.length} posts loaded on this device. Full public
              search will require a backend search index; missing results do not mean a design is
              unpublished.
            </p>
            {searchQuery.trim() ? (
              <>
                <h3 className="mt-4 text-sm font-bold">
                  {searchMatches.length} results in loaded posts
                </h3>
                <div className="mt-2 space-y-2">
                  {searchMatches.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectSearchResult(item)}
                      className="flex w-full items-center gap-3 rounded-xl border border-[#E9E1EA] p-2 text-left"
                    >
                      {item.images?.[0] && (
                        <img
                          src={
                            resolvePublishedPreviewUrl(
                              item.thumbnailUrls?.[0] || item.displayUrls?.[0],
                              process.env.REACT_APP_BASE_API_URL || ''
                            ) || publicPortfolioImageSrc(item.images[0])
                          }
                          onError={(event) => {
                            const original = item.images[0];

                            if (original && event.currentTarget.src !== original) {
                              event.currentTarget.src = original;
                              console.warn(
                                '[Fiza CDN] Collective search preview unavailable; using original',
                                {
                                  postId: item.id,
                                }
                              );
                            }
                          }}
                          alt=""
                          loading="lazy"
                          className="h-14 w-12 rounded-lg object-contain"
                        />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-bold">
                          {item.catalogName || getCollectiveOutfit(item) || 'AI design'}
                        </span>
                        <span className="block truncate text-xs text-[#827587]">
                          {item.userInfo?.fullName || item.portfolioUserName || 'Fiza creator'}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p className="mt-5 text-sm text-[#9B8C9C]">
                Try a design name, category, business username or city.
              </p>
            )}
            {pageInfo && !pageInfo.lastPage && (
              <button
                type="button"
                disabled={loading}
                onClick={() => onLoadMore?.()}
                className="mt-5 w-full rounded-xl border border-[#DACBDD] px-4 py-3 text-xs font-bold text-[#5F3055] disabled:opacity-40"
              >
                {loading ? 'Loading…' : 'Load more posts to search'}
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
};

export default Collective;
