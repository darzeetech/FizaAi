import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  FaArrowRight,
  FaCompass,
  FaFilter,
  FaMagic,
  FaMapMarkerAlt,
  FaSearch,
  FaShoppingBag,
  FaStar,
  FaStore,
} from 'react-icons/fa';

import type { Portfolio } from './Lookbook';
import { matchesExploreLocation } from './exploreLocationFilter';
import { shouldPrefetchExploreDirectoryPage } from './exploreDirectoryPaging';
import { useBusinessBackNavigation } from './businessBackNavigation';
import TrustedBusinessBadge from '../../features/fiza-business/TrustedBusinessBadge';
import DarzeePreferredBadge from '../../features/fiza-business/DarzeePreferredBadge';
import { isDarzeePreferred } from '../../features/fiza-business/darzeePreferred';
import PublicCommerceReviews, {
  type ReviewRating,
} from '../../features/commerce/reviews/PublicCommerceReviews';
import { isTrustedBusiness } from '../../features/fiza-business/trustedBusiness';
import { isImageReady, markImageReady } from '../../features/fiza-data/imagePreload';
import { resolvePublicDirectoryCardPreview } from './publicDirectoryCardPreview';
import { publicBusinessProfileSrc } from './publicBusinessProfileCdn';
import GlassMediaLoader from '../../features/fiza-media/GlassMediaLoader';
import {
  freshBusinessRatings,
  missingBusinessRatings,
  type CachedBusinessRating,
} from '../../features/fiza-data/incrementalBusinessRatings';

const loadLookbook = () => import('./Lookbook');
const Lookbook = React.lazy(loadLookbook);

function BusinessDetailFallback() {
  return (
    <div className="min-h-[100dvh] w-full bg-white px-3 pt-3">
      <div className="relative h-[52dvh] min-h-[380px] overflow-hidden rounded-[28px] bg-[#EEE9EF]">
        <GlassMediaLoader />
      </div>
      <div className="relative z-10 -mt-20 rounded-[28px] border border-[#ECE5EE] bg-white p-4 shadow-[0_14px_34px_rgba(31,24,61,0.10)]">
        <div className="flex items-center gap-3">
          <div className="relative h-14 w-14 overflow-hidden rounded-2xl bg-[#EEE9EF]">
            <GlassMediaLoader />
          </div>
          <div className="flex-1 space-y-2">
            <div className="h-4 w-2/5 rounded-full bg-[#EEE9EF]" />
            <div className="h-3 w-1/4 rounded-full bg-[#F3EFF4]" />
          </div>
        </div>
      </div>
    </div>
  );
}

type PageInfo = {
  currentPage?: number;
  totalPages?: number;
  totalItems?: number;
  lastPage?: boolean;
};

type Props = {
  portfolios: Portfolio[];
  loading?: boolean;
  loadingMore?: boolean;
  selected?: Portfolio | null;
  onSelect: (portfolio: Portfolio) => void;
  onRefresh?: () => void | Promise<void>;
  onLoadMore?: () => void;
  onWarmBusiness?: (username: string) => void;
  searchTerm?: string;
  onSearchChange?: (value: string) => void;
  onNavigationVisibilityChange?: (visible: boolean) => void;
  pageInfo?: PageInfo;
  onAskFiza?: () => void;
  onOpenCollective?: () => void;
  onReturnToSection?: (section: string) => void;
  openBusinessUsername?: string | null;
  onBusinessOpenChange?: (open: boolean, username?: string) => void;
  businessReturnSection?: string;
  onBusinessReturnSectionChange?: (section: '' | 'Favorites' | 'Collective') => void;
  savedScrollTop?: number;
  onScrollTopChange?: (scrollTop: number) => void;
  /** docs/fiza-public-scroll-modern-share-qa-20261118.md: public route owns desktop scroll. */
  publicScrollRoot?: boolean;
};

const FILTERS = ['All', 'Men', 'Women'] as const;
type ExploreFilter = (typeof FILTERS)[number];

