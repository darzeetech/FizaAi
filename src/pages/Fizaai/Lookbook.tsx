import React, { useEffect, useLayoutEffect, useMemo, useState, useRef } from 'react';
import './sidebar.css';
import { publicPortfolioImageSrc, fallbackPublicPortfolioImage } from './publicPortfolioCdn';
import {
  publicBusinessProfileSrc,
  fallbackPublicBusinessProfileImage,
} from './publicBusinessProfileCdn';
import location from '../../assets/images/location_on.png';
import person from '../../assets/images/Vector1.png';
import qr from '../../assets/images/qr_code_scanner.png';
import share from '../../assets/images/share.png';
import copy from '../../assets/images/content_copy.png';
import facebook from '../../assets/images/facebook.png';
import whatapp from '../../assets/images/whatsapp3.png';
import glove from '../../assets/images/Vector3.png';
import insta from '../../assets/images/Clip path group.png';
import upi from '../../assets/images/Frame 1000010260.png';
import map from '../../assets/images/google-maps.png';
import info1 from '../../assets/images/workflow1.png';
import info2 from '../../assets/images/workflow.png';
import portfolio from '../../assets/images/album1.png';
import portfolio1 from '../../assets/images/album.png';
import { FaHeart, FaRegHeart, FaShareAlt, FaTimes } from 'react-icons/fa';

import { api } from '../../utils/apiRequest';
import { getPublicCommerce } from '../../features/commerce/api/publicCommerceRead';
import { normalizeCustomerCommerceDetail } from '../../features/commerce/item/normalizeCustomerCommerceDetail';
import FizaBusinessShop from '../../features/commerce/catalog/FizaBusinessShop';
import PublicCommerceReviews from '../../features/commerce/reviews/PublicCommerceReviews';
import { FIZA_CACHE_TTL, requestWithCache } from '../../features/fiza-data';
import { TiArrowLeft } from 'react-icons/ti';
import { useSwipeable } from 'react-swipeable';
import { toast } from 'react-toastify';

import QRCode from 'react-qr-code';
import { commerceApiPaths, resolveCommerceBusiness } from '../../features/commerce';
import TrustedBusinessBadge from '../../features/fiza-business/TrustedBusinessBadge';
import DarzeePreferredBadge from '../../features/fiza-business/DarzeePreferredBadge';
import { isDarzeePreferred } from '../../features/fiza-business/darzeePreferred';
import { isTrustedBusiness } from '../../features/fiza-business/trustedBusiness';
import {
  getPreviewCommerceItemDetail,
  isCommercePreviewEnabled,
} from '../../features/commerce/preview/previewCommerce';

export type Portfolio = {
  id: number;
  profilePictureUrl?: string | null;
  profilePictureCdnUrl?: string | null;
  coverPictureUrl?: string | null;
  // docs/fiza-image-delivery-performance-20261208.md: additive directory previews.
  coverPicturePreviewUrl?: string | null;
  profilePicturePreviewUrl?: string | null;
  userName: string;
  tailorName: string;
  city?: string | null;
  country?: string | null;
  genders?: string[];
  about?: string | null;
  // Legacy public signal currently normalized by isTrustedBusiness().
  activeSuscription?: boolean;
  activeSubscription?: boolean;
  darzeePreferred?: boolean;
};

type PageInfo = {
  currentPage?: number;
  totalPages?: number;
  totalItems?: number;
  lastPage?: boolean;
};

const loadCommerceItemSheet = () => import('../../features/commerce/item/FizaCommerceItemSheet');
const FizaCommerceItemSheet = React.lazy(loadCommerceItemSheet);

const businessProfileCache = new Map<string, any>();
const businessFilterCache = new Map<string, any>();
const businessPortfolioCache = new Map<string, any>();

const MAX_BUSINESS_HERO_IMAGES = 8;

const preloadBusinessImage = (url: string) =>
  new Promise<string | null>((resolve) => {
    if (!url) {
      resolve(null);

      return;
    }

    const image = new Image();
    image.decoding = 'async';
    image.onload = async () => {
      try {
        if (typeof image.decode === 'function') {
          await image.decode();
        }
      } catch {
        // onload is sufficient; decode is only an extra guard against a blank frame.
      }
      resolve(url);
    };
    image.onerror = () => resolve(null);
    image.src = url;
  });

type Props = {
  portfolios: Portfolio[];
  loading?: boolean;
  loadingMore?: boolean;
  selected?: Portfolio | null;
  onSelect: (p: Portfolio) => void;
  onRefresh?: () => void;
  onLoadMore?: () => void;
  searchTerm?: string;
  onSearchChange?: (v: string) => void;
  onNavigationVisibilityChange?: (visible: boolean) => void;
  pageInfo?: PageInfo;
  className?: string;
  initialOpenSelected?: boolean;
  onMarketplaceBack?: () => void;
  marketplaceBackLabel?: string;
  businessFilterCount?: number;
  onOpenBusinessFilters?: () => void;
};