function SmoothBusinessImage({
  src,
  fallbackSrc,
  fallbackLabel = '',
  alt = '',
  className = '',
  eager = false,
}: {
  src?: string | null;
  fallbackSrc?: string | null;
  fallbackLabel?: string;
  alt?: string;
  className?: string;
  eager?: boolean;
}) {
  const initialSrc = src || fallbackSrc || '';
  const [activeSrc, setActiveSrc] = useState(initialSrc);
  const [loaded, setLoaded] = useState(isImageReady(initialSrc));
  const [failed, setFailed] = useState(!initialSrc);

  useEffect(() => {
    const next = src || fallbackSrc || '';
    setActiveSrc(next);
    setLoaded(isImageReady(next));
    setFailed(!next);
  }, [src, fallbackSrc]);

  // docs/fiza-image-delivery-performance-20261208.md: fall back only on an actual
  // image error, not a slow preview request that is still downloading.

  if (failed || !activeSrc) {
    return (
      <div
        className={`${className} flex items-center justify-center bg-gradient-to-br from-[#EEE8F2] via-[#F8F5F8] to-[#EDE7F0] text-[#6B5D70]`}
      >
        {fallbackLabel ? (
          <span className="text-lg font-black">{fallbackLabel.charAt(0).toUpperCase()}</span>
        ) : (
          <FaStore size={22} />
        )}
      </div>
    );
  }

  const visible = loaded;

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#EEE8F2] via-[#F8F5F8] to-[#EDE7F0] ${className}`}
    >
      {!visible && <GlassMediaLoader />}
      <img
        src={activeSrc}
        alt={alt}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => {
          markImageReady(activeSrc);
          setLoaded(true);
        }}
        onError={() => {
          if (fallbackSrc && activeSrc !== fallbackSrc) {
            setActiveSrc(fallbackSrc);
            setLoaded(false);

            return;
          }

          setFailed(true);
        }}
        className={`h-full w-full object-cover transition-opacity duration-300 ease-out ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}

function portfolioExploreCover(portfolio: Portfolio) {
  const raw = portfolio as Portfolio & Record<string, any>;
  const avatar = String(portfolio.profilePictureUrl || '').trim();
  const suppliedCover = String(portfolio.coverPictureUrl || '').trim();

  if (suppliedCover && suppliedCover !== avatar) {
    return suppliedCover;
  }

  const directImages = [
    ...(Array.isArray(raw.images) ? raw.images : []),
    ...(Array.isArray(raw.portfolioImages) ? raw.portfolioImages : []),
    ...(Array.isArray(raw.portfolio_images) ? raw.portfolio_images : []),
  ].filter((value): value is string => typeof value === 'string');

  const outfitImages = Array.isArray(raw.outfit_details)
    ? raw.outfit_details.flatMap((group: any) =>
        Array.isArray(group?.portfolio_outfits)
          ? group.portfolio_outfits.flatMap((outfit: any) =>
              Array.isArray(outfit?.image_url) ? outfit.image_url : []
            )
          : []
      )
    : [];

  return (
    [...directImages, ...outfitImages]
      .map((url) => String(url || '').trim())
      .find((url) => Boolean(url) && url !== avatar) || ''
  );
}

function portfolioContentScore(portfolio: Portfolio) {
  const raw = portfolio as Portfolio & Record<string, any>;
  const numericCandidates = [
    raw.portfolioImageCount,
    raw.portfolio_image_count,
    raw.portfolioOutfitCount,
    raw.portfolio_outfit_count,
    raw.outfitCount,
    raw.outfit_count,
    raw.totalPortfolioImages,
    raw.total_portfolio_images,
  ]
    .map((value) => Number(value))
    .filter((value) => Number.isFinite(value) && value > 0);

  const arrayCandidates = [
    raw.portfolioImages,
    raw.portfolio_images,
    raw.portfolioOutfits,
    raw.portfolio_outfits,
    raw.outfits,
    raw.images,
  ]
    .filter(Array.isArray)
    .map((value: any[]) => value.length);

  const nestedOutfitCount = Array.isArray(raw.outfit_details)
    ? raw.outfit_details.reduce((total: number, group: any) => {
        if (!Array.isArray(group?.portfolio_outfits)) {
          return total;
        }

        return (
          total +
          group.portfolio_outfits.reduce((groupTotal: number, outfit: any) => {
            const imageCount = Array.isArray(outfit?.image_url) ? outfit.image_url.length : 1;

            return groupTotal + Math.max(imageCount, 1);
          }, 0)
        );
      }, 0)
    : 0;

  const contentCount = Math.max(0, ...numericCandidates, ...arrayCandidates, nestedOutfitCount);
  const completeness =
    Number(Boolean(portfolio.coverPictureUrl)) * 0.2 +
    Number(Boolean(portfolio.profilePictureUrl)) * 0.1 +
    Number(Boolean(portfolio.about?.trim())) * 0.05;

  return contentCount * 10 + completeness;
}

function businessLocation(portfolio: Portfolio) {
  return [portfolio.city, portfolio.country].filter(Boolean).join(', ');
}

function normalizeGender(value: string) {
  return value.trim().toLowerCase();
}

function matchesGender(portfolio: Portfolio, filter: ExploreFilter) {
  if (filter === 'All') {
    return true;
  }

  const genders = (portfolio.genders ?? []).map(normalizeGender);

  if (filter === 'Men') {
    return genders.some((gender) => ['male', 'men', 'man'].includes(gender));
  }

  return genders.some((gender) => ['female', 'women', 'woman'].includes(gender));
}

export default function MarketplaceExplore({
  portfolios,
  loading = false,
  loadingMore = false,
  selected = null,
  onSelect,
  onRefresh,
  onLoadMore,
  onWarmBusiness,
  searchTerm = '',
  onSearchChange,
  onNavigationVisibilityChange,
  pageInfo,
  onAskFiza,
  onOpenCollective,
  onReturnToSection,
  openBusinessUsername = null,
  onBusinessOpenChange,
  businessReturnSection = '',
  onBusinessReturnSectionChange,
  savedScrollTop = 0,
  onScrollTopChange,
  publicScrollRoot = false,
}: Props) {
  // Public shared pages scroll inside the standalone public-layout viewport;
  // the authenticated Fiza dashboard retains its original window semantics.
  const findDesktopScrollRoot = () =>
    publicScrollRoot
      ? document.querySelector<HTMLElement>('[data-public-explore-scroll-root="true"]')
      : null;
  const readDesktopScrollTop = () => findDesktopScrollRoot()?.scrollTop ?? window.scrollY;

  const [activeFilter, setActiveFilter] = useState<ExploreFilter>('All');
  const businessOpen = Boolean(openBusinessUsername && selected);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [reviewFilter, setReviewFilter] = useState<'any' | 'reviewed' | '4plus'>('any');
  const [ratingsByUsername, setRatingsByUsername] = useState<Record<string, ReviewRating>>({});
  const [ratingsLoading, setRatingsLoading] = useState(true);
  const [ratingsError, setRatingsError] = useState(false);
  const [ratingsRevision, setRatingsRevision] = useState(0);
  const ratingCacheRef = useRef<Map<string, CachedBusinessRating<ReviewRating>>>(new Map());
  const RATING_TTL_MS = 90_000;

  useEffect(() => {
    const onReviewSaved = () => {
      // Verified reviews change both rating count and the filter decisions.
      ratingCacheRef.current.clear();
      setRatingsByUsername({});
      setRatingsRevision((revision) => revision + 1);
    };
    window.addEventListener('fiza:reviews-updated', onReviewSaved);

    return () => window.removeEventListener('fiza:reviews-updated', onReviewSaved);
  }, []);

  const allRatingNames = useMemo(
    () => Array.from(new Set(portfolios.map((p) => p.userName).filter(Boolean))).join(','),
    [portfolios]
  );

  // docs/fiza-qa-batched-shop-ratings-explore-v1.md:
  // Explore's existing business-rating batch API is retained, but newly
  // paginated business cards must not refetch all earlier business ratings.
  useEffect(() => {
    let active = true;
    const usernames = allRatingNames ? allRatingNames.split(',') : [];
    const apiBase = String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');

    if (!usernames.length || !apiBase) {
      setRatingsByUsername({});
      setRatingsLoading(false);

      return;
    }
    const cached = freshBusinessRatings(usernames, ratingCacheRef.current, Date.now());
    setRatingsByUsername(cached);
    const missing = missingBusinessRatings(usernames, ratingCacheRef.current, Date.now());

    if (missing.length === 0) {
      setRatingsLoading(false);
      setRatingsError(false);

      return;
    }
    setRatingsLoading(true);
    setRatingsError(false);
    const chunks: string[][] = [];
    for (let i = 0; i < missing.length; i += 50) {
      chunks.push(missing.slice(i, i + 50));
    }
    void Promise.all(
      chunks.map(async (chunk) => {
        const query = chunk.map(encodeURIComponent).join(',');
        const response = await fetch(
          `${apiBase}/customer/commerce/reviews/business/ratings?usernames=${query}`,
          { headers: { Accept: 'application/json' } }
        );

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        return response.json() as Promise<Record<string, ReviewRating>>;
      })
    )
      .then((parts) => {
        if (!active) {
          return;
        }
        const received = Object.assign({}, ...parts) as Record<string, ReviewRating>;
        const until = Date.now() + RATING_TTL_MS;
        for (const name of missing) {
          const summary = received[name];

          if (summary && Number.isSafeInteger(summary.count)) {
            ratingCacheRef.current.set(name, { value: summary, expiresAt: until });
          }
        }
        setRatingsByUsername(freshBusinessRatings(usernames, ratingCacheRef.current, Date.now()));
      })
      .catch(() => {
        if (active) {
          setRatingsError(true);
        }
      })
      .finally(() => {
        if (active) {
          setRatingsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [allRatingNames, ratingsRevision]);
  const exploreListRef = useRef<HTMLDivElement | null>(null);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);
  // docs/fiza-explore-shop-pagination-v1.md: never drain pages while the feed is idle.
  const [hasScrolledForPaging, setHasScrolledForPaging] = useState(savedScrollTop > 96);
  const exploreScrollTopRef = useRef(savedScrollTop);
  const restoreExploreScrollRef = useRef(false);
  const [highlightedBusiness, setHighlightedBusiness] = useState<string | null>(null);

  useEffect(() => {
    if (!highlightedBusiness) {
      return;
    }

    const timer = window.setTimeout(() => setHighlightedBusiness(null), 2000);

    return () => window.clearTimeout(timer);
  }, [highlightedBusiness]);
  const restoreSectionScrollRef = useRef(true);
  const businessCardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const exploreAnchorRef = useRef<{
    username: string;
    viewportTop: number;
    scrollTop: number;
  } | null>(null);
  const pullStartYRef = useRef<number | null>(null);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    if (!businessOpen || !selected?.userName) {
      return;
    }

    onBusinessOpenChange?.(true, selected.userName);
  }, [businessOpen, selected?.userName, onBusinessOpenChange]);

  const countryOptions = useMemo(
    () =>
      Array.from(
        new Set(
          portfolios
            .map((portfolio) => portfolio.country?.trim())
            .filter((country): country is string => Boolean(country))
        )
      ).sort((a, b) => a.localeCompare(b)),
    [portfolios]
  );

  const cityOptions = useMemo(
    () =>
      Array.from(
        new Set(
          portfolios
            .filter((portfolio) => matchesExploreLocation(portfolio.country, selectedCountry))
            .map((portfolio) => portfolio.city?.trim())
            .filter((city): city is string => Boolean(city))
        )
      ).sort((a, b) => a.localeCompare(b)),
    [portfolios, selectedCountry]
  );

  const visiblePortfolios = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    const matches = portfolios.filter((portfolio) => {
      if (!matchesGender(portfolio, activeFilter)) {
        return false;
      }

      if (!matchesExploreLocation(portfolio.country, selectedCountry)) {
        return false;
      }

      if (!matchesExploreLocation(portfolio.city, selectedCity)) {
        return false;
      }

      if (reviewFilter !== 'any') {
        const summary = ratingsByUsername[portfolio.userName];

        if (!summary || summary.count < 1 || summary.average == null) {
          return false;
        }

        if (reviewFilter === '4plus' && summary.average < 4) {
          return false;
        }
      }

      if (!query) {
        return true;
      }

      const haystack = [
        portfolio.tailorName,
        portfolio.userName,
        portfolio.city,
        portfolio.country,
        portfolio.about,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });

    if (query) {
      return matches;
    }

    return matches
      .map((portfolio, index) => ({
        portfolio,
        index,
        score: portfolioContentScore(portfolio),
      }))
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .map(({ portfolio }) => portfolio);
  }, [
    activeFilter,
    portfolios,
    searchTerm,
    selectedCity,
    selectedCountry,
    reviewFilter,
    ratingsByUsername,
  ]);

  // docs/fiza-image-delivery-performance-20261208.md: each card reveals as its
  // own image loads; no speculative preload of full-size images or batch gate.

  const businessFilterCount =
    Number(activeFilter !== 'All') +
    Number(Boolean(selectedCountry)) +
    Number(Boolean(selectedCity)) +
    Number(reviewFilter !== 'any');
  const hasActiveFilters = businessFilterCount > 0;

  const clearFilters = () => {
    setActiveFilter('All');
    setSelectedCountry('');
    setSelectedCity('');
    setReviewFilter('any');
  };

  // docs/fiza-explore-shop-filters-qa-v2.md: bounded directory paging
  // for search text OR selected filters; never load every business eagerly.
  const filterPageRequestedRef = useRef(-1);

  useEffect(() => {
    filterPageRequestedRef.current = -1;
  }, [activeFilter, selectedCountry, selectedCity, reviewFilter, searchTerm]);

  useEffect(() => {
    const currentPage = pageInfo?.currentPage ?? 0;
    const shouldLoad = shouldPrefetchExploreDirectoryPage({
      searchText: searchTerm,
      activeFilters: hasActiveFilters,
      ratingsPending: reviewFilter !== 'any' && ratingsLoading,
      displayedCount: visiblePortfolios.length,
      loading,
      loadingMore,
      canLoadMore: Boolean(onLoadMore && pageInfo && !pageInfo.lastPage),
      currentPage,
      totalPages: pageInfo?.totalPages ?? 1,
      lastRequestedPage: filterPageRequestedRef.current,
    });

    if (businessOpen || !shouldLoad || !onLoadMore) {
      return;
    }

    const timeout = window.setTimeout(() => {
      filterPageRequestedRef.current = currentPage;
      console.debug('FIZA_EXPLORE_FILTER_PAGE', {
        page: currentPage,
        loaded: portfolios.length,
        visible: visiblePortfolios.length,
        textSearch: Boolean(searchTerm.trim()),
      });
      onLoadMore();
    }, 300);

    return () => window.clearTimeout(timeout);
  }, [
    searchTerm,
    businessOpen,
    hasActiveFilters,
    reviewFilter,
    ratingsLoading,
    visiblePortfolios.length,
    loading,
    loadingMore,
    onLoadMore,
    pageInfo?.currentPage,
    pageInfo?.totalPages,
    pageInfo?.lastPage,
    portfolios.length,
  ]);

  useEffect(() => {
    const sentinel = loadMoreSentinelRef.current;

    if (
      businessOpen ||
      !sentinel ||
      !onLoadMore ||
      loading ||
      loadingMore ||
      !hasScrolledForPaging ||
      !pageInfo ||
      pageInfo.lastPage ||
      (pageInfo.currentPage ?? 0) + 1 >= (pageInfo.totalPages ?? 1)
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onLoadMore();
        }
      },
      { root: window.innerWidth >= 768 ? null : exploreListRef.current, rootMargin: '120px 0px' }
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [
    businessOpen,
    loading,
    loadingMore,
    hasScrolledForPaging,
    onLoadMore,
    pageInfo?.currentPage,
    pageInfo?.lastPage,
    pageInfo?.totalPages,
  ]);

  const returnSection = businessReturnSection;

  const openBusiness = (portfolio: Portfolio) => {
    const scroller = exploreListRef.current;
    // docs/fiza-explore-scroll-public-discovery-v1.md: desktop scrolls the
    // document; mobile uses the nested Explore feed. Save the correct one.
    const scrollTop =
      window.innerWidth >= 768
        ? readDesktopScrollTop()
        : scroller?.scrollTop ?? exploreScrollTopRef.current;
    const card = businessCardRefs.current.get(portfolio.userName);

    exploreScrollTopRef.current = scrollTop;
    exploreAnchorRef.current = {
      username: portfolio.userName,
      viewportTop: card?.getBoundingClientRect().top ?? 0,
      scrollTop,
    };
    onScrollTopChange?.(scrollTop);

    onBusinessReturnSectionChange?.('');

    onSelect(portfolio);
    onBusinessOpenChange?.(true, portfolio.userName);
    onNavigationVisibilityChange?.(true);
  };

  const closeBusinessState = () => {
    const section = returnSection;

    if (!section) {
      restoreExploreScrollRef.current = true;
    }

    onBusinessOpenChange?.(false);
    onBusinessReturnSectionChange?.('');
    onNavigationVisibilityChange?.(true);

    if (section) {
      onReturnToSection?.(section);
    }
  };

  const closeBusiness = useBusinessBackNavigation(businessOpen, closeBusinessState);

  useLayoutEffect(() => {
    if (businessOpen) {
      return;
    }

    const scroller = exploreListRef.current;

    if (!scroller) {
      return;
    }

    const returningFromBusiness = restoreExploreScrollRef.current;

    if (!returningFromBusiness && !restoreSectionScrollRef.current) {
      return;
    }

    const desktop = window.innerWidth >= 768;
    const anchor = returningFromBusiness ? exploreAnchorRef.current : null;
    const fallbackTop = anchor?.scrollTop ?? savedScrollTop ?? 0;

    // Restore exactly once on entry/return, not on each page of new businesses.
    // Never reset the document to zero while a desktop reader is scrolling.
    const restoreTop = (top: number) => {
      if (desktop) {
        const publicRoot = findDesktopScrollRoot();

        if (publicRoot) {
          publicRoot.scrollTop = top;
        } else {
          window.scrollTo(0, top);
        }
      } else {
        scroller.scrollTop = top;
      }
    };
    restoreTop(fallbackTop);

    let finalTop = desktop ? readDesktopScrollTop() : scroller.scrollTop;

    if (anchor) {
      const card = businessCardRefs.current.get(anchor.username);

      if (card) {
        const delta = card.getBoundingClientRect().top - anchor.viewportTop;
        finalTop = Math.max(0, finalTop + delta);
        restoreTop(finalTop);
        finalTop = desktop ? readDesktopScrollTop() : scroller.scrollTop;
        setHighlightedBusiness(anchor.username);
      }
    }

    exploreScrollTopRef.current = finalTop;
    onScrollTopChange?.(finalTop);
    exploreAnchorRef.current = null;
    restoreExploreScrollRef.current = false;
    restoreSectionScrollRef.current = false;
  }, [businessOpen, savedScrollTop, visiblePortfolios.length, onScrollTopChange, publicScrollRoot]);

  useEffect(() => {
    if (businessOpen || window.innerWidth < 768) {
      return;
    }
    // docs/fiza-public-scroll-modern-share-qa-20261118.md: listen to the
    // actual public scroll container rather than window when shared.
    const root = findDesktopScrollRoot();
    const target = root || window;
    const onDesktopScroll = () => {
      const top = root ? root.scrollTop : window.scrollY;

      if (top > 96) {
        setHasScrolledForPaging(true);
      }
      exploreScrollTopRef.current = top;
      onScrollTopChange?.(top);
    };
    target.addEventListener('scroll', onDesktopScroll, { passive: true });

    return () => target.removeEventListener('scroll', onDesktopScroll);
  }, [businessOpen, onScrollTopChange, publicScrollRoot]);

  useEffect(() => {
    if (!businessOpen || !selected || !hasActiveFilters) {
      return;
    }

    const stillMatches = visiblePortfolios.some(
      (portfolio) => portfolio.userName === selected.userName
    );

    if (!stillMatches && visiblePortfolios.length > 0) {
      onSelect(visiblePortfolios[0]);
    }
  }, [businessOpen, hasActiveFilters, onSelect, selected?.userName, visiblePortfolios]);

  const filtersModal = showFilters ? (
    <div
      className="fixed inset-0 z-[500] flex items-end justify-center bg-[#1C1520]/40 md:items-center md:px-4"
      onClick={() => setShowFilters(false)}
    >
      <div
        className="w-full rounded-t-[28px] bg-white p-5 shadow-[0_-12px_40px_rgba(32,25,35,0.14)] md:max-w-[520px] md:rounded-[28px] md:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#968A99]">
              Explore filters
            </div>
            <div className="mt-1 text-[20px] font-black tracking-[-0.02em] text-[#251D27]">
              Narrow businesses
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowFilters(false)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E7DFE9] text-lg font-semibold text-[#756A78]"
            aria-label="Close filters"
          >
            ×
          </button>
        </div>

        <div className="mt-5">
          <div className="text-xs font-extrabold text-[#4B414E]">For</div>
          <div className="mt-2 flex gap-2">
            {FILTERS.map((filter) => (
              <button
                type="button"
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={
                  activeFilter === filter
                    ? 'rounded-full border border-[#5F3055] bg-[#5F3055] px-3.5 py-2 text-xs font-extrabold text-white'
                    : 'rounded-full border border-[#E4DCE6] bg-white px-3.5 py-2 text-xs font-extrabold text-[#655B68]'
                }
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <div className="text-xs font-extrabold text-[#4B414E]">Country</div>
          <input
            type="search"
            list="fiza-explore-country-options"
            value={selectedCountry}
            onChange={(event) => {
              setSelectedCountry(event.target.value);
              setSelectedCity('');
            }}
            placeholder="All countries · type to filter"
            className="mt-2 w-full rounded-2xl border border-[#E4DCE6] bg-white px-4 py-3 text-sm text-[#2B232D] outline-none focus:border-[#A58AA0] focus:ring-2 focus:ring-[#5F3055]/10"
          />
          <datalist id="fiza-explore-country-options">
            {countryOptions.map((country) => (
              <option key={country} value={country} />
            ))}
          </datalist>
        </div>

        <div className="mt-4">
          <div className="text-xs font-extrabold text-[#4B414E]">City</div>
          <input
            type="search"
            list="fiza-explore-city-options"
            value={selectedCity}
            onChange={(event) => setSelectedCity(event.target.value)}
            placeholder="All cities · type to filter"
            className="mt-2 w-full rounded-2xl border border-[#E4DCE6] bg-white px-4 py-3 text-sm text-[#2B232D] outline-none focus:border-[#A58AA0] focus:ring-2 focus:ring-[#5F3055]/10"
          />
          <datalist id="fiza-explore-city-options">
            {cityOptions.map((city) => (
              <option key={city} value={city} />
            ))}
          </datalist>
        </div>

        <div className="mt-4">
          <div className="text-xs font-extrabold text-[#4B414E]">Verified customer reviews</div>
          <div className="mt-2 flex flex-wrap gap-2">
            {(
              [
                ['any', 'Any rating'],
                ['reviewed', 'Has verified reviews'],
                ['4plus', '★ 4.0+'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setReviewFilter(value)}
                className={
                  reviewFilter === value
                    ? 'rounded-full bg-[#5F3055] px-3.5 py-2 text-xs font-bold text-white'
                    : 'rounded-full border border-[#E4DCE6] px-3.5 py-2 text-xs font-bold text-[#5F3055]'
                }
              >
                {label}
              </button>
            ))}
          </div>
          {ratingsLoading && (
            <p className="mt-2 text-xs text-[#877D8B]">Loading verified ratings…</p>
          )}
          {ratingsError && (
            <p className="mt-2 text-xs text-[#877D8B]">
              Ratings are temporarily unavailable; rating filters cannot be applied.
            </p>
          )}
        </div>

        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={clearFilters}
            disabled={!hasActiveFilters}
            className="flex-1 rounded-2xl border border-[#DED5E0] bg-white px-4 py-3 text-sm font-extrabold text-[#5F3055] disabled:cursor-default disabled:opacity-40"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => setShowFilters(false)}
            className="flex-1 rounded-2xl bg-[#5F3055] px-4 py-3 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(95,48,85,0.18)]"
          >
            Show {visiblePortfolios.length} of {portfolios.length} loaded
          </button>
        </div>
      </div>
    </div>
  ) : null;

  const businessPortfolios =
    selected &&
    !hasActiveFilters &&
    !searchTerm.trim() &&
    !visiblePortfolios.some((portfolio) => portfolio.userName === selected.userName)
      ? [selected, ...visiblePortfolios]
      : visiblePortfolios;

  if (businessOpen && selected) {
    return (
      <>
        <Suspense fallback={<BusinessDetailFallback />}>
          <Lookbook
            portfolios={businessPortfolios}
            loading={loading}
            loadingMore={loadingMore}
            selected={selected}
            onSelect={onSelect}
            onRefresh={onRefresh}
            onLoadMore={onLoadMore}
            onNavigationVisibilityChange={onNavigationVisibilityChange}
            searchTerm={searchTerm}
            onSearchChange={onSearchChange}
            pageInfo={pageInfo}
            initialOpenSelected
            onMarketplaceBack={closeBusiness}
            marketplaceBackLabel={returnSection || 'Businesses'}
            businessFilterCount={businessFilterCount}
            onOpenBusinessFilters={() => setShowFilters(true)}
          />
        </Suspense>
        {filtersModal}
      </>
    );
  }
  const handlePullStart = (event: React.TouchEvent<HTMLDivElement>) => {
    const scrollTop = exploreListRef.current?.scrollTop ?? 0;

    if (scrollTop > 2 || isRefreshing || businessOpen) {
      pullStartYRef.current = null;

      return;
    }

    pullStartYRef.current = event.touches[0]?.clientY ?? null;
  };

  const handlePullMove = (event: React.TouchEvent<HTMLDivElement>) => {
    const startY = pullStartYRef.current;
    const currentY = event.touches[0]?.clientY;
    const scrollTop = exploreListRef.current?.scrollTop ?? 0;

    if (startY === null || currentY === undefined || scrollTop > 2 || businessOpen) {
      setPullDistance(0);

      return;
    }

    setPullDistance(Math.max(0, Math.min(72, (currentY - startY) * 0.42)));
  };

  const handlePullEnd = async () => {
    const shouldRefresh = pullDistance >= 48 && Boolean(onRefresh) && !isRefreshing;

    pullStartYRef.current = null;
    setPullDistance(0);

    if (!shouldRefresh) {
      return;
    }

    setIsRefreshing(true);

    try {
      await Promise.resolve(onRefresh?.());
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div
      ref={exploreListRef}
      onScroll={(event) => {
        if (window.innerWidth >= 768) {
          return;
        }
        const current = event.currentTarget.scrollTop;

        if (current > 96) {
          setHasScrolledForPaging(true);
        }
        exploreScrollTopRef.current = current;
        onScrollTopChange?.(current);
      }}
      onTouchStart={handlePullStart}
      onTouchMove={handlePullMove}
      onTouchEnd={handlePullEnd}
      onTouchCancel={() => {
        pullStartYRef.current = null;
        setPullDistance(0);
      }}
      className="h-[calc(100dvh-68px)] w-full overflow-y-auto overscroll-y-contain bg-[#F8F9FB] pb-[calc(150px+env(safe-area-inset-bottom))] custom-scrollbar md:h-auto md:min-h-full md:overflow-visible md:pb-8"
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
      <div className="max-w-[1180px] mx-auto px-4 md:px-7 pt-4 md:pt-7">
        <section className="relative overflow-hidden rounded-[30px] border border-[#E8E1EA] bg-gradient-to-br from-white via-[#FCFAFD] to-[#F7F3FB] p-5 md:p-8 shadow-[0_18px_50px_rgba(46,25,42,0.07)]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#F3EEFF] px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#6557A8]">
              <FaShoppingBag size={11} />
              Fiza AI Marketplace
            </div>

            <h1 className="mt-4 max-w-[720px] text-[29px] leading-[1.08] md:text-[46px] font-black tracking-[-0.035em] text-[#201923]">
              Discover, customize and buy from real local businesses.
            </h1>

            <p className="mt-3 max-w-[720px] text-[13px] md:text-[15px] leading-6 text-[#716775]">
              Explore businesses, products, services and custom work. Move from inspiration to a
              real Darzee-powered order without turning Fiza into a second merchant backend.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onOpenCollective}
                className="rounded-2xl bg-[#5F3055] px-4 py-3 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(95,48,85,0.20)]"
              >
                Open Collective
              </button>
              <button
                type="button"
                onClick={onAskFiza}
                className="rounded-2xl border border-[#DED4E0] bg-white px-4 py-3 text-sm font-extrabold text-[#5F3055]"
              >
                Ask Fiza
              </button>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2 md:max-w-[620px]">
              <div className="rounded-2xl border border-[#ECE5EE] bg-[#FBF9FC] px-3 py-3">
                <div className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#8F8191]">
                  Marketplace
                </div>
                <div className="mt-1 text-[12px] font-bold text-[#332A35]">Products + services</div>
              </div>
              <div className="rounded-2xl border border-[#ECE5EE] bg-[#FBF9FC] px-3 py-3">
                <div className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#8F8191]">
                  Collective
                </div>
                <div className="mt-1 text-[12px] font-bold text-[#332A35]">Social commerce</div>
              </div>
              <div className="rounded-2xl border border-[#E5E0F8] bg-[#F5F3FF] px-3 py-3">
                <div className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#766AA7]">
                  Custom
                </div>
                <div className="mt-1 text-[12px] font-bold text-[#4E46B4]">Made for you</div>
              </div>
            </div>
          </div>
        </section>

        <button
          type="button"
          onClick={onAskFiza}
          className="mt-4 w-full rounded-[24px] border border-[#E7DDE9] bg-white px-4 py-4 text-left shadow-[0_10px_28px_rgba(46,25,42,0.05)]"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#5F3055] text-white">
              <FaMagic size={17} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-extrabold text-[#29212B]">Ask Fiza</div>
              <div className="mt-0.5 text-[12px] leading-5 text-[#756B78]">
                Find the right business, compare options or structure a custom order.
              </div>
            </div>
            <FaArrowRight className="text-[#8B7C8E]" size={14} />
          </div>
        </button>

        <section className="mt-5">
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#968A99]">
                Discover
              </div>
              <h2 className="mt-1 text-[22px] font-black tracking-[-0.025em] text-[#251D27]">
                Businesses for you
              </h2>
            </div>
            <div className="hidden md:flex items-center gap-2 text-xs font-bold text-[#746A77]">
              <FaStore />
              {hasActiveFilters || searchTerm.trim()
                ? `${visiblePortfolios.length} of ${portfolios.length} loaded`
                : `${pageInfo?.totalItems ?? portfolios.length} businesses`}
            </div>
          </div>

          <div className="relative mt-4">
            <FaSearch
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#918694]"
              size={15}
            />
            <input
              value={searchTerm}
              onChange={(event) => onSearchChange?.(event.target.value)}
              placeholder="Search business, city, username or country"
              className="w-full rounded-2xl border border-[#E4DCE6] bg-white py-3.5 pl-11 pr-11 text-sm text-[#2B232D] outline-none transition-[border-color,box-shadow] duration-100 focus:border-[#A58AA0] focus:ring-2 focus:ring-[#5F3055]/10"
              aria-busy={Boolean(loading && searchTerm.trim())}
            />
            {loading && searchTerm.trim() ? (
              <span
                className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-[#D9CFDB] border-t-[#5F3055]"
                aria-label="Searching businesses"
              />
            ) : searchTerm.trim() ? (
              <button
                type="button"
                onClick={() => onSearchChange?.('')}
                className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-lg text-[#8B808E] active:bg-[#F3EEF4]"
                aria-label="Clear business search"
              >
                ×
              </button>
            ) : null}
          </div>

          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {FILTERS.map((filter) => (
              <button
                type="button"
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-extrabold transition ${
                  activeFilter === filter
                    ? 'border-[#5F3055] bg-[#5F3055] text-white'
                    : 'border-[#E4DCE6] bg-white text-[#655B68]'
                }`}
              >
                {filter}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowFilters(true)}
              className={`whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-extrabold transition ${
                businessFilterCount > 0
                  ? 'border-[#5F3055] bg-[#F6F0F5] text-[#5F3055]'
                  : 'border-[#E4DCE6] bg-white text-[#655B68]'
              }`}
            >
              <FaFilter className="mr-1 inline" size={10} />
              Filters{businessFilterCount > 0 ? ` (${businessFilterCount})` : ''}
            </button>
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] font-bold text-[#8B808E] md:hidden">
            <span>
              {hasActiveFilters || searchTerm.trim()
                ? `${visiblePortfolios.length} of ${portfolios.length} loaded`
                : `${pageInfo?.totalItems ?? portfolios.length} businesses`}
            </span>
            {(hasActiveFilters || searchTerm.trim()) && (
              <span className="text-[#5F3055]">Filtering loaded businesses</span>
            )}
          </div>

          {filtersModal}
        </section>

        {loading && portfolios.length === 0 ? (
          <div
            className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2"
            aria-label="Loading businesses"
          >
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-[26px] border border-[#E7DFE9] bg-white shadow-[0_12px_30px_rgba(46,25,42,0.04)]"
              >
                <div className="relative h-40 bg-[#EEE9EF]">
                  <GlassMediaLoader />
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl bg-[#EEE9EF]">
                      <GlassMediaLoader />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="h-4 w-2/3 animate-pulse rounded bg-[#EEE9EF]" />
                      <div className="mt-2 h-3 w-1/3 animate-pulse rounded bg-[#F2EEF3]" />
                    </div>
                  </div>
                  <div className="mt-4 h-3 w-5/6 animate-pulse rounded bg-[#F2EEF3]" />
                  <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-[#F2EEF3]" />
                </div>
              </div>
            ))}
          </div>
        ) : loading && searchTerm.trim() && visiblePortfolios.length === 0 ? (
          <div className="mt-6 rounded-[24px] border border-[#E5DDE7] bg-white p-7 text-center shadow-[0_10px_28px_rgba(46,25,42,0.04)]">
            <div className="mx-auto h-5 w-5 animate-spin rounded-full border-2 border-[#DDD4DF] border-t-[#5F3055]" />
            <div className="mt-3 text-sm font-extrabold text-[#342B36]">Searching businesses…</div>
            <div className="mt-1 text-xs text-[#827785]">
              Results will update without clearing the Explore screen.
            </div>
          </div>
        ) : visiblePortfolios.length === 0 ? (
          <div className="mt-6 rounded-[24px] border border-[#E5DDE7] bg-white p-7 text-center">
            <div className="text-sm font-extrabold text-[#342B36]">No businesses found</div>
            <div className="mt-1 text-xs text-[#827785]">
              Try a different search or clear the current filters.
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 rounded-xl border border-[#DED5E0] bg-white px-4 py-2.5 text-xs font-extrabold text-[#5F3055]"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {visiblePortfolios.map((portfolio, index) => {
              const location = businessLocation(portfolio);
              const originalCover = portfolioExploreCover(portfolio);
              const exploreCover =
                resolvePublicDirectoryCardPreview(
                  portfolio.coverPicturePreviewUrl,
                  portfolio.id,
                  'cover'
                ) || originalCover;
              const avatar =
                resolvePublicDirectoryCardPreview(
                  portfolio.profilePicturePreviewUrl,
                  portfolio.id,
                  'avatar'
                ) ||
                publicBusinessProfileSrc(
                  portfolio.profilePictureCdnUrl,
                  portfolio.profilePictureUrl
                );

              return (
                <div
                  role="button"
                  tabIndex={0}
                  key={portfolio.id}
                  ref={(node) => {
                    if (node) {
                      businessCardRefs.current.set(portfolio.userName, node);
                    } else {
                      businessCardRefs.current.delete(portfolio.userName);
                    }
                  }}
                  data-business-username={portfolio.userName}
                  data-recently-viewed={highlightedBusiness === portfolio.userName || undefined}
                  onPointerDown={() => {
                    void loadLookbook();
                    onWarmBusiness?.(portfolio.userName);
                  }}
                  onPointerEnter={() => {
                    void loadLookbook();
                    onWarmBusiness?.(portfolio.userName);
                  }}
                  onClick={() => openBusiness(portfolio)}
                  onKeyDown={(event) => {
                    if (
                      event.target === event.currentTarget &&
                      (event.key === 'Enter' || event.key === ' ')
                    ) {
                      event.preventDefault();
                      openBusiness(portfolio);
                    }
                  }}
                  className={`overflow-hidden rounded-[26px] border bg-white text-left shadow-[0_12px_30px_rgba(46,25,42,0.05)] md:transition md:hover:-translate-y-0.5 md:hover:shadow-[0_16px_36px_rgba(46,25,42,0.08)] ${
                    highlightedBusiness === portfolio.userName
                      ? 'border-[#5F3055] ring-2 ring-[#5F3055]/30'
                      : 'border-[#E7DFE9]'
                  }`}
                  style={{ contentVisibility: 'auto', containIntrinsicSize: '300px' }}
                >
                  <div className="h-40 bg-[#F0EBF1]">
                    {exploreCover ? (
                      <SmoothBusinessImage
                        src={exploreCover}
                        fallbackSrc={originalCover}
                        fallbackLabel={portfolio.tailorName || portfolio.userName}
                        eager={index < 2}
                        className="h-full w-full"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#EEE8F0] via-[#F8F5F8] to-[#EFE8F2]">
                        <span className="text-xs font-extrabold text-[#8B7F8E]">
                          Business showcase
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-4">
                    <div className="flex items-start gap-3">
                      {avatar ? (
                        <div className="h-12 w-12 overflow-hidden rounded-2xl border border-[#ECE5EE] bg-[#F3EEFF]">
                          <SmoothBusinessImage
                            src={avatar}
                            fallbackSrc={portfolio.profilePictureUrl}
                            fallbackLabel={portfolio.tailorName || portfolio.userName}
                            eager={index < 2}
                            className="h-full w-full"
                          />
                        </div>
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3EEFF] text-sm font-black text-[#66599C]">
                          {(portfolio.tailorName || portfolio.userName || '?')
                            .charAt(0)
                            .toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <div className="truncate text-[16px] font-black text-[#2A222C]">
                            {portfolio.tailorName || portfolio.userName}
                          </div>
                          {isTrustedBusiness(portfolio) && <TrustedBusinessBadge size={14} />}
                          {isDarzeePreferred(portfolio) && <DarzeePreferredBadge compact />}
                        </div>
                        <div className="mt-0.5 truncate text-[12px] font-semibold text-[#887C8B]">
                          @{portfolio.userName}
                        </div>
                        {!ratingsByUsername[portfolio.userName] && ratingsLoading ? (
                          <span className="text-[11px] text-[#877D8B]">Loading rating…</span>
                        ) : !ratingsByUsername[portfolio.userName] && ratingsError ? (
                          <span className="text-[11px] text-[#877D8B]">Rating unavailable</span>
                        ) : (
                          <PublicCommerceReviews
                            username={portfolio.userName}
                            compact
                            ratingSummary={
                              ratingsByUsername[portfolio.userName] ?? { count: 0, average: null }
                            }
                          />
                        )}
                      </div>

                      <div className="flex items-center gap-1 rounded-full bg-[#FFF7E4] px-2.5 py-1 text-[11px] font-extrabold text-[#806221]">
                        <FaStar size={10} />
                        Business
                      </div>
                    </div>

                    {portfolio.about && (
                      <p className="mt-3 line-clamp-2 text-[12px] leading-5 text-[#746A77]">
                        {portfolio.about}
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="min-w-0 text-[11px] font-semibold text-[#8B808E]">
                        {location ? (
                          <span className="flex items-center gap-1.5 truncate">
                            <FaMapMarkerAlt size={10} />
                            {location}
                          </span>
                        ) : (
                          <span className="text-[#A096A3]">Business</span>
                        )}
                      </div>

                      <span className="rounded-xl bg-[#5F3055] px-3 py-2 text-[11px] font-extrabold text-white">
                        View business
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {loadingMore && (
          <div
            className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2"
            aria-label="Loading more businesses"
          >
            {[0, 1].map((item) => (
              <div
                key={item}
                className="overflow-hidden rounded-[26px] border border-[#E7DFE9] bg-white shadow-[0_12px_30px_rgba(46,25,42,0.04)]"
              >
                <div className="relative h-40 bg-[#EEE9EF]">
                  <GlassMediaLoader />
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl bg-[#EEE9EF]">
                      <GlassMediaLoader />
                    </div>
                    <div className="flex-1">
                      <div className="h-4 w-2/3 animate-pulse rounded bg-[#EEE9EF]" />
                      <div className="mt-2 h-3 w-1/3 animate-pulse rounded bg-[#F2EEF3]" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {onLoadMore &&
          pageInfo &&
          !pageInfo.lastPage &&
          (pageInfo.currentPage ?? 0) < (pageInfo.totalPages ?? 1) && (
            <div
              ref={loadMoreSentinelRef}
              className="mt-3 flex min-h-12 items-center justify-center py-3 text-xs font-bold text-[#756A78]"
              aria-label="Load more businesses"
            >
              {loadingMore ? (
                <span className="flex items-center gap-2 text-[#756A78]">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#D8CEDA] border-t-[#5F3055]" />
                  Loading more businesses…
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setHasScrolledForPaging(true);
                    onLoadMore();
                  }}
                  className="rounded-xl border border-[#E4D9E6] bg-white px-4 py-2 text-[#5F3055]"
                >
                  Load more businesses
                </button>
              )}
            </div>
          )}

        <div className="mt-6 rounded-[24px] border border-[#E5DDE7] bg-[#F7F2F7] p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-white text-[#5F3055]">
              <FaCompass size={15} />
            </div>
            <div>
              <div className="text-[13px] font-extrabold text-[#382F3A]">
                Discovery first. Commerce when the business is connected.
              </div>
              <div className="mt-1 text-[11px] leading-5 text-[#7B707E]">
                Fiza stays the consumer layer while Darzee remains the catalog, customer, payment
                and order source of truth.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