export default function Lookbook({
  portfolios,
  loading = false,
  loadingMore = false,
  selected = null,
  onSelect,
  onRefresh,
  onLoadMore,
  onSearchChange,
  onNavigationVisibilityChange,
  pageInfo,
  searchTerm = '',
  className = '',
  initialOpenSelected = false,
  onMarketplaceBack,
  marketplaceBackLabel = 'Businesses',
  businessFilterCount = 0,
  onOpenBusinessFilters,
}: Props) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const scrollDebounceRef = useRef<number | null>(null);
  const [detail, setDetail] = useState<any | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [lastFetchedUsername, setLastFetchedUsername] = useState<string | null>(null);

  const [viewStage, setViewStage] = useState<'INFO' | 'PORTFOLIO' | 'REVIEWS'>('PORTFOLIO');
  const [selectedShopItem, setSelectedShopItem] = useState<any | null>(null);
  const commerceItemRequestRef = useRef(0);

  // docs/fiza-direct-item-navigation-v1.md: never reopen an old merchant's item.
  useLayoutEffect(() => {
    setSelectedShopItem(null);

    return () => {
      commerceItemRequestRef.current += 1;
    };
  }, [selected?.userName]);

  // filters / store data state
  const [filtersData, setFiltersData] = useState<any | null>(null);

  const [selectedOutfits, setSelectedOutfits] = useState<number[]>([]);
  const [selectedSubOutfits, setSelectedSubOutfits] = useState<number[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);

  const [selectedOutfitsr, setSelectedOutfitsr] = useState<number[]>([]);

  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const profileScrollRef = useRef<HTMLDivElement | null>(null);
  const profileLastScrollTopRef = useRef(0);
  const profilePendingScrollTopRef = useRef(0);
  const profileScrollRafRef = useRef<number | null>(null);
  const businessHeaderCollapsedRef = useRef(false);

  const [businessHeaderCollapsed, setBusinessHeaderCollapsed] = useState(false);
  const [hasSeenBusinessSwipe, setHasSeenBusinessSwipe] = useState(
    () =>
      typeof window !== 'undefined' && sessionStorage.getItem('fiza_business_swipe_seen') === '1'
  );
  const [showqr, setShowqr] = useState(false);
  const [showBusinessMore, setShowBusinessMore] = useState(false);
  const [businessHeroImages, setBusinessHeroImages] = useState<string[]>([]);
  const [businessHeroIndex, setBusinessHeroIndex] = useState(0);
  const [businessHeroPreviousIndex, setBusinessHeroPreviousIndex] = useState<number | null>(null);
  const [businessHeroVisible, setBusinessHeroVisible] = useState(true);
  const [businessHeroPausedByUser, setBusinessHeroPausedByUser] = useState(false);
  const businessHeroUsernameRef = useRef('');
  const businessHeroRef = useRef<HTMLDivElement | null>(null);
  const businessHeroPauseTimerRef = useRef<number | null>(null);
  const businessHeroTransitionTimerRef = useRef<number | null>(null);
  const portfolioLoadMoreRef = useRef<HTMLDivElement | null>(null);
  const [portfolioRenderLimit, setPortfolioRenderLimit] = useState(8);

  const commerceBusiness = resolveCommerceBusiness(detail, selected?.userName || '');
  const commercePreviewEnabled = isCommercePreviewEnabled();
  // BLOCKED BY BACKEND: a boutique id alone is not permission to call protected
  // Darzee merchant routes from the browser. Normal Shop only activates after
  // the public commerce contract explicitly marks these reads customer-safe.
  // Localhost preview is a separate fixture-only visual mode and never grants
  // browser authorization to Darzee merchant APIs.
  const customerSafeCommerceEligible = Boolean(
    commerceBusiness.username &&
      commerceBusiness.boutiqueId &&
      commerceBusiness.commerceEnabled &&
      commerceBusiness.customerSafe
  );
  const hasNativeCommerce = Boolean(commercePreviewEnabled || customerSafeCommerceEligible);
  const socialHandlers =
    detail?.social_media_handlers || detail?.socialMedia || detail?.social_media || {};
  const portfolioWebsite =
    detail?.port_folio_link || detail?.portfolio_link || detail?.portfolioLink || '';

  const portfolioBaseUrl = process.env.REACT_APP_BASE_AP_URL || '';

  const businessAddress = detail?.address_details?.address;
  const businessLocationLabel = [businessAddress?.city, businessAddress?.state]
    .filter(Boolean)
    .join(', ');

  type FilteredOutfit = {
    outfit_type: string;
    portfolio_outfits: {
      id: number;
      creation_time: string;
      title: string;
      sub_outfit_name: string;
      image_url: string[];
    }[];
  };

  type FilteredOutfitsResponse = {
    outfit_details: FilteredOutfit[];
  } | null;

  const [filteredOutfits, setFilteredOutfits] = useState<FilteredOutfitsResponse>(null);
  const [filteredOutfitsLoading, setFilteredOutfitsLoading] = useState(false);
  const [filteredOutfitsError, setFilteredOutfitsError] = useState<string | null>(null);

  const totalPortfolioWorkItems = useMemo(
    () =>
      filteredOutfits?.outfit_details?.reduce(
        (total, outfit) => total + (outfit.portfolio_outfits?.length || 0),
        0
      ) || 0,
    [filteredOutfits]
  );

  const visiblePortfolioGroups = useMemo(() => {
    let remaining = portfolioRenderLimit;

    return (filteredOutfits?.outfit_details || [])
      .map((outfit) => {
        if (remaining <= 0) {
          return { ...outfit, portfolio_outfits: [] };
        }

        const visibleItems = (outfit.portfolio_outfits || []).slice(0, remaining);
        remaining -= visibleItems.length;

        return { ...outfit, portfolio_outfits: visibleItems };
      })
      .filter((outfit) => outfit.portfolio_outfits.length > 0);
  }, [filteredOutfits, portfolioRenderLimit]);

  const trustedBusiness = isTrustedBusiness(detail, detail?.base_info, selected);
  const preferredBusiness = isDarzeePreferred(detail, selected);

  const businessProfileOriginalUrl =
    detail?.base_info?.profile_picture_url || selected?.profilePictureUrl || '';
  const businessProfilePictureUrl = publicBusinessProfileSrc(
    detail?.base_info?.profile_picture_cdn_url || selected?.profilePictureCdnUrl,
    businessProfileOriginalUrl
  );

  useEffect(() => {
    setShowBusinessMore(false);

    const username = selected?.userName || '';
    businessHeroUsernameRef.current = username;

    const cardCover = String(selected?.coverPictureUrl || '').trim();
    const cardProfile = String(selected?.profilePictureUrl || '').trim();
    const cachedDetail = username ? businessProfileCache.get(username) : null;
    const cachedCover = String(cachedDetail?.base_info?.cover_picture_url || '').trim();
    const cachedProfile = String(cachedDetail?.base_info?.profile_picture_url || '').trim();

    // Never use the avatar as a hero fallback. If fetch-all accidentally returns
    // the same URL for avatar + cover, hold a stable placeholder until the
    // detailed public profile supplies the real business cover/work.
    const initialCover =
      (cachedCover && cachedCover !== cachedProfile ? cachedCover : '') ||
      (cardCover && cardCover !== cardProfile ? cardCover : '');

    if (businessHeroPauseTimerRef.current !== null) {
      window.clearTimeout(businessHeroPauseTimerRef.current);
      businessHeroPauseTimerRef.current = null;
    }

    if (businessHeroTransitionTimerRef.current !== null) {
      window.clearTimeout(businessHeroTransitionTimerRef.current);
      businessHeroTransitionTimerRef.current = null;
    }

    setBusinessHeroImages(initialCover ? [initialCover] : []);
    setBusinessHeroIndex(0);
    setBusinessHeroPreviousIndex(null);
    setBusinessHeroPausedByUser(false);
  }, [selected?.userName]);

  useEffect(() => {
    const username = selected?.userName || '';

    if (!username) {
      return;
    }

    const detailedCover = String(detail?.base_info?.cover_picture_url || '').trim();
    const detailedProfile = String(detail?.base_info?.profile_picture_url || '').trim();
    const validDetailedCover =
      detailedCover && detailedCover !== detailedProfile ? detailedCover : '';

    const detailImages = Array.isArray(detail?.images)
      ? detail.images.filter(
          (url: unknown): url is string => typeof url === 'string' && Boolean(url.trim())
        )
      : [];

    const workImages =
      filteredOutfits?.outfit_details?.flatMap((outfit) =>
        (outfit.portfolio_outfits || []).flatMap((item) =>
          Array.isArray(item.image_url) ? item.image_url : []
        )
      ) || [];

    const candidates = Array.from(
      new Set(
        [validDetailedCover, ...detailImages, ...workImages]
          .map((url) => String(url || '').trim())
          .filter(Boolean)
      )
    ).slice(0, MAX_BUSINESS_HERO_IMAGES);

    const missing = candidates.filter((url) => !businessHeroImages.includes(url)).slice(0, 3);

    if (missing.length === 0) {
      return;
    }

    let cancelled = false;

    void Promise.all(missing.map(preloadBusinessImage)).then((loaded) => {
      if (cancelled || businessHeroUsernameRef.current !== username) {
        return;
      }

      const ready = loaded.filter((url): url is string => Boolean(url));

      if (ready.length === 0) {
        return;
      }

      setBusinessHeroImages((current) => {
        const next = [...current];

        ready.forEach((url) => {
          if (!next.includes(url) && next.length < MAX_BUSINESS_HERO_IMAGES) {
            next.push(url);
          }
        });

        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [
    selected?.userName,
    detail?.base_info?.cover_picture_url,
    detail?.base_info?.profile_picture_url,
    detail?.images,
    filteredOutfits,
    businessHeroImages,
  ]);

  const showBusinessHeroImage = (nextIndex: number) => {
    if (businessHeroImages.length < 2) {
      return;
    }

    const normalized = (nextIndex + businessHeroImages.length) % businessHeroImages.length;

    if (normalized === businessHeroIndex) {
      return;
    }

    if (businessHeroTransitionTimerRef.current !== null) {
      window.clearTimeout(businessHeroTransitionTimerRef.current);
    }

    setBusinessHeroPreviousIndex(businessHeroIndex);
    setBusinessHeroIndex(normalized);

    businessHeroTransitionTimerRef.current = window.setTimeout(() => {
      setBusinessHeroPreviousIndex(null);
      businessHeroTransitionTimerRef.current = null;
    }, 320);
  };

  const pauseBusinessHeroAutoplay = () => {
    setBusinessHeroPausedByUser(true);

    if (businessHeroPauseTimerRef.current !== null) {
      window.clearTimeout(businessHeroPauseTimerRef.current);
    }

    businessHeroPauseTimerRef.current = window.setTimeout(() => {
      setBusinessHeroPausedByUser(false);
      businessHeroPauseTimerRef.current = null;
    }, 5000);
  };

  useEffect(() => {
    if (typeof window === 'undefined' || window.innerWidth >= 768) {
      setBusinessHeroVisible(true);

      return;
    }

    const hero = businessHeroRef.current;

    if (!hero || !('IntersectionObserver' in window)) {
      setBusinessHeroVisible(true);

      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setBusinessHeroVisible(Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.28));
      },
      { threshold: [0, 0.28, 0.6] }
    );

    observer.observe(hero);

    return () => observer.disconnect();
  }, [selected?.userName]);

  useEffect(() => {
    if (businessHeroImages.length < 2 || !businessHeroVisible || businessHeroPausedByUser) {
      return;
    }

    const timer = window.setTimeout(() => {
      showBusinessHeroImage(businessHeroIndex + 1);
    }, 3400);

    return () => window.clearTimeout(timer);
  }, [
    businessHeroImages.length,
    businessHeroIndex,
    businessHeroVisible,
    businessHeroPausedByUser,
    selected?.userName,
  ]);

  useEffect(() => {
    if (businessHeroIndex >= businessHeroImages.length) {
      setBusinessHeroIndex(0);
    }
  }, [businessHeroImages.length, businessHeroIndex]);

  useEffect(() => {
    setPortfolioRenderLimit(8);
  }, [selected?.userName, selectedOutfitsr, selectedSubOutfits, selectedColors]);

  useEffect(() => {
    const sentinel = portfolioLoadMoreRef.current;

    if (
      !sentinel ||
      portfolioRenderLimit >= totalPortfolioWorkItems ||
      !('IntersectionObserver' in window)
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setPortfolioRenderLimit((current) => Math.min(current + 8, totalPortfolioWorkItems));
        }
      },
      {
        root: profileScrollRef.current,
        rootMargin: '700px 0px',
      }
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [portfolioRenderLimit, totalPortfolioWorkItems, selected?.userName]);

  useEffect(() => {
    return () => {
      if (businessHeroPauseTimerRef.current !== null) {
        window.clearTimeout(businessHeroPauseTimerRef.current);
      }

      if (businessHeroTransitionTimerRef.current !== null) {
        window.clearTimeout(businessHeroTransitionTimerRef.current);
      }

      if (profileScrollRafRef.current !== null) {
        window.cancelAnimationFrame(profileScrollRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const style = document.createElement('style');
    style.dataset.fizaBusinessReadToastGuard = 'true';
    style.textContent = '.Toastify__toast--success{display:none!important;}';
    document.head.appendChild(style);

    return () => {
      style.remove();
    };
  }, []);

  const [pullStartY, setPullStartY] = useState<number | null>(null);
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const profilePullStartXRef = useRef<number | null>(null);
  const profilePullStartYRef = useRef<number | null>(null);
  const profilePullGestureRef = useRef<'idle' | 'pending' | 'vertical' | 'cancelled'>('idle');
  const profileRefreshCooldownUntilRef = useRef(0);
  const [profilePullDistance, setProfilePullDistance] = useState(0);
  const [isProfileRefreshing, setIsProfileRefreshing] = useState(false);
  const [portfolioGallery, setPortfolioGallery] = useState<{
    item: any;
    outfitType?: string;
    index: number;
  } | null>(null);

  const portfolioGalleryImages = useMemo(() => {
    const images = portfolioGallery?.item?.image_url;

    return Array.isArray(images) ? images.filter(Boolean) : [];
  }, [portfolioGallery]);

  const activePortfolioGalleryIndex =
    portfolioGalleryImages.length > 0
      ? Math.min(portfolioGallery?.index || 0, portfolioGalleryImages.length - 1)
      : 0;

  const activePortfolioGalleryImage = portfolioGalleryImages[activePortfolioGalleryIndex] || '';

  const movePortfolioGallery = (direction: 1 | -1) => {
    setPortfolioGallery((current) => {
      if (!current) {
        return current;
      }

      const images = Array.isArray(current.item?.image_url)
        ? current.item.image_url.filter(Boolean)
        : [];

      if (images.length < 2) {
        return current;
      }

      return {
        ...current,
        index: (current.index + direction + images.length) % images.length,
      };
    });
  };

  const portfolioGallerySwipeHandlers = useSwipeable({
    onSwipedLeft: ({ absX, absY }) => {
      if (absX >= 40 && absX > absY * 1.2) {
        movePortfolioGallery(1);
      }
    },
    onSwipedRight: ({ absX, absY }) => {
      if (absX >= 40 && absX > absY * 1.2) {
        movePortfolioGallery(-1);
      }
    },
    delta: 12,
    trackTouch: true,
    trackMouse: false,
    preventScrollOnSwipe: false,
  });

  useEffect(() => {
    if (!portfolioGallery || portfolioGalleryImages.length < 2) {
      return;
    }

    const next =
      portfolioGalleryImages[(activePortfolioGalleryIndex + 1) % portfolioGalleryImages.length];
    const previous =
      portfolioGalleryImages[
        (activePortfolioGalleryIndex - 1 + portfolioGalleryImages.length) %
          portfolioGalleryImages.length
      ];

    [next, previous].forEach((url) => {
      if (!url) {
        return;
      }
      const image = new Image();
      image.decoding = 'async';
      image.src = url;
    });
  }, [portfolioGallery, portfolioGalleryImages, activePortfolioGalleryIndex]);

  const businessHeroHandlers = useSwipeable({
    onSwipedLeft: ({ absX, absY }) => {
      if (businessHeroImages.length > 1 && absX >= 44 && absX > absY * 1.2) {
        pauseBusinessHeroAutoplay();
        showBusinessHeroImage(businessHeroIndex + 1);
      }
    },
    onSwipedRight: ({ absX, absY }) => {
      if (businessHeroImages.length > 1 && absX >= 44 && absX > absY * 1.2) {
        pauseBusinessHeroAutoplay();
        showBusinessHeroImage(businessHeroIndex - 1);
      }
    },
    delta: 12,
    trackTouch: true,
    trackMouse: false,
    preventScrollOnSwipe: false,
  });
  const { ref: businessHeroSwipeRef, ...businessHeroSwipeHandlers } = businessHeroHandlers;

  const setBusinessHeroNode = (node: HTMLDivElement | null) => {
    businessHeroRef.current = node;

    if (typeof businessHeroSwipeRef === 'function') {
      businessHeroSwipeRef(node);
    }
  };

  const MAX_PULL_DISTANCE = 90; // main business-list pull stretch
  const REFRESH_THRESHOLD = 60; // main business-list refresh threshold
  const MAX_PROFILE_PULL_DISTANCE = 112;
  const PROFILE_REFRESH_THRESHOLD = 88;
  const PROFILE_REFRESH_COOLDOWN_MS = 6000;

  useEffect(() => {
    const el = listRef.current;

    if (!el || !onLoadMore) {
      return;
    }

    const handleScroll = () => {
      const current = el.scrollTop;
      const previous = Number(el.dataset.lastScrollTop || '0');
      const delta = current - previous;

      if (current < 16) {
        onNavigationVisibilityChange?.(true);
      } else if (delta > 5) {
        onNavigationVisibilityChange?.(false);
      } else if (delta < -2) {
        onNavigationVisibilityChange?.(true);
      }
      el.dataset.lastScrollTop = String(current);

      if (loading || loadingMore || !pageInfo || pageInfo.lastPage) {
        return;
      }

      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 150) {
        onLoadMore();
      }
    };

    const debounced = () => {
      if (scrollDebounceRef.current) {
        window.clearTimeout(scrollDebounceRef.current);
      }
      // small debounce to avoid rapid calls
      scrollDebounceRef.current = window.setTimeout(handleScroll, 120) as unknown as number;
    };

    el.addEventListener('scroll', debounced);

    return () => {
      el.removeEventListener('scroll', debounced);

      if (scrollDebounceRef.current) {
        window.clearTimeout(scrollDebounceRef.current);
      }
    };
  }, [onLoadMore, loading, loadingMore, pageInfo?.lastPage, onNavigationVisibilityChange]);

  useEffect(() => {
    setFilteredOutfits(null);
    setFilteredOutfitsError(null);
    setFiltersData(null);
  }, [selected?.userName]);

  // Open cached business data immediately so revisits/swipes do not flash blank.
  useEffect(() => {
    const username = selected?.userName || '';
    const cached = username ? businessProfileCache.get(username) : null;

    setDetail(cached || null);
    setDetailError(null);
    setDetailLoading(Boolean(username && !cached));
    setLastFetchedUsername(cached ? username : null);

    if (!username || cached) {
      return;
    }

    void fetchByUsername(username);
  }, [selected?.userName]);

  useEffect(() => {
    const username = selected?.userName || '';
    const tailorId = detail?.tailor_id ?? undefined;

    if (!username || !tailorId) {
      return;
    }

    void fetchFiltersByUsername(username, tailorId);
  }, [selected?.userName, detail?.tailor_id]);

  useEffect(() => {
    const portfolioId = detail?.port_folio_id;

    if (!portfolioId) {
      return;
    }

    void fetchFilteredOutfits(portfolioId, selectedOutfits, selectedSubOutfits, selectedColors);
  }, [detail?.port_folio_id, selectedOutfits, selectedSubOutfits, selectedColors]);

  useEffect(() => {
    if (initialOpenSelected && selected) {
      setViewStage('PORTFOLIO');
      setShowMobilePreview(true);
    }
  }, [initialOpenSelected, selected?.userName]);

  useEffect(() => {
    if (!selected || portfolios.length === 0) {
      return;
    }

    const currentIndex = portfolios.findIndex((item) => item.userName === selected.userName);

    if (
      currentIndex >= 0 &&
      currentIndex >= portfolios.length - 2 &&
      !pageInfo?.lastPage &&
      !loadingMore
    ) {
      // Load the next Explore page only when the user reaches the end of the
      // already-known business rail. Do not prefetch two profile APIs per business.
      onLoadMore?.();
    }
  }, [selected?.userName, portfolios, pageInfo?.lastPage, loadingMore, onLoadMore]);

  const fetchByUsername = async (username: string, force = false) => {
    if (!username) {
      return;
    }

    if (!force) {
      const cached = businessProfileCache.get(username);

      if (cached) {
        setDetail(cached);
        setLastFetchedUsername(username);

        return;
      }

      if (lastFetchedUsername === username) {
        return;
      }
    }

    setDetailLoading(true);
    setDetailError(null);

    try {
      const url = `portfolio/fetch-by-username?username=${encodeURIComponent(username)}`;
      const res = await requestWithCache(
        `portfolio:profile:${username}`,
        () => api.getRequest(url),
        { ttlMs: FIZA_CACHE_TTL.businessProfile, force }
      );
      toast.dismiss('success');

      if (!res || !res.status) {
        throw new Error(res?.message || 'Failed to fetch profile');
      }

      businessProfileCache.set(username, res.data);
      setDetail(res.data);
      setLastFetchedUsername(username);
    } catch (err: any) {
      setDetailError(err?.message || 'Failed to load profile');
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  // fetch filters/store data when username changes
  const fetchFiltersByUsername = async (
    username: string,
    tailorId?: number | null,
    force = false
  ) => {
    if (!username || !tailorId) {
      // Do not invent a tailor id. Wait for the public profile response.
      return;
    }

    const cacheKey = `${username}:${tailorId}`;

    if (!force && businessFilterCache.has(cacheKey)) {
      setFiltersData(businessFilterCache.get(cacheKey));

      return;
    }

    try {
      const qs = `tailor_id=${encodeURIComponent(tailorId)}&username=${encodeURIComponent(
        username
      )}`;
      const url = `portfolio/filters?${qs}`;
      const res = await requestWithCache(`portfolio:filters:${cacheKey}`, () =>
        api.getRequest(url)
      );
      toast.dismiss('success');

      if (!res || !res.status) {
        throw new Error(res?.message || 'Failed to fetch filters');
      }

      businessFilterCache.set(cacheKey, res.data);
      setFiltersData(res.data);
    } catch (err: any) {
      setFiltersData(null);
    }
  };

  const fetchFilteredOutfits = async (
    portfolioId: number,
    selectedOutfits: any[],
    selectedSubOutfits: any[],
    selectedColors: any[],
    force = false
  ) => {
    const cacheKey = [
      portfolioId,
      selectedOutfits.join(','),
      selectedSubOutfits.join(','),
      selectedColors.join(','),
    ].join('|');

    if (!force && businessPortfolioCache.has(cacheKey)) {
      setFilteredOutfits(businessPortfolioCache.get(cacheKey));

      return;
    }

    setFilteredOutfitsLoading(true);
    setFilteredOutfitsError(null);
    try {
      const outfit_type = selectedOutfits.join(',');
      const sub_outfit = selectedSubOutfits.join(',');
      const color = selectedColors.join(',');
      const url = `portfolio/${portfolioId}/portfolio_outfit?outfit_type=${encodeURIComponent(
        outfit_type
      )}&sub_outfit=${encodeURIComponent(sub_outfit)}&color=${encodeURIComponent(color)}`;
      const res = await requestWithCache(`portfolio:outfits:${cacheKey}`, () =>
        api.getRequest(url)
      );
      toast.dismiss('success');

      if (!res || !res.status) {
        throw new Error(res?.message || 'Failed to fetch filtered outfits');
      }
      businessPortfolioCache.set(cacheKey, res.data);
      setFilteredOutfits(res.data);
    } catch (err: any) {
      setFilteredOutfitsError(err?.message || 'Failed to fetch filtered outfits');
    } finally {
      setFilteredOutfitsLoading(false);
    }
  };

  const refreshSelectedBusiness = async () => {
    const username = selected?.userName || '';

    if (!username || isProfileRefreshing) {
      return;
    }

    setIsProfileRefreshing(true);

    try {
      // Refresh the public business profile only. Filters and Work remain cached;
      // their existing effects will reuse cached data after the detail object updates.
      await fetchByUsername(username, true);
    } finally {
      setIsProfileRefreshing(false);
    }
  };

  const openCommerceItem = async (commerceItem: any, mode: 'details' | 'customize') => {
    const request = ++commerceItemRequestRef.current;

    if (!customerSafeCommerceEligible && !commercePreviewEnabled) {
      toast.error('Shop is waiting for the customer-safe commerce API.');

      return;
    }

    if (!commercePreviewEnabled && commerceBusiness.username !== selected?.userName) {
      toast.error('Business profile is still loading. Please try again.');

      return;
    }

    void loadCommerceItemSheet().catch(() => undefined);

    if (commercePreviewEnabled && commerceItem?.previewOnly) {
      setSelectedShopItem({
        ...getPreviewCommerceItemDetail(commerceItem),
        currency: commerceBusiness.currency || commerceItem?.currency || '',
        mode,
      });

      return;
    }

    const backendId =
      commerceItem?.id ??
      commerceItem?.readymade_id ??
      commerceItem?.custom_outfit_id ??
      commerceItem?.customOutfitId;

    if (!backendId) {
      setSelectedShopItem({
        ...commerceItem,
        commerceItem: true,
        currency: commerceBusiness.currency || commerceItem?.currency || '',
        mode,
      });

      return;
    }

    try {
      const isService = commerceItem?.type === 'service';
      const res = await getPublicCommerce(
        isService
          ? commerceApiPaths.customerServiceDetails(
              commerceBusiness.username,
              backendId,
              'COLLECTIVE'
            )
          : commerceApiPaths.customerProductDetails(
              commerceBusiness.username,
              backendId,
              'COLLECTIVE'
            )
      );

      // getPublicCommerce throws on request failure and always returns data
      // on success; a null-response check is unreachable under its contract.
      if (request !== commerceItemRequestRef.current) {
        return;
      }
      const payload = res.data;
      const normalized = normalizeCustomerCommerceDetail(
        commerceItem,
        payload,
        isService ? 'service' : 'product'
      );
      setSelectedShopItem({
        ...normalized,
        currency: commerceBusiness.currency || normalized.currency || '',
        mode,
      });
    } catch (err: any) {
      if (request === commerceItemRequestRef.current) {
        toast.error(err?.message || 'Unable to load item details');
        // Never open a stripped-down item that skips real options or variants.
        setSelectedShopItem(null);
      }
    }
  };

  const handleMapClick = () => {
    // Optional chaining protects from null/undefined errors
    const lat = detail?.address_details?.address?.lat;
    const lon = detail?.address_details?.address?.lon;

    if (lat && lon) {
      const googleMapsUrl = `https://www.google.com/maps?q=${lat},${lon}`;
      window.open(googleMapsUrl, '_blank');
    } else {
      alert('Location details are not available.');
    }
  };

  const handleCopyClick = () => {
    const ap = process.env.REACT_APP_BASE_AP_URL;
    navigator.clipboard.writeText(`${portfolioBaseUrl}designer/${selected?.userName || ''}`);
    alert('Link copied to clipboard!');
  };

  const handleShareClick = () => {
    const ap = process.env.REACT_APP_BASE_AP_URL;

    if (navigator.share) {
      navigator
        .share({
          title: 'Check Portfolio',
          url: `${portfolioBaseUrl}designer/${selected?.userName || ''}`,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(`${portfolioBaseUrl}designer/${selected?.userName || ''}`);
      alert('Link copied! Native share is not supported in this browser.');
    }
  };

  const getPortfolioWhatsAppNumber = () => {
    const raw = String(socialHandlers?.whatsapp || '').trim();
    const digits = raw.replace(/\D/g, '');

    if (!digits) {
      return '';
    }

    if (raw.startsWith('+')) {
      return digits;
    }

    const country = String(selected?.country || '')
      .trim()
      .toLowerCase();
    const countryDialCodes: Record<string, string> = {
      india: '91',
      mexico: '52',
      'united states': '1',
      usa: '1',
      canada: '1',
      'united kingdom': '44',
      uk: '44',
      australia: '61',
      singapore: '65',
      'united arab emirates': '971',
      uae: '971',
    };

    const dialCode = countryDialCodes[country];

    if (dialCode && !digits.startsWith(dialCode)) {
      return `${dialCode}${digits}`;
    }

    return digits;
  };

  const openPortfolioWhatsApp = (item: any, outfitType?: string) => {
    const phoneNumber = getPortfolioWhatsAppNumber();
    const firstImage = Array.isArray(item?.image_url) ? item.image_url[0] : item?.image_url;
    const portfolioLink = portfolioWebsite
      ? portfolioWebsite.startsWith('http')
        ? portfolioWebsite
        : `https://${portfolioWebsite}`
      : '';

    const reference = firstImage || portfolioLink;
    const messageParts = [
      `Hi, I'm interested in "${item?.title || 'this design'}"${
        outfitType ? ` (${outfitType})` : ''
      } that I found on Fiza AI by Darzee.`,
      reference ? `Listing: ${reference}` : '',
    ].filter(Boolean);

    const encodedMessage = encodeURIComponent(messageParts.join('\n'));

    if (phoneNumber) {
      window.open(`https://wa.me/${phoneNumber}?text=${encodedMessage}`, '_blank');

      return;
    }

    window.open(`https://wa.me/?text=${encodedMessage}`, '_blank');
  };

  const handleUPIPayment = () => {
    const paymentLink = socialHandlers?.upi;
    const upiPaymentLink = `http://www.upi.me/pay?pa=${paymentLink}`;
    // Try opening in new window first
    const paymentWindow = window.open(upiPaymentLink, '_blank');

    // Fallback to direct location change if window.open fails
    if (!paymentWindow) {
      window.location.href = upiPaymentLink;
    }
  };

  // eslint-disable-next-line no-console
  // console.log(filtersData, filtersError, selectedOutfits, selectedColors);

  // // eslint-disable-next-line no-console
  // console.log(selectedOutfits, selectedSubOutfits, selectedColors);

  // // eslint-disable-next-line no-console
  // console.log(filteredOutfits);

  // docs/fiza-saved-hub-redesign-qa-v1.md: keep Explore business saves in sync.
  const toggleBusinessFavorite = async () => {
    if (!detail?.port_folio_id) {
      return;
    }

    const previousFav = Boolean(detail.fav);
    const nextFav = !previousFav;

    // Optimistic UI: the heart responds immediately; rollback only on failure.
    setDetail((prev: any) => (prev ? { ...prev, fav: nextFav } : prev));

    try {
      const response = await api.putRequest(
        previousFav
          ? `portfolio/remove-from-fav?portfolioId=${detail.port_folio_id}`
          : `portfolio/add-to-fav?portfolioId=${detail.port_folio_id}`,
        {},
        false
      );

      if (response?.status === false) {
        throw new Error(response?.message || 'Favorite update failed');
      }
      window.dispatchEvent(
        new CustomEvent('fiza:favorites-changed', {
          detail: { kind: 'business', id: detail.port_folio_id, saved: nextFav },
        })
      );
    } catch {
      setDetail((prev: any) => (prev ? { ...prev, fav: previousFav } : prev));
    }
  };

  const markBusinessSwipeSeen = () => {
    setHasSeenBusinessSwipe(true);

    if (typeof window !== 'undefined') {
      sessionStorage.setItem('fiza_business_swipe_seen', '1');
    }
  };
  const getSelectedBusinessIndex = () =>
    portfolios.findIndex((portfolioItem) => portfolioItem.userName === selected?.userName);

  const resetBusinessScroll = () => {
    businessHeaderCollapsedRef.current = false;
    setBusinessHeaderCollapsed(false);
    profileScrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSwipeLeft = () => {
    const currentIndex = getSelectedBusinessIndex();
    const nextIndex = currentIndex + 1;

    if (currentIndex < 0 || nextIndex >= portfolios.length) {
      if (!pageInfo?.lastPage && !loadingMore) {
        onLoadMore?.();
      }

      return;
    }

    markBusinessSwipeSeen();
    resetBusinessScroll();
    onSelect(portfolios[nextIndex]);
  };

  const handleSwipeRight = () => {
    const currentIndex = getSelectedBusinessIndex();
    const prevIndex = currentIndex - 1;

    if (currentIndex <= 0 || prevIndex < 0) {
      return;
    }

    markBusinessSwipeSeen();
    resetBusinessScroll();
    onSelect(portfolios[prevIndex]);
  };

  const isHorizontalSwipeLocked = (event: { target: EventTarget | null }) => {
    const target = event.target as HTMLElement | null;

    return Boolean(target?.closest?.('[data-horizontal-swipe-lock="true"]'));
  };

  const SWIPE_TRIGGER_DISTANCE = 96;

  const handlers = useSwipeable({
    onSwipedLeft: ({ absX, absY, event }) => {
      if (!isHorizontalSwipeLocked(event) && absX >= SWIPE_TRIGGER_DISTANCE && absX > absY * 1.35) {
        handleSwipeLeft();
      }
    },
    onSwipedRight: ({ absX, absY, event }) => {
      if (!isHorizontalSwipeLocked(event) && absX >= SWIPE_TRIGGER_DISTANCE && absX > absY * 1.35) {
        handleSwipeRight();
      }
    },
    delta: 12,
    trackTouch: true,
    trackMouse: false,
    preventScrollOnSwipe: false,
  });
  const { ref: swipeableRef, ...swipeHandlers } = handlers;

  const setProfileScrollNode = (node: HTMLDivElement | null) => {
    profileScrollRef.current = node;

    if (typeof swipeableRef === 'function') {
      swipeableRef(node);
    }
  };

  useLayoutEffect(() => {
    const scroller = profileScrollRef.current;

    if (!scroller) {
      return;
    }

    scroller.scrollTop = 0;
    profileLastScrollTopRef.current = 0;
    profilePendingScrollTopRef.current = 0;
    businessHeaderCollapsedRef.current = false;
    setBusinessHeaderCollapsed(false);
    onNavigationVisibilityChange?.(true);
  }, [selected?.userName]);

  const isMobile = typeof window !== 'undefined' ? window.innerWidth < 768 : false;

  const handlePullStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isMobile || !onRefresh) {
      return;
    }

    if (!listRef.current) {
      return;
    }

    if (isRefreshing) {
      return;
    }

    // only start if we’re at the very top of the list
    if (listRef.current.scrollTop !== 0) {
      return;
    }

    const touch = e.touches[0];
    setPullStartY(touch.clientY);
    setPullDistance(0);
  };

  const handlePullMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isMobile || pullStartY === null || !onRefresh) {
      return;
    }

    if (!listRef.current) {
      return;
    }

    if (isRefreshing) {
      return;
    }

    // if user has scrolled down, cancel pull
    if (listRef.current.scrollTop > 0) {
      setPullStartY(null);
      setPullDistance(0);

      return;
    }

    const touch = e.touches[0];
    const diff = touch.clientY - pullStartY;

    // only care about pulling *down*
    if (diff > 0) {
      // prevent the browser's native "bounce"
      e.preventDefault();
      const clamped = Math.min(diff, MAX_PULL_DISTANCE);
      setPullDistance(clamped);
    } else {
      setPullDistance(0);
    }
  };

  const handlePullEnd = async () => {
    if (!isMobile || pullStartY === null || !onRefresh) {
      setPullStartY(null);
      setPullDistance(0);

      return;
    }

    const shouldRefresh = pullDistance >= REFRESH_THRESHOLD;

    setPullStartY(null);

    if (shouldRefresh) {
      try {
        setIsRefreshing(true);

        // works whether onRefresh is sync or async
        await Promise.resolve(onRefresh());
      } finally {
        setIsRefreshing(false);
        setPullDistance(0);
      }
    } else {
      setPullDistance(0);
    }
  };

  const resetProfilePullGesture = () => {
    profilePullStartXRef.current = null;
    profilePullStartYRef.current = null;
    profilePullGestureRef.current = 'idle';
    setProfilePullDistance(0);
  };

  const handleProfilePullStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const atTop = (profileScrollRef.current?.scrollTop ?? 0) <= 0;
    const coolingDown = Date.now() < profileRefreshCooldownUntilRef.current;

    if (!isMobile || isProfileRefreshing || !atTop || coolingDown) {
      resetProfilePullGesture();

      return;
    }

    const touch = e.touches[0];

    profilePullStartXRef.current = touch?.clientX ?? null;
    profilePullStartYRef.current = touch?.clientY ?? null;
    profilePullGestureRef.current = 'pending';
    setProfilePullDistance(0);
  };

  const handleProfilePullMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const startX = profilePullStartXRef.current;
    const startY = profilePullStartYRef.current;

    if (
      !isMobile ||
      startX === null ||
      startY === null ||
      isProfileRefreshing ||
      profilePullGestureRef.current === 'cancelled'
    ) {
      return;
    }

    if ((profileScrollRef.current?.scrollTop ?? 0) > 0) {
      profilePullGestureRef.current = 'cancelled';
      setProfilePullDistance(0);

      return;
    }

    const touch = e.touches[0];
    const deltaX = (touch?.clientX ?? startX) - startX;
    const deltaY = (touch?.clientY ?? startY) - startY;
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);

    if (profilePullGestureRef.current === 'pending' && Math.max(absX, absY) >= 14) {
      if (deltaY > 0 && absY > absX * 1.55) {
        profilePullGestureRef.current = 'vertical';
      } else {
        profilePullGestureRef.current = 'cancelled';
        setProfilePullDistance(0);

        return;
      }
    }

    if (profilePullGestureRef.current !== 'vertical') {
      return;
    }

    if (deltaY <= 0) {
      profilePullGestureRef.current = 'cancelled';
      setProfilePullDistance(0);

      return;
    }

    setProfilePullDistance(Math.min(Math.max(0, (deltaY - 10) * 0.58), MAX_PROFILE_PULL_DISTANCE));
  };

  const handleProfilePullEnd = async () => {
    const isVerticalPull = profilePullGestureRef.current === 'vertical';
    const shouldRefresh =
      isMobile &&
      isVerticalPull &&
      !isProfileRefreshing &&
      Date.now() >= profileRefreshCooldownUntilRef.current &&
      profilePullDistance >= PROFILE_REFRESH_THRESHOLD;

    profilePullStartXRef.current = null;
    profilePullStartYRef.current = null;
    profilePullGestureRef.current = 'idle';

    if (!shouldRefresh) {
      setProfilePullDistance(0);

      return;
    }

    profileRefreshCooldownUntilRef.current = Date.now() + PROFILE_REFRESH_COOLDOWN_MS;

    try {
      await refreshSelectedBusiness();
    } finally {
      setProfilePullDistance(0);
    }
  };

  return (
    <div
      className={`w-full flex gap-4 md:px-4 md:p-2 bg-[#F8F9FB] ${
        initialOpenSelected ? 'md:max-w-[1240px] md:mx-auto' : ''
      } ${className}`}
    >
      <aside
        ref={listRef}
        onTouchStart={handlePullStart}
        onTouchMove={handlePullMove}
        onTouchEnd={handlePullEnd}
        className={`${
          initialOpenSelected
            ? 'hidden'
            : showMobilePreview
              ? 'hidden md:block md:w-[30%]'
              : 'md:w-[30%] w-full'
        } w-full max-h-[calc(100vh-72px)] custom-scrollbar overflow-y-auto md:border border-[#ECE9F8] md:rounded-3xl md:p-4 px-4 pt-4 pb-24 bg-[#F8F9FB] md:bg-white md:shadow-[0_12px_34px_rgba(31,24,61,0.05)]`}
      >
        {/* Pull-to-refresh indicator (mainly for mobile) */}
        <div
          className="flex items-center justify-center text-xs text-gray-500 overflow-hidden transition-[height] duration-150"
          style={{ height: pullDistance }}
        >
          {isRefreshing
            ? 'Refreshing...'
            : pullDistance >= REFRESH_THRESHOLD
              ? 'Release to refresh'
              : pullDistance > 0
                ? 'Pull to refresh'
                : ''}
        </div>

        <div className="flex items-end justify-between mb-4">
          <div>
            <p className="md:hidden text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#8B7F8E] mb-1">
              Local discovery
            </p>
            <h3 className="font-extrabold text-[#18111C] text-[24px] md:text-lg tracking-[-0.02em]">
              Explore
            </h3>
            <p className="text-xs text-[#7A707D] mt-1">
              Discover local businesses, browse their work and shop what they offer
            </p>
          </div>
          <div className="fle items-center gap-2 hidden ">
            {onRefresh && (
              <button
                onClick={onRefresh}
                className="text-sm px-2 py-1 bg-gray-100 rounded"
                title="Refresh"
              >
                Refresh
              </button>
            )}
          </div>
        </div>

        <div className="relative mb-3">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-base text-[#6C5CE7]">
            ⌕
          </span>
          <input
            value={searchTerm}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Search businesses, products or designers"
            className="w-full text-[#25223A] pl-10 pr-3 py-3.5 rounded-2xl bg-white md:bg-[#F8F7FC] border border-[#E6DEE9] text-sm font-[400] placeholder-[#8E8A9E] outline-none focus:ring-2 focus:ring-[#5F3055]/10 focus:border-[#8D6A86] transition"
          />
        </div>

        {loading && portfolios.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin h-8 w-8 border-t-2 border-b-2 border-[#79539f] rounded-full" />
          </div>
        ) : portfolios.length === 0 ? (
          <div className="text-center text-gray-500 py-8">No portfolios found</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-4">
            {portfolios.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  onSelect(p);
                  setViewStage('PORTFOLIO');
                  setShowMobilePreview(true);
                  onNavigationVisibilityChange?.(true);
                }}
                className={`group w-full text-left flex flex-col items-start overflow-hidden border rounded-[22px] transition-all duration-200 bg-white ${
                  selected?.id === p.id
                    ? 'border-[#8D6A86] ring-2 ring-[#5F3055]/10 shadow-[0_12px_28px_rgba(41,20,35,0.08)]'
                    : 'border-[#E6DEE9] shadow-[0_8px_22px_rgba(41,20,35,0.05)] hover:border-[#D4C4D2] md:hover:-translate-y-0.5'
                }`}
              >
                {p.coverPictureUrl && (
                  <div className="md:hidden w-full h-[148px] bg-[#F1EBF2] overflow-hidden">
                    <img
                      loading="lazy"
                      decoding="async"
                      src={publicPortfolioImageSrc(p.coverPictureUrl)}
                      onError={(event) =>
                        fallbackPublicPortfolioImage(event.currentTarget, p.coverPictureUrl)
                      }
                      alt=""
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                  </div>
                )}

                <div className="flex items-center justify-start gap-3 w-full px-4 pt-4">
                  {p.profilePictureUrl ? (
                    <img
                      loading="lazy"
                      decoding="async"
                      src={publicBusinessProfileSrc(p.profilePictureCdnUrl, p.profilePictureUrl)}
                      onError={(event) =>
                        fallbackPublicBusinessProfileImage(
                          event.currentTarget,
                          p.profilePictureCdnUrl,
                          p.profilePictureUrl
                        )
                      }
                      alt={p.tailorName}
                      className="w-12 h-12 rounded-2xl object-cover flex-shrink-0 border border-[#ECE9F8]"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-[#F0EEFF] flex items-center justify-center flex-shrink-0">
                      <span className="text-sm font-semibold text-gray-700">
                        {(p.tailorName && p.tailorName.charAt(0).toUpperCase()) || '?'}
                      </span>
                    </div>
                  )}
                  <div>
                    <div className="font-[700] font-inter text-[.95rem] text-[#25223A]">
                      {p.tailorName}
                    </div>
                    <div className="text-[.75rem] text-[#8E8A9E] font-[500] font-inter">
                      {p.userName}
                    </div>
                  </div>
                </div>

                <div className="flex-1 w-full px-4 pb-4">
                  {p.about && (
                    <p className="text-[13px] leading-5 text-[#655C68] mt-3 line-clamp-2">
                      {p.about}
                    </p>
                  )}

                  <div className="text-xs flex items-center text-gray-400 mt-3 gap-2">
                    <img src={location} alt="location" className="h-5 md:h-5 aspect-auto" />
                    {p.city || p.country ? (
                      <span className="text-[#41423C] font-inter">
                        {p.city || ''} {p.city && p.country ? ', ' : ''} {p.country || ''}
                      </span>
                    ) : (
                      <span>Location not provided</span>
                    )}

                    <div className="flex gap-2 flex-wrap ml-2">
                      {p.genders && p.genders.length > 0 ? (
                        p.genders.map((g) => (
                          <span
                            key={g}
                            className="text-[10px] flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#F5EEF6] text-[#5F3055] font-bold"
                          >
                            <img src={person} alt="person" className="h-3 md:h-4 aspect-auto" />
                            {g === 'MALE' ? 'Men' : g === 'FEMALE' ? 'Women' : g}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs px-2 py-1 rounded-full hidden bg-gray-100 text-gray-700"></span>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        {loadingMore && portfolios.length > 0 && (
          <div className="flex items-center justify-center py-3">
            <div className="animate-spin h-5 w-5 border-t-2 border-b-2 border-[#79539f] rounded-full" />
            <div className="ml-2 text-sm text-gray-600">Loading more...</div>
          </div>
        )}

        {onLoadMore &&
          pageInfo &&
          (pageInfo.currentPage ?? 0) < (pageInfo.totalPages ?? 1) &&
          !pageInfo.lastPage && (
            <div className="mt-3 text-center hidden">
              <button
                onClick={onLoadMore}
                className="px-4 py-2 bg-[#79539f] text-white rounded-md text-sm"
              >
                Load more
              </button>
            </div>
          )}

        <div className="w-full h-[80px] md:hidden block"></div>
      </aside>

      <section
        className={`${
          initialOpenSelected ? 'w-full md:block' : showMobilePreview ? 'w-full' : 'md:block hidden'
        } flex-1 border-0 md:border border-[#ECE9F8] rounded-none md:rounded-3xl md:p-5 p-0 bg-white h-fit ${
          initialOpenSelected ? 'md:max-h-none' : 'md:max-h-[calc(100vh-72px)]'
        } shadow-none md:shadow-[0_12px_34px_rgba(31,24,61,0.05)]`}
      >
        {initialOpenSelected && selected && (
          <div className="hidden md:flex items-center justify-between gap-4 mb-4">
            <button
              type="button"
              onClick={() => {
                setShowMobilePreview(false);
                onMarketplaceBack?.();
                onNavigationVisibilityChange?.(true);
              }}
              className="inline-flex items-center gap-2 rounded-2xl border border-[#E6DEE9] bg-white px-4 py-2.5 text-sm font-extrabold text-[#5F3055] hover:bg-[#FAF7FB]"
            >
              <TiArrowLeft size={18} />
              Back to {marketplaceBackLabel}
            </button>
            <div className="text-xs font-bold text-[#8B7F8E]">Fiza AI Marketplace</div>
          </div>
        )}

        {!selected ? (
          <div className="flex items-center justify-center h-full text-gray-500">
            Select a portfolio on the left to view details
          </div>
        ) : (
          <div
            ref={setProfileScrollNode}
            {...(showMobilePreview && isMobile ? swipeHandlers : {})}
            onTouchStart={(event) => {
              (swipeHandlers as any).onTouchStart?.(event);
              handleProfilePullStart(event);
            }}
            onTouchMove={(event) => {
              (swipeHandlers as any).onTouchMove?.(event);
              handleProfilePullMove(event);
            }}
            onTouchEnd={(event) => {
              (swipeHandlers as any).onTouchEnd?.(event);
              void handleProfilePullEnd();
            }}
            onTouchCancel={() => {
              resetProfilePullGesture();
            }}
            onScroll={(event) => {
              if (!showMobilePreview || !isMobile) {
                return;
              }

              profilePendingScrollTopRef.current = event.currentTarget.scrollTop;

              if (profileScrollRafRef.current !== null) {
                return;
              }

              profileScrollRafRef.current = window.requestAnimationFrame(() => {
                const current = profilePendingScrollTopRef.current;
                const delta = current - profileLastScrollTopRef.current;

                if (!businessHeaderCollapsedRef.current && current > 340) {
                  businessHeaderCollapsedRef.current = true;
                  setBusinessHeaderCollapsed(true);
                } else if (businessHeaderCollapsedRef.current && current < 120) {
                  businessHeaderCollapsedRef.current = false;
                  setBusinessHeaderCollapsed(false);
                }

                if (current < 16) {
                  onNavigationVisibilityChange?.(true);
                } else if (delta > 7) {
                  onNavigationVisibilityChange?.(false);
                } else if (delta < -4) {
                  onNavigationVisibilityChange?.(true);
                }

                profileLastScrollTopRef.current = current;
                profileScrollRafRef.current = null;
              });
            }}
            className={`w-full h-[calc(100dvh-72px)] flex flex-col md:flex-row md:gap-6 gap-2 relative overflow-y-auto overscroll-y-contain scrollbar-hide pb-24 md:pb-0 ${
              initialOpenSelected
                ? 'md:h-auto md:min-h-[calc(100vh-140px)] md:overflow-visible'
                : 'md:h-screen md:custom-scrollbar'
            }`}
          >
            <div
              className="md:hidden flex shrink-0 items-center justify-center overflow-hidden text-xs font-bold text-[#756A78] transition-[height] duration-150"
              style={{ height: isProfileRefreshing ? 44 : profilePullDistance }}
            >
              {isProfileRefreshing
                ? 'Refreshing business...'
                : profilePullDistance >= PROFILE_REFRESH_THRESHOLD
                  ? 'Release to refresh'
                  : profilePullDistance > 0
                    ? 'Pull to refresh'
                    : ''}
            </div>

            {detailError && (
              <div className="mx-3 mt-2 flex items-center justify-between gap-3 rounded-2xl border border-[#F0DDE2] bg-[#FFF7F8] px-3.5 py-3 text-xs text-[#76545D] md:mx-0">
                <span className="min-w-0 flex-1">Some business details could not be loaded.</span>
                <button
                  type="button"
                  onClick={() => {
                    if (selected?.userName) {
                      void fetchByUsername(selected.userName, true);
                    }
                  }}
                  className="shrink-0 rounded-xl bg-white px-3 py-2 font-extrabold text-[#5F3055] shadow-sm"
                >
                  Retry
                </button>
              </div>
            )}

            {businessHeaderCollapsed && (
              <div className="md:hidden sticky top-0 z-50 flex items-center gap-3 border-b border-[#EEE8F0] bg-white/95 px-3 py-2.5 backdrop-blur">
                <button
                  type="button"
                  onClick={() => {
                    setShowMobilePreview(false);
                    onMarketplaceBack?.();
                    onNavigationVisibilityChange?.(true);
                  }}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F5F2F6]"
                  aria-label="Back to businesses"
                >
                  <TiArrowLeft className="size-6" />
                </button>
                {businessProfilePictureUrl ? (
                  <img
                    src={publicPortfolioImageSrc(businessProfilePictureUrl)}
                    onError={(event) =>
                      fallbackPublicBusinessProfileImage(
                        event.currentTarget,
                        detail?.base_info?.profile_picture_cdn_url ||
                          selected?.profilePictureCdnUrl,
                        businessProfileOriginalUrl
                      )
                    }
                    alt=""
                    loading="eager"
                    decoding="async"
                    className="h-9 w-9 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F0EEFF] text-sm font-bold text-[#5F3055]">
                    {selected.tailorName?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <div className="truncate text-sm font-extrabold text-[#25223A]">
                      {selected.tailorName}
                    </div>
                    {trustedBusiness && <TrustedBusinessBadge size={13} />}
                    {preferredBusiness && <DarzeePreferredBadge compact />}
                  </div>
                  <div className="truncate text-[11px] text-[#8E8A9E]">@{selected.userName}</div>
                </div>
                {onOpenBusinessFilters && (
                  <button
                    type="button"
                    onClick={onOpenBusinessFilters}
                    className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#F5F2F6] text-[#5F3055]"
                    aria-label="Filter businesses"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-4 w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
                    </svg>
                    {businessFilterCount > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#5F3055] px-1 text-[9px] font-black text-white">
                        {businessFilterCount}
                      </span>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleShareClick}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F5F2F6]"
                  aria-label="Share business"
                >
                  <img src={share} alt="" className="h-4 w-4 object-contain" />
                </button>
              </div>
            )}

            {/* Left: owner & meta */}
            <div className="relative flex h-fit w-full flex-col gap-4 overflow-visible rounded-none border-0 border-[#ECE9F8] bg-white pt-2 md:sticky md:top-[88px] md:flex md:w-[40%] md:self-start md:overflow-hidden md:rounded-3xl md:border md:pt-0">
              {showMobilePreview && window.innerWidth < 768 && (
                <button
                  className={
                    businessHeaderCollapsed
                      ? 'hidden'
                      : 'absolute left-3 top-5 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-white/80 bg-white/88 text-[#302735] shadow-[0_8px_24px_rgba(28,21,32,0.18)] backdrop-blur-xl ring-1 ring-black/[0.03] transition active:scale-[0.96]'
                  }
                  onClick={() => {
                    setShowMobilePreview(false);
                    onMarketplaceBack?.();
                    onNavigationVisibilityChange?.(true);
                  }}
                  aria-label={`Back to ${marketplaceBackLabel}`}
                >
                  <TiArrowLeft className="size-7" />
                </button>
              )}

              <div className="flex flex-col w-full items-center   relative ">
                <div
                  ref={setBusinessHeroNode}
                  data-horizontal-swipe-lock="true"
                  className="relative w-full h-[58dvh] min-h-[420px] max-h-[620px] md:hidden block overflow-hidden rounded-t-[22px] rounded-b-[32px] bg-[#F3EFF5] touch-pan-y"
                  {...businessHeroSwipeHandlers}
                >
                  <div
                    className={`absolute inset-0 bg-gradient-to-br from-[#EEE8F0] via-[#F8F5F8] to-[#EFE8F2] transition-opacity duration-300 ${
                      businessHeroImages.length > 0 ? 'opacity-0' : 'opacity-100 animate-pulse'
                    }`}
                  />
                  {businessHeroImages.map((imageUrl, imageIndex) => (
                    <img
                      key={imageUrl}
                      src={publicPortfolioImageSrc(imageUrl)}
                      alt=""
                      loading={imageIndex < 2 ? 'eager' : 'lazy'}
                      decoding="async"
                      onError={(event) => {
                        if (
                          !event.currentTarget.dataset.portfolioCdnFallback &&
                          publicPortfolioImageSrc(imageUrl) !== imageUrl
                        ) {
                          fallbackPublicPortfolioImage(event.currentTarget, imageUrl);

                          return;
                        }

                        setBusinessHeroImages((current) =>
                          current.filter((url) => url !== imageUrl)
                        );
                      }}
                      className={`absolute inset-0 w-full h-full object-cover rounded-b-3xl ${
                        imageIndex === businessHeroIndex
                          ? 'z-20 opacity-100 transition-opacity duration-300 ease-out'
                          : imageIndex === businessHeroPreviousIndex
                            ? 'z-10 opacity-100'
                            : 'z-0 opacity-0'
                      }`}
                    />
                  ))}
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 z-[25] h-24 bg-gradient-to-b from-black/20 via-black/[0.06] to-transparent"
                    aria-hidden="true"
                  />
                  {businessHeroImages.length > 1 && (
                    <div className="absolute bottom-[112px] left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/18 px-2.5 py-1.5 backdrop-blur-sm">
                      {businessHeroImages.map((imageUrl, imageIndex) => (
                        <button
                          key={`hero-dot-${imageUrl}`}
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            pauseBusinessHeroAutoplay();
                            showBusinessHeroImage(imageIndex);
                          }}
                          aria-label={`Show business image ${imageIndex + 1}`}
                          className={`rounded-full transition-all duration-200 ${
                            imageIndex === businessHeroIndex
                              ? 'h-2 w-4 bg-white'
                              : 'h-1.5 w-1.5 bg-white/65'
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
                <div className="relative -mt-24 mx-3 w-[calc(100%-24px)] md:mt-0 md:mx-0 md:w-full rounded-[26px] bg-white/95 backdrop-blur-xl border border-[#ECE9F8] shadow-[0_14px_34px_rgba(31,24,61,0.10)] p-4 z-30">
                  <div className="flex items-center gap-3 w-full  ">
                    {businessProfilePictureUrl ? (
                      <img
                        src={publicPortfolioImageSrc(businessProfilePictureUrl)}
                        onError={(event) =>
                          fallbackPublicBusinessProfileImage(
                            event.currentTarget,
                            detail?.base_info?.profile_picture_cdn_url ||
                              selected?.profilePictureCdnUrl,
                            businessProfileOriginalUrl
                          )
                        }
                        alt=""
                        loading="eager"
                        decoding="async"
                        className="w-14 h-14 rounded-2xl object-cover flex-shrink-0 border border-[#ECE9F8] shadow-sm"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-2xl bg-[#F0EEFF] flex items-center justify-center flex-shrink-0">
                        <span className="text-md font-semibold text-gray-700">
                          {(selected.tailorName && selected.tailorName.charAt(0).toUpperCase()) ||
                            '?'}
                        </span>
                      </div>
                    )}
                    <div className=" w-full flex  items-center justify-between   ">
                      <div className="min-w-0 flex-1 pr-1">
                        <div className="flex items-center gap-1.5 font-bold text-[#25223A] w-full leading-5">
                          <span className="min-w-0 break-words">{selected.tailorName}</span>
                          {trustedBusiness && <TrustedBusinessBadge size={15} />}
                          {preferredBusiness && <DarzeePreferredBadge compact />}
                        </div>
                        <div className="text-xs text-[#8E8A9E] break-words mt-1">
                          @{selected.userName}
                        </div>
                        {businessLocationLabel && (
                          <div className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold text-[#756A78]">
                            <span>📍</span>
                            <span className="truncate">{businessLocationLabel}</span>
                          </div>
                        )}
                      </div>

                      <div className="relative flex shrink-0 items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={toggleBusinessFavorite}
                          className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F8F5F8] text-[#6B315B] active:scale-[0.96] transition"
                          aria-label={
                            detail?.fav ? 'Remove business from favorites' : 'Favorite business'
                          }
                        >
                          {detail?.fav ? <FaHeart size={18} /> : <FaRegHeart size={18} />}
                        </button>
                        {onOpenBusinessFilters && (
                          <button
                            type="button"
                            onClick={onOpenBusinessFilters}
                            className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#F8F5F8] text-[#5F3055] active:scale-[0.96] transition"
                            aria-label="Filter businesses"
                          >
                            <svg
                              viewBox="0 0 24 24"
                              className="h-4 w-4"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              <path d="M4 6h16M7 12h10M10 18h4" strokeLinecap="round" />
                            </svg>
                            {businessFilterCount > 0 && (
                              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#5F3055] px-1 text-[9px] font-black text-white">
                                {businessFilterCount}
                              </span>
                            )}
                          </button>
                        )}
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setShowBusinessMore((prev) => !prev)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F8F5F8] text-base font-black text-[#6F6472] active:scale-[0.96] transition"
                            aria-label="More business actions"
                          >
                            ⋯
                          </button>
                          {showBusinessMore && (
                            <div className="absolute right-0 top-11 z-50 w-40 overflow-hidden rounded-2xl border border-[#E9E1EB] bg-white p-1.5 shadow-[0_12px_30px_rgba(41,20,35,0.14)]">
                              <button
                                type="button"
                                onClick={() => {
                                  handleShareClick();
                                  setShowBusinessMore(false);
                                }}
                                className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-bold text-[#4D424F] hover:bg-[#F8F5F8]"
                              >
                                <FaShareAlt size={14} />
                                Share
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  handleCopyClick();
                                  setShowBusinessMore(false);
                                }}
                                className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-bold text-[#4D424F] hover:bg-[#F8F5F8]"
                              >
                                <img src={copy} alt="" className="h-4 w-4 opacity-70" />
                                Copy link
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setShowqr(true);
                                  setShowBusinessMore(false);
                                }}
                                className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-xs font-bold text-[#4D424F] hover:bg-[#F8F5F8]"
                              >
                                <img src={qr} alt="" className="h-4 w-4 opacity-70" />
                                QR code
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center flex-wrap gap-3 w-full justify-center mt-4 pt-3 border-t border-[#F0EEF7] md:py-1">
                    {/* Social media icons with links */}
                    {socialHandlers?.facebook && (
                      <img
                        src={facebook}
                        alt="facebook"
                        className="h-5 w-5 object-contain cursor-pointer"
                        onClick={() => window.open(socialHandlers.facebook, '_blank')}
                      />
                    )}
                    {socialHandlers?.instagram && (
                      <img
                        src={insta}
                        alt="instagram"
                        className="h-5 w-5 object-contain cursor-pointer"
                        onClick={() => window.open(socialHandlers.instagram, '_blank')}
                      />
                    )}
                    {socialHandlers?.whatsapp && (
                      <img
                        src={whatapp}
                        alt="whatsapp"
                        className="h-5 w-5 object-contain cursor-pointer"
                        onClick={() => {
                          let phoneNumber = socialHandlers?.whatsapp;
                          // Remove any non-digit characters first
                          phoneNumber = phoneNumber.replace(/\D/g, '');
                          // If 10 digits, prepend '91'

                          if (phoneNumber.length === 10) {
                            phoneNumber = '+91' + phoneNumber;
                          }
                          const message = encodeURIComponent(
                            'Hi, I saw your portfolio on fizaai.com by Darzee.'
                          );
                          const url = `https://wa.me/${phoneNumber}?text=${message}`;
                          window.open(url, '_blank');
                        }}
                      />
                    )}

                    {portfolioWebsite && (
                      <img
                        src={glove}
                        alt="whatsapp"
                        className="h-5 w-5 object-contain cursor-pointer"
                        onClick={() => {
                          const link = portfolioWebsite.startsWith('http')
                            ? portfolioWebsite
                            : 'https://' + portfolioWebsite;
                          window.open(link, '_blank');
                        }}
                      />
                    )}
                    {socialHandlers?.upi && (
                      <img
                        src={upi}
                        alt="copy"
                        className="h-5 w-5 object-contain cursor-pointer"
                        onClick={handleUPIPayment}
                      />
                    )}

                    <img
                      src={map}
                      alt="copy"
                      className="h-5 w-5 object-contain cursor-pointer"
                      onClick={handleMapClick}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-3">
                    {socialHandlers?.whatsapp && (
                      <button
                        type="button"
                        onClick={() => {
                          let phoneNumber = String(socialHandlers.whatsapp).replace(/\D/g, '');

                          if (phoneNumber.length === 10) {
                            phoneNumber = '91' + phoneNumber;
                          }
                          window.open(
                            `https://wa.me/${phoneNumber}?text=${encodeURIComponent(
                              'Hi, I found your business on Fiza AI by Darzee.'
                            )}`,
                            '_blank'
                          );
                        }}
                        className="rounded-2xl border border-[#E6DEE9] bg-white py-3 text-sm font-extrabold text-[#5F3055]"
                      >
                        WhatsApp
                      </button>
                    )}
                    {portfolioWebsite && (
                      <button
                        type="button"
                        onClick={() => {
                          const link = portfolioWebsite.startsWith('http')
                            ? portfolioWebsite
                            : 'https://' + portfolioWebsite;
                          window.open(link, '_blank');
                        }}
                        className="rounded-2xl bg-[#5F3055] py-3 text-sm font-extrabold text-white"
                      >
                        Website
                      </button>
                    )}
                  </div>

                  {portfolios.length > 1 && (
                    <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-bold text-[#887C8B]">
                      <span>↔</span>
                      <span>
                        {hasSeenBusinessSwipe
                          ? `${Math.max(0, getSelectedBusinessIndex()) + 1} of ${portfolios.length}`
                          : `Swipe to browse businesses · ${
                              Math.max(0, getSelectedBusinessIndex()) + 1
                            } of ${portfolios.length}`}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="w-full px-4 pb-4 flex flex-col gap-4">
                {/* Simple business navigation */}
                <div className="sticky top-[58px] z-40 flex items-center md:static md:z-auto md:mb-4 mb-2 w-full border-b border-[#EEE8F0] bg-white/95 backdrop-blur md:bg-transparent">
                  <button
                    type="button"
                    onClick={() => setViewStage('PORTFOLIO')}
                    className={
                      viewStage === 'PORTFOLIO'
                        ? 'relative px-4 py-3 text-sm font-extrabold text-[#5F3055]'
                        : 'relative px-4 py-3 text-sm font-extrabold text-[#8E8A9E]'
                    }
                  >
                    {hasNativeCommerce ? 'Shop' : 'Work'}
                    {viewStage === 'PORTFOLIO' && (
                      <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[#5F3055]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewStage('INFO')}
                    className={
                      viewStage === 'INFO'
                        ? 'relative px-4 py-3 text-sm font-extrabold text-[#5F3055]'
                        : 'relative px-4 py-3 text-sm font-extrabold text-[#8E8A9E]'
                    }
                  >
                    Info
                    {viewStage === 'INFO' && (
                      <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[#5F3055]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewStage('REVIEWS')}
                    className={
                      viewStage === 'REVIEWS'
                        ? 'relative px-4 py-3 text-sm font-extrabold text-[#5F3055]'
                        : 'relative px-4 py-3 text-sm font-extrabold text-[#8E8A9E]'
                    }
                  >
                    Reviews
                    {viewStage === 'REVIEWS' && (
                      <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-[#5F3055]" />
                    )}
                  </button>
                </div>
                {viewStage !== 'REVIEWS' && (
                  <div className="rounded-2xl border border-[#EDE5EF] bg-white p-3">
                    <p className="mb-2 text-xs font-bold text-[#807385]">
                      Verified business rating
                    </p>
                    <PublicCommerceReviews username={commerceBusiness.username} />
                  </div>
                )}
                {/* About */}
                {detail?.info?.about && viewStage === 'INFO' && (
                  <div>
                    <div className="text-xs text-[#8E8A9E] mb-1 font-semibold uppercase tracking-wide">
                      About
                    </div>
                    <div className="text-sm text-[#4C485A] font-medium leading-6">
                      {detail?.info?.about}
                    </div>
                  </div>
                )}
                {viewStage === 'INFO' ? (
                  <>
                    {/* Type */}
                    <div className="">
                      <div className="flex gap-2 mt-2">
                        {detail?.info?.genders && detail?.info?.genders?.length > 0 ? (
                          detail?.info?.genders?.map((g: string) => (
                            <span
                              key={g}
                              className={`text-xs flex items-center gap-2 px-3 py-1 rounded-full text-gray-700 ${
                                g === 'MALE'
                                  ? 'bg-[#BDCFFF]'
                                  : g === 'FEMALE'
                                    ? 'bg-[#D8C9E6]'
                                    : 'bg-gray-100'
                              }`}
                            >
                              <img src={person} alt="person" className="h-3 md:h-4 aspect-auto" />
                              {g === 'MALE'
                                ? 'Male Outfits'
                                : g === 'FEMALE'
                                  ? 'Female Outfits'
                                  : g}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs px-2 py-1 rounded-full hidden bg-gray-100 text-gray-700"></span>
                        )}
                      </div>
                    </div>
                    {/* Location & distance */}
                    <div>
                      <div className="text-xs text-[#323232B2] mb-1 font-semibold flex items-center gap-2">
                        <img src={location} alt="location" className="h-4 md:h-4 aspect-auto" />
                        Location
                      </div>
                      <div className="text-[.8rem] text-[#51524e] font-medium">
                        {detail?.address_details?.address ? (
                          <>
                            {detail?.address_details?.address?.addressLine1
                              ? detail?.address_details?.address?.addressLine1 + ', '
                              : ''}
                            {detail?.address_details?.address?.addressLine2
                              ? detail?.address_details?.address?.addressLine2 + ', '
                              : ''}
                            {detail?.address_details?.address?.city
                              ? detail?.address_details?.address?.city + ', '
                              : ''}
                            {detail?.address_details.address.state
                              ? detail.address_details.address.state + ', '
                              : ''}
                            {detail?.address_details.address.country || ''}
                          </>
                        ) : (
                          'Location not provided'
                        )}
                      </div>
                      {typeof detail?.address_details?.distance === 'number' && (
                        <div className="text-[.9rem] text-[#41423CCC] mt-1">
                          {detail.address_details.distance} Km Away
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      {filtersData?.outfit_filter && (
                        <div className=" w-full mb-6 py-4 bg-white md:block hidden ">
                          {/* Outfit type */}
                          <div>
                            <div className="font-semibold text-[.9rem] mb-2 flex items-center justify-between">
                              Outfit type
                            </div>
                            <div className="grid grid-cols-3 gap-2 mb-2">
                              {filtersData?.outfit_filter.map((outfit: any) => (
                                <label
                                  key={outfit.index}
                                  className="flex items-center text-[#323232] text-[.8rem] font-[500] gap-2 cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    className="accent-[#4D7AFF]"
                                    checked={selectedOutfits.includes(outfit.index)}
                                    onChange={() => {
                                      setSelectedOutfits((prev) =>
                                        prev.includes(outfit.index)
                                          ? prev.filter((i) => i !== outfit.index)
                                          : [...prev, outfit.index]
                                      );
                                      // Reset suboutfits if outfit is deselected

                                      if (selectedOutfits.includes(outfit.index)) {
                                        setSelectedSubOutfits((prev) =>
                                          prev.filter(
                                            (subIdx) =>
                                              !Object.keys(outfit.sub_outfits)
                                                .map(Number)
                                                .includes(subIdx)
                                          )
                                        );
                                      }
                                    }}
                                  />
                                  {outfit.name}
                                </label>
                              ))}
                            </div>
                          </div>

                          {/* Sub Outfit type */}
                          {(() => {
                            // Gather all sub outfits from all selected outfits and show in a single section
                            const allSubOutfits: { subIdx: number; subName: string }[] = [];
                            filtersData?.outfit_filter
                              .filter((outfit: any) => selectedOutfits.includes(outfit.index))
                              .forEach((outfit: any) => {
                                Object.entries(outfit.sub_outfits).forEach(([subIdx, subName]) => {
                                  allSubOutfits.push({
                                    subIdx: Number(subIdx),
                                    subName: subName as string,
                                  });
                                });
                              });

                            // Remove duplicates by subIdx
                            const uniqueSubOutfits = Array.from(
                              new Map(allSubOutfits.map((item) => [item.subIdx, item])).values()
                            );

                            if (uniqueSubOutfits.length === 0) {
                              return null;
                            }

                            return (
                              <div className="mb-2">
                                <div className="font-semibold text-[.9rem] mb-2 flex items-center justify-between">
                                  Sub Outfit type
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                  {uniqueSubOutfits.map(({ subIdx, subName }) => (
                                    <label
                                      key={subIdx}
                                      className="flex items-center text-[#323232] text-[.8rem] font-[500]  gap-2 cursor-pointer p-[.1rem]"
                                    >
                                      <input
                                        type="checkbox"
                                        className="accent-[#4D7AFF]"
                                        checked={selectedSubOutfits.includes(subIdx)}
                                        onChange={() => {
                                          setSelectedSubOutfits((prev) =>
                                            prev.includes(subIdx)
                                              ? prev.filter((i) => i !== subIdx)
                                              : [...prev, subIdx]
                                          );
                                        }}
                                      />
                                      {subName}
                                    </label>
                                  ))}
                                </div>
                              </div>
                            );
                          })()}

                          {/* Color filter */}
                          <div className="mt-4">
                            <div className=" mb-2 font-semibold text-[.9rem] flex items-center justify-between">
                              Select Colors
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {filtersData.color_filter &&
                                Object.entries(filtersData.color_filter).map(
                                  ([colorCode, colorName]) => (
                                    <button
                                      key={colorCode}
                                      type="button"
                                      className={`w-7 h-7 rounded-full border-2 flex items-center justify-center ${
                                        selectedColors.includes(colorCode)
                                          ? 'border-[#6D63ED] ring-2 ring-[#6D63ED]/20'
                                          : 'border-[#E5E2EE]'
                                      }`}
                                      style={{ backgroundColor: `#${colorCode}` }}
                                      title={colorName as string}
                                      onClick={() => {
                                        setSelectedColors((prev) =>
                                          prev.includes(colorCode)
                                            ? prev.filter((c) => c !== colorCode)
                                            : [...prev, colorCode]
                                        );
                                      }}
                                    >
                                      {selectedColors.includes(colorCode) && (
                                        <span className="text-white text-xs">&#10003;</span>
                                      )}
                                    </button>
                                  )
                                )}
                            </div>
                          </div>

                          <button
                            className="mt-4 w-full bg-gradient-to-r from-[#5B5FEC] to-[#8C5BEE] text-white rounded-xl py-3 font-semibold shadow-[0_8px_22px_rgba(91,95,236,0.18)] hover:opacity-95 transition"
                            onClick={() => {
                              if (detail && detail.port_folio_id) {
                                fetchFilteredOutfits(
                                  detail.port_folio_id,
                                  selectedOutfits,
                                  selectedSubOutfits,
                                  selectedColors
                                );
                              }
                            }}
                          >
                            Apply
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
            {/* Right: gallery + fetchable backend details */}
            {viewStage === 'REVIEWS' ? (
              <section className="min-w-0 flex-1 rounded-3xl border border-[#EAE2ED] bg-white p-5">
                <h2 className="text-xl font-extrabold text-[#312638]">Customer reviews</h2>
                <p className="mt-1 mb-4 text-sm text-[#807486]">
                  Genuine feedback from verified customers. Business and purchased-item ratings are
                  separate.
                </p>
                <div className="space-y-4">
                  <div className="rounded-2xl border border-[#EDE5EF] p-4">
                    <h3 className="text-sm font-extrabold text-[#35283B]">
                      Overall business reviews
                    </h3>
                    <p className="my-1 text-xs text-[#807486]">
                      Ratings from completed customer orders, not individual items.
                    </p>
                    <PublicCommerceReviews
                      username={commerceBusiness.username}
                      allowLocalSampleToggle={false}
                    />
                  </div>
                  <div className="rounded-2xl border border-[#EDE5EF] p-4">
                    <h3 className="text-sm font-extrabold text-[#35283B]">
                      Reviews of purchased products & services
                    </h3>
                    <p className="my-1 text-xs text-[#807486]">
                      Includes verified offline purchases even when the order was not linked to an
                      online catalog item. These reviews do not affect the overall business rating.
                    </p>
                    <PublicCommerceReviews
                      username={commerceBusiness.username}
                      scope="purchased-items"
                      allowLocalSampleToggle={false}
                    />
                  </div>
                </div>
              </section>
            ) : viewStage === 'INFO' ? (
              <>
                <div className="md:w-[60%] w-full h-full md:pb-[2rem] pb-[3rem] ">
                  <div className="relative w-full h-64 md:h-[350px] bg-[#F5F3FA] rounded-3xl overflow-hidden md:block hidden border border-[#ECE9F8]">
                    {/* {detailLoading && (
                      <div className="text-sm text-gray-500 w-full flex items-center justify-center">
                        Loading full profile…
                      </div>
                    )} */}

                    {businessHeroImages.length > 0 ? (
                      <>
                        {businessHeroImages.map((imageUrl, imageIndex) => (
                          <img
                            key={`desktop-hero-${imageUrl}`}
                            src={publicPortfolioImageSrc(imageUrl)}
                            onError={(event) =>
                              fallbackPublicPortfolioImage(event.currentTarget, imageUrl)
                            }
                            alt={`${selected.tailorName} business`}
                            loading={imageIndex < 2 ? 'eager' : 'lazy'}
                            decoding="async"
                            className={`absolute inset-0 h-full w-full rounded-3xl object-cover ${
                              imageIndex === businessHeroIndex
                                ? 'z-20 opacity-100 transition-opacity duration-300 ease-out'
                                : imageIndex === businessHeroPreviousIndex
                                  ? 'z-10 opacity-100'
                                  : 'z-0 opacity-0'
                            }`}
                          />
                        ))}
                        {businessHeroImages.length > 1 && (
                          <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/18 px-2.5 py-1.5 backdrop-blur-sm">
                            {businessHeroImages.map((imageUrl, imageIndex) => (
                              <button
                                key={`desktop-dot-${imageUrl}`}
                                type="button"
                                onClick={() => {
                                  pauseBusinessHeroAutoplay();
                                  showBusinessHeroImage(imageIndex);
                                }}
                                aria-label={`Show business image ${imageIndex + 1}`}
                                className={`rounded-full transition-all duration-200 ${
                                  imageIndex === businessHeroIndex
                                    ? 'h-2 w-4 bg-white'
                                    : 'h-1.5 w-1.5 bg-white/65'
                                }`}
                              />
                            ))}
                          </div>
                        )}
                      </>
                    ) : detailLoading ? (
                      <div className="h-full w-full animate-pulse bg-gradient-to-br from-[#EEEAF1] to-[#F7F4F8]" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center px-6 text-center">
                        <div>
                          <div className="mx-auto h-12 w-12 rounded-2xl bg-[#EEE9F2]" />
                          <p className="mt-3 text-sm font-bold text-[#6F6472]">
                            No business cover added yet
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* images (if any) */}
                  {detail?.images && Array.isArray(detail?.images) && detail?.images.length > 0 && (
                    <div>
                      {/* <div className="text-xs text-gray-500 mb-1">Gallery</div> */}
                      <div className="grid grid-cols-3 gap-3 mt-[1rem]">
                        {detail?.images.map((imgUrl: string, idx: number) => (
                          <img
                            loading="lazy"
                            decoding="async"
                            key={idx}
                            src={publicPortfolioImageSrc(imgUrl)}
                            onError={(event) =>
                              fallbackPublicPortfolioImage(event.currentTarget, imgUrl)
                            }
                            className="w-full h-[8rem] object-cover rounded-md"
                            alt=""
                          />
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="h-[80px] w-full md:hidden" aria-hidden="true" />
                </div>
              </>
            ) : (
              <>
                <div className="md:w-[60%] w-full h-full ">
                  <div className="h-auto w-full md:max-h-none md:overflow-visible">
                    <div className="w-full h-fit rounded-lg md:overflow-hidden p-2">
                      {/* Outfit Type Filter Buttons */}
                      <div data-horizontal-swipe-lock="true" className="flex gap-2 mb-6 flex-wrap">
                        {/* All button first */}
                        <button
                          className={`px-4 py-2 rounded-full font-semibold text-sm transition-all focus:outline-none
                          ${
                            selectedOutfitsr.length === 0
                              ? 'bg-gradient-to-r from-[#5B5FEC] to-[#8C5BEE] text-white shadow-sm'
                              : 'bg-[#F5F3FA] text-[#5F5B6F] hover:bg-[#EEEBF7]'
                          }`}
                          onClick={() => {
                            // const allOutfits = filtersData.outfit_filter.map((o: any) => o.index);
                            setSelectedOutfitsr([]);
                            fetchFilteredOutfits(
                              detail.port_folio_id,
                              [],
                              selectedSubOutfits,
                              selectedColors
                            );
                          }}
                        >
                          All
                        </button>
                        {/* Individual outfit type buttons */}
                        {filtersData?.outfit_filter?.map((outfit: any) => (
                          <button
                            key={outfit.index}
                            className={`px-4 py-2 rounded-full font-semibold text-sm transition-all focus:outline-none
                            ${
                              selectedOutfitsr.includes(outfit.index)
                                ? 'bg-gradient-to-r from-[#5B5FEC] to-[#8C5BEE] text-white shadow-sm'
                                : 'bg-[#F5F3FA] text-[#5F5B6F] hover:bg-[#EEEBF7]'
                            }`}
                            onClick={() => {
                              setSelectedOutfitsr((prev: number[]) => {
                                if (prev.includes(outfit.index)) {
                                  // Deselect and remove from array, change color, and call API
                                  const updated = prev.filter((i) => i !== outfit.index);

                                  if (detail && detail.port_folio_id) {
                                    fetchFilteredOutfits(
                                      detail.port_folio_id,
                                      updated,
                                      selectedSubOutfits,
                                      selectedColors
                                    );
                                  }

                                  return updated;
                                } else {
                                  // Select and call API
                                  const updated = [outfit.index];

                                  if (detail && detail.port_folio_id) {
                                    fetchFilteredOutfits(
                                      detail.port_folio_id,
                                      updated,
                                      selectedSubOutfits,
                                      selectedColors
                                    );
                                  }

                                  return updated;
                                }
                              });
                            }}
                          >
                            {outfit.name}
                          </button>
                        ))}
                      </div>
                      {/* End Outfit Type Filter Buttons */}
                      {filteredOutfitsLoading && (
                        <div className="mb-4 flex items-center gap-2 rounded-2xl border border-[#ECE6EE] bg-[#FAF8FB] px-3.5 py-3 text-xs font-bold text-[#756A78]">
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#D8CEDA] border-t-[#5F3055]" />
                          {filteredOutfits ? 'Updating work…' : 'Loading work…'}
                        </div>
                      )}

                      {filteredOutfitsError && (
                        <div className="text-sm text-red-500">
                          Error loading profile: {filteredOutfitsError}
                        </div>
                      )}

                      {hasNativeCommerce && (
                        <FizaBusinessShop
                          username={commerceBusiness.username}
                          currency={commerceBusiness.currency}
                          enabled={customerSafeCommerceEligible || commercePreviewEnabled}
                          previewEnabled={commercePreviewEnabled}
                          previewImages={businessHeroImages}
                          onOpenItem={openCommerceItem}
                        />
                      )}

                      {detailLoading && !detail && (
                        <div className="mb-4 rounded-[20px] border border-[#ECE6EE] bg-white p-4">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 animate-pulse rounded-xl bg-[#EEE9EF]" />
                            <div className="flex-1">
                              <div className="h-3 w-1/2 animate-pulse rounded bg-[#EEE9EF]" />
                              <div className="mt-2 h-3 w-3/4 animate-pulse rounded bg-[#F3EFF4]" />
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="mb-4 flex items-end justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#8B7F8E]">
                            Portfolio / Work
                          </p>
                          <h3 className="mt-1 text-lg font-extrabold text-[#18111C]">
                            Work by this business
                          </h3>
                        </div>
                        <span className="rounded-full bg-[#F5EEF6] px-2.5 py-1 text-[10px] font-extrabold text-[#5F3055]">
                          Enquire via WhatsApp
                        </span>
                      </div>

                      <div data-horizontal-swipe-lock="true">
                        {visiblePortfolioGroups.length > 0 ? (
                          visiblePortfolioGroups.map((outfit) => (
                            <div key={outfit.outfit_type} className="mb-6">
                              <h4 className="font-semibold mb-2">{outfit.outfit_type}</h4>

                              <div className="grid grid-cols-2 gap-3">
                                {outfit?.portfolio_outfits.map((item) => (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={() =>
                                      setPortfolioGallery({
                                        item,
                                        outfitType: outfit.outfit_type,
                                        index: 0,
                                      })
                                    }
                                    className="group touch-manipulation overflow-hidden rounded-[20px] border border-[#ECE9F8] bg-white text-left shadow-[0_6px_18px_rgba(41,20,35,0.05)] active:scale-[0.995] transition-transform"
                                  >
                                    <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F6F4F7]">
                                      {item.image_url?.[0] && (
                                        <img
                                          src={publicPortfolioImageSrc(item.image_url[0])}
                                          onError={(event) =>
                                            fallbackPublicPortfolioImage(
                                              event.currentTarget,
                                              item.image_url[0]
                                            )
                                          }
                                          alt={item.title}
                                          loading="lazy"
                                          decoding="async"
                                          className="h-full w-full object-cover transition-transform duration-200 group-active:scale-[0.99]"
                                        />
                                      )}
                                      {item.image_url?.length > 1 && (
                                        <span className="absolute bottom-2 right-2 rounded-full bg-black/55 px-2 py-1 text-[10px] font-bold text-white">
                                          {item.image_url.length} photos
                                        </span>
                                      )}
                                    </div>
                                    <div className="p-3">
                                      <div className="line-clamp-2 text-sm font-extrabold leading-5 text-[#25223A]">
                                        {item.title || outfit.outfit_type}
                                      </div>
                                      <div className="mt-1 truncate text-[11px] font-medium text-[#827785]">
                                        {item.sub_outfit_name || outfit.outfit_type}
                                      </div>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="text-gray-400 text-center py-8">
                            No portfolio work added yet.
                          </div>
                        )}

                        {portfolioRenderLimit < totalPortfolioWorkItems && (
                          <div
                            ref={portfolioLoadMoreRef}
                            className="flex min-h-14 items-center justify-center gap-2 py-3 text-xs font-bold text-[#756A78]"
                            aria-label="Load more portfolio work"
                          >
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#D8CEDA] border-t-[#5F3055]" />
                            Loading more work…
                          </div>
                        )}
                      </div>
                      <div className="h-[80px] w-full md:hidden" aria-hidden="true" />
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {portfolioGallery && (
        <div
          className="fixed inset-0 z-[175] flex flex-col bg-black/95"
          data-horizontal-swipe-lock="true"
        >
          <div className="flex shrink-0 items-center justify-between px-4 py-3 text-white">
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold">
                {portfolioGallery.item?.title || 'Portfolio work'}
              </div>
              <div className="text-xs text-white/65">
                {portfolioGallery.outfitType || 'Work'}
                {portfolioGalleryImages.length > 1
                  ? ` · ${activePortfolioGalleryIndex + 1} / ${portfolioGalleryImages.length}`
                  : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPortfolioGallery(null)}
              className="touch-manipulation flex h-11 w-11 items-center justify-center rounded-full bg-white/12 text-2xl active:scale-[0.94] transition"
              aria-label="Close gallery"
            >
              ×
            </button>
          </div>

          <div
            className="relative min-h-0 flex-1 touch-pan-y overflow-hidden px-3"
            {...portfolioGallerySwipeHandlers}
          >
            <div className="flex h-full w-full items-center justify-center">
              {activePortfolioGalleryImage ? (
                <img
                  key={activePortfolioGalleryImage}
                  src={publicPortfolioImageSrc(activePortfolioGalleryImage)}
                  onError={(event) =>
                    fallbackPublicPortfolioImage(event.currentTarget, activePortfolioGalleryImage)
                  }
                  alt={portfolioGallery.item?.title || 'Portfolio work'}
                  loading="eager"
                  decoding="async"
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <div className="text-sm font-bold text-white/65">Image unavailable</div>
              )}
            </div>

            {portfolioGalleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => movePortfolioGallery(-1)}
                  className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-3xl text-white backdrop-blur-sm"
                  aria-label="Previous image"
                >
                  ‹
                </button>
                <button
                  type="button"
                  onClick={() => movePortfolioGallery(1)}
                  className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/45 text-3xl text-white backdrop-blur-sm"
                  aria-label="Next image"
                >
                  ›
                </button>
              </>
            )}
          </div>

          {portfolioGalleryImages.length > 1 && (
            <div className="flex shrink-0 items-center justify-center gap-1.5 px-4 pt-2">
              {portfolioGalleryImages.map((imageUrl: string, imageIndex: number) => (
                <button
                  key={`portfolio-gallery-dot-${imageUrl}-${imageIndex}`}
                  type="button"
                  onClick={() =>
                    setPortfolioGallery((current) =>
                      current ? { ...current, index: imageIndex } : current
                    )
                  }
                  className={`rounded-full transition-all ${
                    imageIndex === activePortfolioGalleryIndex
                      ? 'h-2 w-5 bg-white'
                      : 'h-1.5 w-1.5 bg-white/45'
                  }`}
                  aria-label={`Show image ${imageIndex + 1}`}
                />
              ))}
            </div>
          )}

          <div className="shrink-0 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
            <button
              type="button"
              onClick={() =>
                openPortfolioWhatsApp(portfolioGallery.item, portfolioGallery.outfitType)
              }
              className="touch-manipulation w-full rounded-2xl bg-white py-3.5 text-sm font-extrabold text-[#5F3055] active:scale-[0.99] transition"
            >
              Enquire on WhatsApp
            </button>
          </div>
        </div>
      )}

      {selectedShopItem && (
        <React.Suspense
          fallback={
            <div className="fixed inset-0 z-[180] grid place-items-center bg-white">
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#E5DDE7] border-t-[#5B5FEC]" />
                <span className="text-xs font-bold text-[#756B78]">Opening item…</span>
              </div>
            </div>
          }
        >
          <FizaCommerceItemSheet
            key={String(
              selectedShopItem?.backendId ||
                selectedShopItem?.id ||
                selectedShopItem?.title ||
                'commerce-item'
            )}
            item={selectedShopItem}
            businessName={
              detail?.base_info?.tailor_name || selected?.tailorName || selected?.userName || ''
            }
            previewEnabled={commercePreviewEnabled}
            merchant={{
              boutiqueId: commerceBusiness.boutiqueId,
              portfolioId: commerceBusiness.portfolioId,
              username: commerceBusiness.username,
              customerSafe: customerSafeCommerceEligible,
            }}
            onClose={() => {
              commerceItemRequestRef.current += 1;
              setSelectedShopItem(null);
            }}
          />
        </React.Suspense>
      )}

      {/* YouTube Modal */}
      {showqr && (
        <div className="fixed w-screen h-[100vh] inset-0 bg-[#0000009a] bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg   max-h-[90vh] overflow-hidden relative p-6">
            <button
              onClick={() => setShowqr(false)}
              className="absolute top-4 right-4 text-gray-600 hover:text-black z-10 bg-white rounded-full p-2 shadow-lg"
            >
              <FaTimes size={20} />
            </button>
            <QRCode
              size={260}
              bgColor="white"
              fgColor="black"
              value={`${portfolioBaseUrl}designer/${selected?.userName || ''}`}
            />
            <p className="mx-auto text-center font-semibold text-[1.2rem] mt-4"> QR Portfolio</p>
          </div>
        </div>
      )}
    </div>
  );
}
