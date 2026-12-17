'use client';

import { getVerifiedFizaPhone } from './verifiedFizaIdentity';
import { verifiedPublicShareReturn } from './publicShareAuth';

import { lazy, Suspense, useState, useEffect, useRef, useCallback } from 'react';
import './sidebar.css';
import type { Portfolio as LookbookPortfolio } from './Lookbook';
import type { SavedTab } from './Favourites/savedContent';
import { currentCartOwner } from '../../features/commerce/checkout/checkoutOwner';
import MarketplaceExplore from './MarketplaceExplore';
import { clearBusinessHistory } from './businessBackNavigation';
import { exploreDirectoryUrl } from './exploreDirectoryRequest';
import FizaWebPushOptIn from './FizaWebPushOptIn';
import type { BusinessDesign } from '../../features/studio/business/BusinessAIStudio';
import PersistentStudio from '../../features/studio/business/PersistentStudio';
import {
  parseBusinessStudioCreation,
  type BusinessStudioCreation,
} from '../../features/studio/business/businessStudioCreation';
import { buildBusinessStudioImageRequest } from '../../features/studio/business/buildBusinessStudioImageRequest';
import {
  safeVisualDimensions,
  studioDimensionPresets,
  studioSubjectIsWearable,
  studioVisualContext,
  type StudioVisualMode,
} from '../../features/studio/business/studioGenerationContext';
import type { FreeDesignReference } from '../../features/studio/business/collectiveDesignRouting';
import {
  collectiveSortParams,
  mergeCollectivePage,
  type CollectiveFeedSort,
  type CollectiveContentScope,
} from '../../features/fiza-data/collectiveFeedUtils';
import StudioGenerationLoading from '../../features/studio/business/StudioGenerationLoading';
import StudioDesignGallery from '../../features/studio/business/StudioDesignGallery';
import StudioViewGenerationDialog from '../../features/studio/business/StudioViewGenerationDialog';
import { normalizeStudioShareLink } from '../../features/studio/business/studioShareLink';
import { saveStudioPublicGallery } from '../../features/studio/business/studioPublicGallery';
import {
  createViewEditBody,
  defaultViewRequests,
  readStudioExtraViews,
  readStudioViewGroups,
  selectStudioViewVersion,
  saveStudioExtraView,
  syncStudioViewsFromBackend,
  selectedPublicViewIds,
  type ViewRequest,
} from '../../features/studio/business/studioGeneratedViews';
import type {
  DesignView,
  ViewGenerationProgress,
} from '../../features/studio/business/StudioDesignGallery';
// Use the Portfolio type from Lookbook
type Portfolio = LookbookPortfolio;

//import Image from "next/image"
import {
  FaArrowRight,
  FaCheckCircle,
  FaChevronDown,
  FaMinus,
  FaPlus,
  FaSync,
  FaEye,
  FaEnvelope,
  FaTelegramPlane,
  FaTwitter,
  FaFacebookF,
  FaCopy,
  FaTimes,
} from 'react-icons/fa';
import { LuLink } from 'react-icons/lu';

import aiimage from '../../assets/images/ai.png';
import coins from '../../assets/images/coins.png';
import share from '../../assets/images/share1.png';
import download from '../../assets/images/download.png';
import whatapp from '../../assets/images/whatsapp1.png';
import woman from '../../assets/images/woman.png';
import preview from '../../assets/images/preview.png';
import sidebar from '../../assets/images/view_sidebar.png';

import design from '../../assets/images/design.png';
import lookbook from '../../assets/images/Style.png';
//import share from '../../assets/images/share.png';
import { FaSyncAlt } from 'react-icons/fa';
import Ai_refresh from '../../assets/icons/Ai_Loader.gif';
import Ai_refresh1 from '../../assets/icons/AI_Refresh.gif';
import { api } from '../../utils/apiRequest';
import { loadStudioChildHistory } from '../../features/studio/versionHistory/studioVersionChildrenBatch';
import {
  FIZA_CACHE_TTL,
  FIZA_PAGE_SIZE,
  getBrowserTimeZone,
  invalidateRequestCache,
  requestWithCache,
} from '../../features/fiza-data';
import {
  STUDIO_COIN_COST_PER_VERSION,
  StudioCategoryIcon,
  getStudioAppearanceLabel,
  type StudioBackendItem,
  type StudioCategoryId,
  type StudioItemSelection,
} from '../../features/studio';
import MobileBottomNav, { type MobileNavKey } from '../../features/navigation/MobileBottomNav';
import DesktopNavigation from '../../features/navigation/DesktopNavigation';
import { getValueFromLocalStorage } from '../../utils/common';
import { TiArrowLeft } from 'react-icons/ti';
import designerone from '../../assets/icons/designerone.png';
import designertwo from '../../assets/icons/designertwo.png';
import designerthree from '../../assets/icons/designerthree.png';
import { toast } from 'react-toastify';
import FizaCoinHeaderPromo from '../../features/commerce/orders/FizaCoinHeaderPromo';
import FizaHeaderCartButton from '../../features/commerce/cart/FizaHeaderCartButton';
import FizaApprovalUpdates from '../../features/commerce/aiApprovals/FizaApprovalUpdates';
import {
  loadReviewRewardOpportunities,
  type ReviewRewardOpportunities,
} from '../../features/commerce/orders/reviewOpportunities';

const loadCollective = () => import('./Collective');
const loadFavourites = () => import('./Favourites/SavedHub');
const loadUserProfile = () => import('./userProfile');
const loadStudioSidebar = () => import('./StudioSidebar');
const loadTokenPopup = () => import('./TokenPopup');
const loadSignupFlow = () => import('./signup-flow');
const loadBulkImageUploadField = () =>
  import('../../components/FormComponents/BulkImageUploadField');
const loadBulkImageUploadFieldp = () =>
  import('../../components/FormComponents/BulkImageUploadFieldp');
const loadStudioItemPicker = () => import('../../features/studio/StudioItemPicker');
const loadBusinessAIStudio = () => import('../../features/studio/business/BusinessAIStudio');
const loadHexColorPicker = () =>
  import('react-colorful').then((module) => ({ default: module.HexColorPicker }));

const Collective = lazy(loadCollective);
const Favourites = lazy(loadFavourites);
const UserProfile = lazy(loadUserProfile);
const StudioSidebar = lazy(loadStudioSidebar);
const TokenPopup = lazy(loadTokenPopup);
const SignupFlow = lazy(loadSignupFlow);
const BulkImageUploadField = lazy(loadBulkImageUploadField);
const BulkImageUploadFieldp = lazy(loadBulkImageUploadFieldp);
const StudioItemPicker = lazy(loadStudioItemPicker);
const BusinessAIStudio = lazy(loadBusinessAIStudio);
const HexColorPicker = lazy(loadHexColorPicker);

function DeferredSectionFallback({ label = 'Loading…' }: { label?: string }) {
  return (
    <div
      className="grid min-h-[220px] w-full place-items-center bg-[#F8F9FB] px-4"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#E5DDE7] border-t-[#5F3055]" />
        <span className="text-xs font-bold text-[#7A707D]">{label}</span>
      </div>
    </div>
  );
}

type SkinColor = {
  id: number;
  colorCode: string;
  red: string;
  green: string;
  blue: string;
};

const scheduleIdleTask = (task: () => void) => {
  if (typeof window === 'undefined') {
    return;
  }

  const requestIdle = (window as any).requestIdleCallback;

  if (typeof requestIdle === 'function') {
    requestIdle(task, { timeout: 1200 });

    return;
  }

  window.setTimeout(task, 250);
};

type WeightUnit = {
  id: number;
  weightUnit: string;
};

type HeightUnit = {
  id: number;
  heightUnit: string;
};

type BodyType = {
  id: number;
  bodyType: string;
  imageUrl: string | null;
  genderId: number;
};

// Define types for our form data
type FormDataSection1 = {
  first_name: string;
  last_name: string;
  gender: string;
  age: string;
  weight: string;
  height: string;
  bodyType: string;
  skinColor: string;
  weightUnit: string;
  heightUnit: string;
  profilePicture: Array<Record<string, string>> | undefined;
};

// Define stitch option types
type StitchOptionRadio = {
  id: number;
  type: 'radio';
  label: string;
  options: Array<{
    label: string;
    value: string;
  }>;
};

type StitchOptionCounter = {
  id: number;
  type: 'counter';
  label: string;
  min_value: string;
  max_value: string;
};

type StitchOption = StitchOptionRadio | StitchOptionCounter;

type StitchOptionGroup = {
  side: string;
  stitch_options: StitchOption[];
};

// Update the FormDataSection234 type definition to include colorFabricInstructions
type FormDataSection234 = {
  aboutYou: FormDataSection1;
  selectedOutfit: string | null;
  creationCategory?: StudioCategoryId | null;
  creationItemType?: string | null;
  creationMode?: 'backend-outfit' | 'generic-item' | 'custom-search' | null;
  topColor: string | null;
  bottomColor: string | null;
  fabricImageTop: Array<Record<string, string>> | undefined;
  fabricImageBottom: Array<Record<string, string>> | undefined;
  colorFabricInstructions: string;
  specialInstructions: string;
  // Change to use label as key instead of ID
  stitchOptions: Record<string, string | number | null>;
};

type OutfitOption = StudioBackendItem;

interface VersionDataa {
  id: number;
  data: string;
  version: number;
  parentId: number | null;
  createdAt: string;
  images: string[];
  thumbnailUrls?: string[];
  displayUrls?: string[];
  userId: number;
  children?: number | null;
  collective: boolean;
  likeCount: number | null;
  likeByCurrentUser: boolean;
  prof_pic: string;
  // Additional/derived fields from your input context:
  addedToFav?: boolean;
  coinUsed?: number;
  favCount?: number;
  originId?: number;
  platForm?: string;
  dressInfo?: { selectedOutfit?: string; gender?: string | null };
  userInfo?: {
    fullName?: string | null;
    profilePicture?: string | null;
    activeSuscription?: boolean;
  };
  address?: {
    id?: number;
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    state?: string;
    country?: string;
    postalCode?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    lat?: number | null;
    lon?: number | null;
  };
  portfolioUserName?: string;
  sharedViaWhatsApp?: string;
  socialMedia?: {
    whatsapp?: string;
  };
}

interface VersionData {
  id: number;
  data: string;
  version: number;
  parentId: number | null;
  createdAt: string;
  imageUrl: string;
  userId: number;
  children?: number | null;
  collective: boolean;
  likeCount: number | null;
  likedByCurrentUser: boolean;
  prof_pic: string | null;
}

interface FavouriteItem {
  id: number;
  data: string;
  version: number;
  parentId: number | null;
  createdAt: string;
  images: string[];
  thumbnailUrls?: string[];
  displayUrls?: string[];
  userId: number;
  children?: number | null;
  collective: boolean;
  likeCount: number | null;
  likeByCurrentUser: boolean;
  prof_pic: string;
  platForm?: string;
  coinUsed?: number;
  addedToFav?: boolean;
  favCount?: number;
  originId?: number;
  dressInfo?: { selectedOutfit?: string; gender?: string | null };
  userInfo?: {
    fullName?: string | null;
    profilePicture?: string | null;
    activeSuscription?: boolean;
  };
  address?: {
    id?: number;
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    state?: string;
    country?: string;
    postalCode?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    lat?: number | null;
    lon?: number | null;
  };
  portfolioUserName?: string;
  sharedViaWhatsApp?: string;
  socialMedia?: {
    whatsapp?: string;
  };
}

// Add color options array after outfitOptions
const colorOptions = [
  { id: 'blue', color: '#5578dc' },
  { id: 'red', color: '#e74c3c' },
  { id: 'green', color: '#32a071' },
  { id: 'purple', color: '#79539f' },
  { id: 'black', color: '#323232' },
  { id: 'white', color: '#ffffff' },
];

export default function FizaAI() {
  // Current step (1: About You, 2: Select Outfit, 3: Color, 4: Options)
  const [currentStep, setCurrentStep] = useState(1);
  // Businesses are the default Studio journey. Original freestyle Studio stays available.
  const [studioMode, setStudioMode] = useState<'business' | 'free'>('business');
  // FIZA_COMMERCE_FAVORITES_NEW_DESIGN_QA.md: each + starts a clean Studio session.
  const [studioSessionKey, setStudioSessionKey] = useState(0);
  // Saved Create Freely designs open in the image-first viewer, not the editor.
  const [freeHistoryOpen, setFreeHistoryOpen] = useState(false);
  const [businessCreationToOpen, setBusinessCreationToOpen] =
    useState<BusinessStudioCreation | null>(null);
  const [freeDesignToFindBusiness, setFreeDesignToFindBusiness] =
    useState<FreeDesignReference | null>(null);
  const [businessCreationIntent, setBusinessCreationIntent] = useState<'shop' | 'customize'>(
    'shop'
  );
  const [businessResultVisible, setBusinessResultVisible] = useState(false);
  const [studioWorkspaceActive, setStudioWorkspaceActive] = useState(false);
  const [authHydrated, setAuthHydrated] = useState(false);
  const [outfitOptions, setOutfitOptions] = useState<OutfitOption[]>([]);
  const [stitchOptionGroups, setStitchOptionGroups] = useState<StitchOptionGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingStitchOptions, setLoadingStitchOptions] = useState(false);
  const [loadingImageVersion, setLoadingImageVersion] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [outfit_index, setoutfit_index] = useState<number | undefined>(undefined);

  // Add these state variables after the existing useState declarations
  const [skinColors, setSkinColors] = useState<SkinColor[]>([]);
  const [loadingSkinColors, setLoadingSkinColors] = useState(false);

  // Add these state variables after the existing useState declarations
  const [weightUnits, setWeightUnits] = useState<WeightUnit[]>([]);
  const [loadingWeightUnits, setLoadingWeightUnits] = useState(false);
  const [isWeightUnitDropdownOpen, setIsWeightUnitDropdownOpen] = useState(false);

  const [heightUnits, setHeightUnits] = useState<HeightUnit[]>([]);
  const [loadingHeightUnits, setLoadingHeightUnits] = useState(false);
  const [isHeightUnitDropdownOpen, setIsHeightUnitDropdownOpen] = useState(false);

  const [bodyTypes, setBodyTypes] = useState<BodyType[]>([]);
  const [loadingBodyTypes, setLoadingBodyTypes] = useState(false);
  const [popup, setpopup] = useState(true);
  const [showPopup, setShowPopup] = useState(false);
  const [userMobileNumber, setUserMobileNumber] = useState<string>('');
  const [coinBalance, setCoinBalance] = useState<number>(0);
  const [rewardOpportunities, setRewardOpportunities] = useState<ReviewRewardOpportunities | null>(
    null
  );
  const reviewRewardRequestRef = useRef(0);
  const rewardFocusRefreshAt = useRef(0);
  const [showStudio, setShowStudio] = useState(false);
  const [selectedTab, setSelectedTab] = useState<'studio' | 'lookbook'>(
    () =>
      (typeof window !== 'undefined' &&
        (localStorage.getItem('selected_tab') as 'studio' | 'lookbook')) ||
      'studio'
  );

  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const [sidebarAnimating, setSidebarAnimating] = useState(false);
  const [currentVersionEntry, setCurrentVersionEntry] = useState<VersionData | null>(null);
  const [showProfile, setShowProfile] = useState(
    () =>
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('fiza_panel') === 'orders'
  );
  const [items, setItems] = useState<VersionData[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [historyParentPage, setHistoryParentPage] = useState(0);
  const [historyLastPage, setHistoryLastPage] = useState(true);
  const [historyLoadingMore, setHistoryLoadingMore] = useState(false);
  const [selectlookbook, setSelectlookbook] = useState<string>(
    typeof window !== 'undefined'
      ? localStorage.getItem('selectlookbook') || 'Explore Designers'
      : 'Explore Designers'
  );

  const fizaScrollStateRef = useRef({
    explore: 0,
    collective: 0,
    favorites: 0,
  });

  const favoritesViewRef = useRef<SavedTab>('all');

  const rememberExploreScroll = useCallback((scrollTop: number) => {
    fizaScrollStateRef.current.explore = scrollTop;
  }, []);

  const rememberCollectiveScroll = useCallback((scrollTop: number) => {
    fizaScrollStateRef.current.collective = scrollTop;
  }, []);

  const rememberFavoritesScroll = useCallback((scrollTop: number) => {
    fizaScrollStateRef.current.favorites = scrollTop;
  }, []);

  const rememberFavoritesView = useCallback((tab: SavedTab) => {
    favoritesViewRef.current = tab;
  }, []);

  // docs/fiza-explore-back-navigation-v1.md: directory search is independent of the open merchant.
  const openBusinessRef = useRef<string | null>(
    typeof window !== 'undefined' ? localStorage.getItem('username') : null
  );

  const setBusinessOpenState = useCallback((open: boolean, username?: string) => {
    const nextUsername = open ? username || null : null;
    openBusinessRef.current = nextUsername;
    setOpenBusinessUsername(nextUsername);

    if (typeof window === 'undefined') {
      return;
    }

    if (nextUsername) {
      localStorage.setItem('username', nextUsername);
    } else {
      localStorage.removeItem('username');
      clearBusinessHistory(window.history, window.location.href);
    }
  }, []);

  const setBusinessReturnRoute = useCallback((section: '' | 'Favorites' | 'Collective') => {
    setBusinessReturnSection(section);

    if (typeof window === 'undefined') {
      return;
    }

    if (section) {
      localStorage.setItem('business_return_section', section);
    } else {
      localStorage.removeItem('business_return_section');
    }
  }, []);

  const clearBusinessReturnSection = useCallback(() => {
    setBusinessReturnRoute('');
  }, [setBusinessReturnRoute]);

  // Split state for section 1 (About You)
  const [freeVisualMode, setFreeVisualMode] = useState<StudioVisualMode>('generic');
  const [freeDimensionValues, setFreeDimensionValues] = useState<Record<string, string>>({});
  const [applyFreeDimensions, setApplyFreeDimensions] = useState(false);

  const [formDataSection1, setFormDataSection1] = useState<FormDataSection1>({
    first_name: '',
    last_name: '',
    gender: 'male',
    age: '',
    weight: '',
    height: '',
    bodyType: '',
    skinColor: '',
    weightUnit: '',
    heightUnit: '',
    profilePicture: undefined,
  });

  // State for sections 2, 3, and 4 (Select Outfit, Color, Options)
  const [formDataSection234, setFormDataSection234] = useState<FormDataSection234>({
    aboutYou: formDataSection1,
    selectedOutfit: null,
    creationCategory: null,
    creationItemType: null,
    creationMode: null,
    topColor: null,
    bottomColor: null,
    fabricImageTop: undefined,
    fabricImageBottom: undefined,
    colorFabricInstructions: '', // New field for section 3
    specialInstructions: '', // Empty for section 4
    // Initialize with empty object
    stitchOptions: {},
  });
  const [showPicker, setShowPicker] = useState(false);
  const [showPickerone, setShowPickerone] = useState(false);
  const toppcolor = formDataSection234.topColor || '#5578dc';
  const bottommcolor = formDataSection234.bottomColor || '#5578dc';
  // Add these new state variables after the existing useState declarations
  const [topFabric, setTopFabric] = useState<string | null>(null);
  const [bottomFabric, setBottomFabric] = useState<string | null>(null);

  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);
  // Add this state variable near the other useState declarations
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [animationStep, setAnimationStep] = useState<'idle' | 'ticking' | 'loading' | 'complete'>(
    'idle'
  );
  const [tickedOptions, setTickedOptions] = useState<Set<string>>(new Set());
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [freeExtraViews, setFreeExtraViews] = useState<DesignView[]>([]);
  const [historyViewFocus, setHistoryViewFocus] = useState<{
    viewKey: string;
    imageId: string;
  } | null>(null);
  const [freeViewHistoryRevision, setFreeViewHistoryRevision] = useState(0);
  const [freeViewBusy, setFreeViewBusy] = useState(false);
  const [freeViewProgress, setFreeViewProgress] = useState<ViewGenerationProgress | null>(null);
  const [freeViewRequest, setFreeViewRequest] = useState<ViewRequest | null>(null);
  const [freeViewError, setFreeViewError] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);
  const [businessShareTarget, setBusinessShareTarget] = useState<{
    imageId: number;
    designName: string;
    selectedImageVersionIds: number[];
  } | null>(null);
  const [shareLink, setShareLink] = useState<string | null>(null);
  const [isGeneratingShareLink, setIsGeneratingShareLink] = useState(false);
  // const [shareStep, setShareStep] = useState<'ready' | 'generating' | 'done'>('ready');
  const [showShareSuccessModal, setShowShareSuccessModal] = useState(false);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [loadingPortfolios, setLoadingPortfolios] = useState(false);
  const [loadingPortfoliosMore, setLoadingPortfoliosMore] = useState(false);
  const [portfoliosPage, setPortfoliosPage] = useState<number>(0);
  const [portfoliosTotalPages, setPortfoliosTotalPages] = useState<number>(1);
  const [portfoliosLastPage, setPortfoliosLastPage] = useState<boolean>(false);
  const [selectedPortfolio, setSelectedPortfolio] = useState<Portfolio | null>(null);
  const [openBusinessUsername, setOpenBusinessUsername] = useState<string | null>(
    () => openBusinessRef.current
  );
  const [businessReturnSection, setBusinessReturnSection] = useState<
    '' | 'Favorites' | 'Collective'
  >(() => {
    if (typeof window === 'undefined') {
      return '';
    }

    const stored = localStorage.getItem('business_return_section');

    return stored === 'Favorites' || stored === 'Collective' ? stored : '';
  });
  const [collectiveLoading, setCollectiveLoading] = useState(false);
  const [collectiveItems, setCollectiveItems] = useState<VersionDataa[]>([]);

  const [loadingCollective, setLoadingCollective] = useState(false);
  const [collectiveFeedError, setCollectiveFeedError] = useState('');
  const [collectivePage, setCollectivePage] = useState(0);
  const [collectiveTotalPages, setCollectiveTotalPages] = useState(1);
  const [collectiveLastPage, setCollectiveLastPage] = useState(false);
  const [collectiveSort, setCollectiveSort] = useState<CollectiveFeedSort>('latest');
  const [collectiveScope, setCollectiveScope] = useState<CollectiveContentScope>('DESIGNS');
  const collectiveScopeRef = useRef<CollectiveContentScope>('DESIGNS');
  const collectiveFetchedScopeRef = useRef<CollectiveContentScope>(null);
  const collectiveRequestRef = useRef(0);
  const collectivePagingRef = useRef(false);
  const collectiveInFlightRef = useRef('');
  const collectiveSortRef = useRef<CollectiveFeedSort>(collectiveSort);
  const collectiveFetchedSortRef = useRef<CollectiveFeedSort | null>(null);
  const [favouriteItems, setFavouriteItems] = useState<FavouriteItem[]>([]);
  const [favouritePage, setFavouritePage] = useState(0);
  const [favouriteTotalPages, setFavouriteTotalPages] = useState(1);
  const [favouriteLastPage, setFavouriteLastPage] = useState(false);
  const [loadingFavourites, setLoadingFavourites] = useState(false);
  const favouriteRequestRef = useRef(0);
  const favouritePageInFlightRef = useRef(false);
  const favouriteOwnerRef = useRef(currentCartOwner());
  const [searchhTerm, setSearchhTerm] = useState('');
  const [isWhatsAppSharing, setIsWhatsAppSharing] = useState(false);
  const [mobileNavVisible, setMobileNavVisible] = useState(true);
  // docs/fiza-qa-header-push-delivery-v2.md: feed scrolling collapses mobile header.
  const [mobileHeaderHidden, setMobileHeaderHidden] = useState(false);

  useEffect(() => {
    const trackFeedScroll = (event: Event) => {
      if (window.innerWidth >= 768) {
        return;
      }

      const scroller = event.target === document ? document.scrollingElement : event.target;

      if (
        !(scroller instanceof HTMLElement) ||
        scroller.closest('[role="dialog"], [data-fiza-push-controls]')
      ) {
        return;
      }

      if (scroller.scrollTop > 80) {
        setMobileHeaderHidden(true);
      } else if (scroller.scrollTop < 10) {
        setMobileHeaderHidden(false);
      }
    };

    document.addEventListener('scroll', trackFeedScroll, true);

    return () => document.removeEventListener('scroll', trackFeedScroll, true);
  }, []);

  useEffect(() => {
    setMobileHeaderHidden(false);
  }, [selectedTab, selectlookbook]);
  const [approvalBusiness, setApprovalBusiness] = useState<{
    username: string;
    name: string;
  } | null>(null);
  const updateApprovalBusiness = useCallback((next: { username: string; name: string } | null) => {
    setApprovalBusiness((previous) =>
      previous?.username === next?.username && previous?.name === next?.name ? previous : next
    );
  }, []);
  const [nudgeOptions, setNudgeOptions] = useState(false);
  const [studioDataRevision, setStudioDataRevision] = useState(0);
  const versionHistoryRevisionRef = useRef(-1);
  const mobileChromeLastChangeRef = useRef(0);
  const previewLastScrollTopRef = useRef(0);
  const previewTouchYRef = useRef<number | null>(null);

  const searchDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const portfolioRequestSequenceRef = useRef(0);

  const setMobileChromeVisible = useCallback((visible: boolean) => {
    const now = Date.now();

    setMobileNavVisible((current) => {
      if (current === visible) {
        return current;
      }

      if (now - mobileChromeLastChangeRef.current < 140) {
        return current;
      }

      mobileChromeLastChangeRef.current = now;

      return visible;
    });
  }, []);

  const handleTabChange = (tab: 'studio' | 'lookbook') => {
    setSelectedTab(tab);
    mobileChromeLastChangeRef.current = 0;
    setMobileNavVisible(true);
    localStorage.setItem('selected_tab', tab);
  };

  const mobileNavKey: MobileNavKey = showProfile
    ? 'profile'
    : selectedTab === 'studio'
      ? 'studio'
      : selectlookbook === 'Collective'
        ? 'collective'
        : selectlookbook === 'Favorites'
          ? 'favorites'
          : 'explore';

  const setProfileVisibility = useCallback((visible: boolean) => {
    if (visible) {
      setShowStudio(false);
    }

    if (typeof window === 'undefined' || window.innerWidth >= 768) {
      setShowProfile(visible);

      return;
    }

    if (visible) {
      setShowProfile(true);

      return;
    }

    if (window.history.state?.fizaProfileOpen) {
      window.history.back();
    } else {
      setShowProfile(false);
    }
  }, []);

  // Profile is a single shared surface. Never keep the history drawer open
  // beneath it (including when entering directly from a tracking deep link).
  useEffect(() => {
    if (showProfile && showStudio) {
      setShowStudio(false);
    }
  }, [showProfile, showStudio]);

  useEffect(() => {
    if (!showProfile || typeof window === 'undefined' || window.innerWidth >= 768) {
      return;
    }

    if (!window.history.state?.fizaProfileOpen) {
      window.history.pushState(
        { ...window.history.state, fizaProfileOpen: true },
        '',
        window.location.href
      );
    }

    const handleProfilePopState = () => setShowProfile(false);
    window.addEventListener('popstate', handleProfilePopState);

    return () => window.removeEventListener('popstate', handleProfilePopState);
  }, [showProfile]);

  const warmMobileDestination = useCallback((target: MobileNavKey) => {
    if (target === 'collective') {
      void loadCollective();

      return;
    }

    if (target === 'favorites') {
      void loadFavourites();

      return;
    }

    if (target === 'profile') {
      void loadUserProfile();
    }
  }, []);

  const navigateMobile = useCallback(
    (target: MobileNavKey) => {
      mobileChromeLastChangeRef.current = 0;
      setMobileNavVisible(true);

      if (target === 'profile') {
        setProfileVisibility(true);

        return;
      }

      // Any real bottom-nav move leaves the business detail. Profile is an overlay,
      // so opening/closing Profile can preserve the business underneath.
      setBusinessOpenState(false);
      clearBusinessReturnSection();

      if (showProfile && typeof window !== 'undefined' && window.history.state?.fizaProfileOpen) {
        window.history.back();
      }
      setShowProfile(false);

      if (target !== 'studio') {
        setShowStudio(false);
      }

      if (target === 'studio') {
        // A tab change resumes the existing draft. Only explicit design actions reset it.
        setSelectedTab('studio');
        window.setTimeout(() => {
          localStorage.removeItem('business_return_section');
          localStorage.setItem('selected_tab', 'studio');
        }, 0);

        return;
      }

      const section =
        target === 'collective'
          ? 'Collective'
          : target === 'favorites'
            ? 'Favorites'
            : 'Explore Designers';

      setSelectedTab('lookbook');
      setSelectlookbook(section);

      window.setTimeout(() => {
        localStorage.setItem('selected_tab', 'lookbook');
        localStorage.setItem('selectlookbook', section);

        if (target === 'explore') {
          localStorage.removeItem('business_return_section');
        }
      }, 0);
    },
    [clearBusinessReturnSection, setBusinessOpenState, setProfileVisibility, showProfile]
  );

  // Load social feeds only when the user opens them. Keep already-loaded data in memory
  // while switching between the mobile navigation tabs.
  useEffect(() => {
    if (!isLoggedIn || selectedTab !== 'lookbook') {
      return;
    }

    if (
      selectlookbook === 'Collective' &&
      collectiveScope !== null &&
      (collectiveItems.length === 0 ||
        collectiveFetchedSortRef.current !== collectiveSort ||
        collectiveFetchedScopeRef.current !== collectiveScope)
    ) {
      void fetchCollective(0, false);
    } else if (selectlookbook === 'Favorites' && favouriteItems.length === 0) {
      fetchFavourites(0, false);
    }
  }, [selectlookbook, selectedTab, isLoggedIn, collectiveSort, collectiveScope]);

  useEffect(() => {
    if (currentStep !== 3) {
      setNudgeOptions(false);

      return;
    }

    let resetTimer: number | undefined;
    const timer = window.setTimeout(() => {
      setNudgeOptions(true);
      resetTimer = window.setTimeout(() => setNudgeOptions(false), 1200);
    }, 2400);

    return () => {
      window.clearTimeout(timer);

      if (resetTimer) {
        window.clearTimeout(resetTimer);
      }
    };
  }, [currentStep]);

  const handleShowStudio = () => {
    setSidebarAnimating(true);
    // Use setTimeout to ensure the element is rendered before applying the show animation
    setTimeout(() => {
      setShowStudio(true);
    }, 10);
  };

  // STUDIO_RESULT_MULTIVIEW_QA.md: same public-link modal for both Studio modes.
  const openBusinessShareModal = (
    imageId: number,
    designName: string,
    selectedImageVersionIds: number[]
  ) => {
    if (!Number.isSafeInteger(imageId) || imageId <= 0) {
      toast.error('Save your design before sharing it.');

      return;
    }
    setBusinessShareTarget({ imageId, designName, selectedImageVersionIds });
    setShareLink(null);
    setShowShareSuccessModal(false);
    setShowShareModal(true);
  };

  const openFreeShareModal = () => {
    setBusinessShareTarget(null);
    setShareLink(null);
    setShowShareSuccessModal(false);
    setShowShareModal(true);
  };

  const handleWhatsAppShare = async () => {
    setIsWhatsAppSharing(true);

    const link = await handleGenerateShareLink(null); // Free Studio, not prior Business Studio

    if (typeof link === 'string') {
      handleShareWithLink(link);
    } else {
      //
      //console.error('Failed to generate WhatsApp share link');
    }

    setIsWhatsAppSharing(false);
  };

  const handleShareWithLink = (link: string) => {
    const whatsappText = link; // Just the link or customize message

    window.open(`https://wa.me/?text=${encodeURIComponent(whatsappText)}`, '_blank');
    setShowShareModal(false);
  };

  const handleShare = (platform: string) => {
    //const shareText = `Check out my AI-generated outfit design on Darzee!`;
    const shareUrl = shareLink || 'Check out my AI-generated outfit design on Darzee!';

    switch (platform) {
      case 'whatsapp': {
        const whatsappText = `${shareUrl}`;
        window.open(`https://wa.me/?text=${encodeURIComponent(whatsappText)}`, '_blank');
        break;
      }
      case 'telegram': {
        window.open(`https://telegram.me/share/url?url=${encodeURIComponent(shareUrl)}`, '_blank');
        break;
      }
      case 'email': {
        const emailBody = `$${shareUrl}`;
        window.open(
          `mailto:?subject=${encodeURIComponent(
            'Check out my AI-generated outfit design on Darzee!'
          )}&body=${encodeURIComponent(emailBody)}`,
          '_blank'
        );
        break;
      }
      case 'twitter': {
        const twitterText = `${shareUrl}`;
        window.open(
          `https://twitter.com/intent/tweet?text=${encodeURIComponent(twitterText)}`,
          '_blank'
        );
        break;
      }
      case 'facebook': {
        window.open(
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
          '_blank'
        );
        break;
      }
      case 'copy': {
        const copyText = `${shareUrl}`;
        navigator.clipboard.writeText(copyText).then(() => {
          toast.success('Link copied to clipboard!');
        });
        break;
      }
      default:
        break;
    }

    setShowShareModal(false);
  };

  // STUDIO_RESULT_MULTIVIEW_QA.md: backend returns an expiring public Fiza link.
  // Do not silently rewrite localhost/staging URLs onto production.
  const handleGenerateShareLink = async (
    requestedTarget?: {
      imageId: number;
      designName: string;
      selectedImageVersionIds: number[];
    } | null
  ): Promise<string | null> => {
    const target = requestedTarget === undefined ? businessShareTarget : requestedTarget;
    const imageId = target?.imageId || currentVersionEntry?.parentId || currentVersionEntry?.id;

    if (!imageId || !Number.isSafeInteger(imageId) || imageId <= 0) {
      toast.error('Save a design before creating its public preview link.');

      return null;
    }

    let designName = target?.designName || formDataSection234?.selectedOutfit || '';

    if (!designName && !target && currentVersionEntry?.data) {
      try {
        const parsed = JSON.parse(currentVersionEntry.data);
        designName = String(
          parsed?.businessStudio?.serviceName || parsed?.selectedOutfit || 'design'
        );
      } catch {
        designName = 'design';
      }
    }
    const slug =
      designName
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 64)
        .toLowerCase() || 'design';

    setIsGeneratingShareLink(true);
    setShareLink(null);
    try {
      // A shared link represents explicit finalized selections, not drafts.
      const selectedIds = target?.selectedImageVersionIds || selectedPublicViewIds(imageId);
      await saveStudioPublicGallery(imageId, selectedIds);
      const response = await api.postRequest('link_share/generate', {
        imageId,
        parameters: ['outfit_' + slug],
      });
      const returned = response?.data?.link;

      if (!response?.status || typeof returned !== 'string') {
        throw new Error('Fiza did not return a public preview link.');
      }
      // The backend can return its own Origin-derived host. Use the saved UUID
      // on this running Fiza frontend, never on a raw image storage URL.
      const previewLink = normalizeStudioShareLink(returned, window.location.origin);
      setShareLink(previewLink);

      return previewLink;
    } catch (error: any) {
      // No S3 link fallback: a failed public link must remain a visible error.
      console.warn('[Fiza Studio] public share-link creation failed', {
        message: error?.message || 'Unknown error',
      });
      toast.error(error?.message || 'Unable to create a public preview link.');

      return null;
    } finally {
      setIsGeneratingShareLink(false);
    }
  };

  // Add this useEffect to fetch skin colors when component mounts
  useEffect(() => {
    if (selectedTab !== 'studio' || skinColors.length > 0) {
      return;
    }

    const fetchSkinColors = async () => {
      setLoadingSkinColors(true);
      setError(null);
      try {
        const response = await requestWithCache(
          'master:body-colors',
          () => api.getRequest('master-data/body-colors'),
          { ttlMs: FIZA_CACHE_TTL.masterData }
        );

        if (response.status && response.data) {
          setSkinColors(response.data);
        } else {
          setError('Failed to fetch skin colors');
        }
      } catch (err) {
        setError('An error occurred while fetching skin colors');
      } finally {
        setLoadingSkinColors(false);
      }
    };

    fetchSkinColors();
  }, [selectedTab, skinColors.length]);

  // Add this useEffect to fetch weight units when component mounts
  useEffect(() => {
    if (selectedTab !== 'studio' || weightUnits.length > 0) {
      return;
    }

    const fetchWeightUnits = async () => {
      setLoadingWeightUnits(true);
      setError(null);
      try {
        const response = await requestWithCache(
          'master:weight-units',
          () => api.getRequest('master-data/weight-units'),
          { ttlMs: FIZA_CACHE_TTL.masterData }
        );

        if (response.status && response.data) {
          setWeightUnits(response.data);

          // Set default weight unit to the first option if available
          if (response.data.length > 0 && !formDataSection1.weightUnit) {
            setFormDataSection1((prev) => ({
              ...prev,
              weightUnit: response.data[0].weightUnit,
            }));
          }
        } else {
          setError('Failed to fetch weight units');
        }
      } catch (err) {
        setError('An error occurred while fetching weight units');
      } finally {
        setLoadingWeightUnits(false);
      }
    };

    fetchWeightUnits();
  }, [selectedTab, weightUnits.length]);

  useEffect(() => {
    if (selectedTab !== 'studio' || heightUnits.length > 0) {
      return;
    }

    const fetchHeightUnits = async () => {
      setLoadingHeightUnits(true);
      setError(null);
      try {
        const response = await requestWithCache(
          'master:height-units',
          () => api.getRequest('master-data/height-units'),
          { ttlMs: FIZA_CACHE_TTL.masterData }
        );

        if (response.status && response.data) {
          setHeightUnits(response.data);

          // Set default height unit to the first option if available
          if (response.data.length > 0 && !formDataSection1.heightUnit) {
            setFormDataSection1((prev) => ({
              ...prev,
              heightUnit: response.data[0].heightUnit,
            }));
          }
        } else {
          setError('Failed to fetch height units');
        }
      } catch (err) {
        setError('An error occurred while fetching height units');
      } finally {
        setLoadingHeightUnits(false);
      }
    };

    fetchHeightUnits();
  }, [selectedTab, heightUnits.length]);

  const refreshCoinBalance = useCallback(async () => {
    const token = getValueFromLocalStorage('userToken') || getValueFromLocalStorage('token');

    if (!token) {
      setIsLoggedIn(false);
      setCoinBalance(0);

      return;
    }

    setIsLoggedIn(true);

    try {
      // User-specific: in-flight de-duplication only, never a long-lived resolved cache.
      const response = await requestWithCache('user:coin-balance', () =>
        api.getRequest('coin/balance', { Accept: '*/*' })
      );

      setCoinBalance(
        response?.status && response.data !== null && response.data !== undefined
          ? response.data ?? 0
          : 0
      );
    } catch {
      setCoinBalance(0);
    }
  }, []);

  // docs/fiza-earned-coin-wallet-v1.md:
  // Verified, read-only delivered-item opportunities from the existing ledger.
  const refreshReviewOpportunities = useCallback(async () => {
    const requestId = ++reviewRewardRequestRef.current;
    try {
      const result = await loadReviewRewardOpportunities();

      if (reviewRewardRequestRef.current === requestId) {
        setRewardOpportunities(result);
      }
    } catch {
      // Older staging, denied auth, or disabled media: retain normal Top Up.
      if (reviewRewardRequestRef.current === requestId) {
        setRewardOpportunities(null);
      }
    }
  }, []);

  useEffect(() => {
    if (!isLoggedIn) {
      ++reviewRewardRequestRef.current;
      setRewardOpportunities(null);

      return;
    }
    void refreshReviewOpportunities();
    const afterReview = () => {
      void refreshReviewOpportunities();
      void refreshCoinBalance();
    };
    const afterLink = () => {
      // Immediately clear stale user-specific totals on login/account changes.
      ++reviewRewardRequestRef.current;
      rewardFocusRefreshAt.current = 0;
      setRewardOpportunities(null);
      void refreshReviewOpportunities();
    };
    const onMarketplaceUpdate = () => {
      // A new delivered-item notification may make a reward available.
      void refreshReviewOpportunities();
    };
    const onFocus = () => {
      if (document.hidden) {
        return;
      }
      const now = Date.now();

      if (now - rewardFocusRefreshAt.current < 60000) {
        return;
      }
      rewardFocusRefreshAt.current = now;
      void refreshReviewOpportunities();
    };
    window.addEventListener('fiza:review-rewards-updated', afterReview);
    window.addEventListener('fiza:customer-order-linked', afterLink);
    window.addEventListener('fiza:auth-changed', afterLink);
    window.addEventListener('fiza:marketplace-notification-received', onMarketplaceUpdate);
    window.addEventListener('focus', onFocus);

    return () => {
      window.removeEventListener('fiza:review-rewards-updated', afterReview);
      window.removeEventListener('fiza:customer-order-linked', afterLink);
      window.removeEventListener('fiza:auth-changed', afterLink);
      window.removeEventListener('fiza:marketplace-notification-received', onMarketplaceUpdate);
      window.removeEventListener('focus', onFocus);
    };
  }, [isLoggedIn, refreshReviewOpportunities, refreshCoinBalance]);

  const openReviewOpportunity = (orderId: number) => {
    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return;
    }
    const next = new URL(window.location.href);
    next.searchParams.set('fiza_panel', 'orders');
    next.searchParams.set('focus_order_id', String(orderId));
    window.history.replaceState(window.history.state, '', next.toString());
    setShowProfile(true);
    window.dispatchEvent(new CustomEvent('fiza:focus-order', { detail: { orderId } }));
  };

  // Detect login without turning every Studio step into a balance request.
  useEffect(() => {
    const token = getValueFromLocalStorage('userToken') || getValueFromLocalStorage('token');

    if (!token) {
      if (isLoggedIn) {
        setIsLoggedIn(false);
      }
      setCoinBalance(0);

      return;
    }

    if (!isLoggedIn) {
      void refreshCoinBalance();
    }
  }, [currentStep, isLoggedIn, refreshCoinBalance]);

  // A successful generation/edit is the event that actually consumes coins.
  useEffect(() => {
    if (isLoggedIn && studioDataRevision > 0) {
      void refreshCoinBalance();
    }
  }, [studioDataRevision, isLoggedIn, refreshCoinBalance]);

  // Add this useEffect to update the fabric URLs whenever fabricImageTop or fabricImageBottom changes
  useEffect(() => {
    // Update topFabric when fabricImageTop changes
    if (formDataSection234.fabricImageTop && formDataSection234.fabricImageTop.length > 0) {
      setTopFabric(formDataSection234.fabricImageTop[0].short_lived_url);
    } else {
      setTopFabric(null);
    }

    // Update bottomFabric when fabricImageBottom changes
    if (formDataSection234.fabricImageBottom && formDataSection234.fabricImageBottom.length > 0) {
      setBottomFabric(formDataSection234.fabricImageBottom[0].short_lived_url);
    } else {
      setBottomFabric(null);
    }
  }, [formDataSection234.fabricImageTop, formDataSection234.fabricImageBottom]);

  // Fetch outfit options when gender changes
  useEffect(() => {
    const fetchOutfitOptions = async () => {
      const storedUserData = localStorage.getItem('fizaaiuser');

      let genderrr = 'male';

      if (storedUserData) {
        try {
          const userData = JSON.parse(storedUserData);
          genderrr = userData?.user?.userPreference?.gender;
          // eslint-disable-next-line no-console
          //console.log(genderrr);
        } catch (error) {
          // Optional: Handle JSON parse errors
          setError('Corrupted user data in storage');

          return;
        }
      }

      setLoading(true);

      try {
        const response = await requestWithCache(
          `master:outfits:${genderrr}`,
          () => api.getRequest(`master-data/outfits/?gender=${genderrr}`),
          { ttlMs: FIZA_CACHE_TTL.masterData }
        );

        if (response.status && response.data) {
          setOutfitOptions(response.data);
        } else {
          setError('Failed to fetch outfit options');
        }
      } catch (err) {
        setError('An error occurred while fetching outfit options');
        // eslint-disable-next-line no-console
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (selectedTab === 'studio' && currentStep === 2) {
      fetchOutfitOptions();
    }
  }, [selectedTab, currentStep, formDataSection1.gender]);

  // Fetch stitch options when outfit is selected and moving to step 4
  useEffect(() => {
    const fetchStitchOptions = async () => {
      if (!formDataSection234.selectedOutfit || outfit_index === undefined) {
        setStitchOptionGroups([]);
        setLoadingStitchOptions(false);
        setError(null);

        return;
      }

      // Don't fetch stitch options if popup is showing
      if (showStudio) {
        return null;
      }

      setLoadingStitchOptions(true);
      setError(null);
      try {
        const response = await requestWithCache(
          `master:stitch-options:${outfit_index}`,
          () => api.getRequest(`fiza/outfit/${outfit_index}/stitch_options`),
          { ttlMs: FIZA_CACHE_TTL.masterData }
        );

        if (response.status && response.data) {
          setStitchOptionGroups(response.data);

          // Initialize stitch options with null values using label as key
          const initialStitchOptions: Record<string, string | number | null> = {};

          // Process all stitch options and set null values initially
          response.data.forEach((group: StitchOptionGroup) => {
            group.stitch_options.forEach((option: StitchOption) => {
              // Set all options to null initially, using label as key
              initialStitchOptions[option.label] = null;
            });
          });

          // Update the form data with initial stitch options
          setFormDataSection234((prev) => ({
            ...prev,
            // A reopened saved creation wins over defaults fetched later.
            stitchOptions: { ...initialStitchOptions, ...prev.stitchOptions },
          }));
        } else {
          setError('Failed to fetch stitch options');
        }
      } catch (err) {
        setError('An error occurred while fetching stitch options');
        // eslint-disable-next-line no-console
        console.error(err);
      } finally {
        setLoadingStitchOptions(false);
      }
    };

    if (selectedTab === 'studio' && currentStep === 4) {
      fetchStitchOptions();
    }
  }, [selectedTab, currentStep, formDataSection234.selectedOutfit, outfit_index]);

  // Add this useEffect to keep formDataSection234.aboutYou in sync with formDataSection1
  useEffect(() => {
    setFormDataSection234((prev) => ({
      ...prev,
      aboutYou: formDataSection1,
    }));
  }, [formDataSection1]);

  useEffect(() => {
    const fetchBodyTypes = async () => {
      if (selectedTab !== 'studio' || !formDataSection1.gender) {
        return;
      }

      setLoadingBodyTypes(true);
      setError(null);
      try {
        const genderId = formDataSection1.gender === 'male' ? 1 : 2;
        const response = await requestWithCache(
          `master:body-types:${genderId}`,
          () => api.getRequest(`master-data/body-types/gender?genderId=${genderId}`),
          { ttlMs: FIZA_CACHE_TTL.masterData }
        );

        if (response.status && response.data) {
          setBodyTypes(response.data);
          // Only reset bodyType if it's not valid for the current gender
          // Check if current bodyType exists in the new data
          const currentBodyType = formDataSection1.bodyType;
          const isCurrentBodyTypeValid = response.data.some(
            (bt: BodyType) => bt.bodyType === currentBodyType
          );

          if (!isCurrentBodyTypeValid && currentBodyType !== '') {
            // Reset bodyType only if it's not valid for the current gender
            setFormDataSection1((prev) => ({
              ...prev,
              bodyType: '',
            }));
          }
        } else {
          setError('Failed to fetch body types');
        }
      } catch (err) {
        setError('An error occurred while fetching body types');
      } finally {
        setLoadingBodyTypes(false);
      }
    };

    fetchBodyTypes();
  }, [selectedTab, formDataSection1.gender]);

  // Resolve persisted auth/profile before rendering either Studio or onboarding.
  useEffect(() => {
    const token = getValueFromLocalStorage('userToken') || getValueFromLocalStorage('token');

    if (!token) {
      setpopup(true);
      setAuthHydrated(true);

      return;
    }

    const returnToShare = verifiedPublicShareReturn();

    if (returnToShare) {
      // docs/fiza-public-share-navigation-qa-20261118.md: verified visitor returns to shared content.
      window.location.replace(returnToShare);

      return;
    }
    setpopup(false);
    // docs/fiza-profile-onboarding-impact.md: profile setup must not replace Explore.
    setCurrentStep((current) => (current === 1 ? 2 : current));
    setAuthHydrated(true);
  }, []);

  // docs/fiza-signup-otp-transition-qa-v1.md: after an OTP login,
  // reconcile the modal in the mounted shell, without a page refresh.
  // Never log the phone, token, or profile while diagnosing this transition.
  useEffect(() => {
    const afterVerifiedAuth = () => {
      const token = getValueFromLocalStorage('userToken') || getValueFromLocalStorage('token');

      if (!token) {
        return;
      }

      const returnToShare = verifiedPublicShareReturn();

      if (returnToShare) {
        console.debug('FIZA_PUBLIC_SHARE_AUTH_RETURN');
        window.location.replace(returnToShare);

        return;
      }
      setpopup(false);
      setAuthHydrated(true);
      setCurrentStep((current) => (current === 1 ? 2 : current));

      // A newly verified account starts on Explore; Studio remains accessible.
      if (!localStorage.getItem('fizaaiuser')) {
        setSelectedTab('lookbook');
        localStorage.setItem('selected_tab', 'lookbook');
      }
      void refreshCoinBalance();
      console.debug('FIZA_SIGNUP_AUTH_SHELL_UPDATED');
    };

    window.addEventListener('fiza:auth-changed', afterVerifiedAuth);

    return () => window.removeEventListener('fiza:auth-changed', afterVerifiedAuth);
  }, [refreshCoinBalance]);

  // Group all effects
  useEffect(() => {
    if (popup) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [popup]);

  // docs/fiza-signup-otp-transition-qa-v1.md: a profile can load after
  // a verified OTP dismisses the modal. Hydrate it when the lookup finishes.
  useEffect(() => {
    const hydrateVerifiedUserProfile = () => {
      try {
        const storedUserData = localStorage.getItem('fizaaiuser');

        if (storedUserData) {
          const userData = JSON.parse(storedUserData);

          if (userData.user) {
            // Update formDataSection1 with the user data
            setFormDataSection1((prevData) => ({
              ...prevData,
              first_name: userData.user.first_name || '',
              last_name: userData.user.last_name || '',
              gender: userData.user.userPreference?.gender || 'male',
              age: userData.user.userPreference?.age || '',
              weight: userData.user.userPreference?.weight?.toString() || '',
              height: userData.user.userPreference?.height?.toString() || '',
              bodyType: userData.user.userPreference?.bodyType || '',
              skinColor: userData.user.userPreference?.colorCode || '',
              weightUnit: userData.user.userPreference?.weightUnit || '',
              heightUnit: userData.user.userPreference?.heightUnit || '',
              profilePicture: userData.user.userPreference?.profilePicture
                ? [{ short_lived_url: userData.user.userPreference.profilePicture }]
                : undefined,
            }));

            // If you need to set the mobile number as well
            if (userData.user.phoneNumber) {
              setUserMobileNumber(userData.user.phoneNumber);
            }
          }
        }
      } catch (error) {
        // eslint-disable-next-line no-console
        console.warn('FIZA_SIGNUP_PROFILE_HYDRATE_ERROR', {
          type: (error as Error)?.name || 'unknown',
        });
      }
    };

    hydrateVerifiedUserProfile();
    window.addEventListener('fiza:profile-refreshed', hydrateVerifiedUserProfile);

    return () => window.removeEventListener('fiza:profile-refreshed', hydrateVerifiedUserProfile);
  }, [isLoggedIn]);

  // Version history is expensive because the current backend returns parents and
  // children separately. Load it only when the drawer is opened, then keep it until
  // a real generation/edit changes Studio data.
  /** docs/fiza-studio-version-history-batch-qa-v1.md: owner-safe grouped reads. */
  const loadVersionChildren = async (parents: VersionData[], zone: string) =>
    loadStudioChildHistory<VersionData>(
      parents,
      async (parentIds) => {
        const selected = parents.filter((p) => parentIds.includes(p.id));
        const cacheKey = `user:version-children-batch:${selected
          .map((p) => `${p.userId}:${p.id}:${p.children}`)
          .join(',')}:${zone}`;
        const response = await requestWithCache(
          cacheKey,
          () =>
            api.getRequest(`fiza/image/fetch_by_parents?parentIds=${parentIds.join(',')}`, {
              Accept: '*/*',
              'time-zone': zone,
            }),
          { ttlMs: FIZA_CACHE_TTL.versionChildren }
        );

        return response?.data;
      },
      async (parent) => {
        const childVersions = await requestWithCache(
          `user:version-children:${parent.userId}:${parent.id}:${parent.children}:${zone}`,
          () =>
            api
              .getRequest(
                `fiza/image/fetch_by_parent?pageNo=0&pageSize=100&sortBy=id&sortDir=ASC&parentId=${parent.id}`,
                { Accept: '*/*', 'time-zone': zone }
              )
              .then((res) => res?.data?.content || []),
          { ttlMs: FIZA_CACHE_TTL.versionChildren }
        );

        return Array.isArray(childVersions) ? childVersions : [];
      }
    );

  useEffect(() => {
    if (!isLoggedIn) {
      versionHistoryRevisionRef.current = -1;

      return;
    }

    if (!showStudio || versionHistoryRevisionRef.current === studioDataRevision) {
      return;
    }

    let cancelled = false;

    const fetchVersions = async () => {
      if (items.length === 0) {
        setLoadingVersions(true);
      }

      // Timezone is available from the browser; no location/IP request is needed.
      const zone = getBrowserTimeZone();

      try {
        const parentRes = await requestWithCache(`user:versions:parents:${zone}`, () =>
          api.getRequest('fiza/image/versions?pageNo=0&pageSize=24&sortBy=id&sortDir=DESC', {
            Accept: '*/*',
            'time-zone': zone,
          })
        );

        const parents: VersionData[] = parentRes?.data?.content || [];

        if (!cancelled) {
          setHistoryParentPage(0);
          setHistoryLastPage(
            Boolean(parentRes?.data?.isLastPage ?? parentRes?.data?.lastPage ?? parents.length < 24)
          );
        }

        // First-open responsiveness: render parent cards as soon as possible,
        // then fill child versions progressively instead of waiting for the N+1 fan-out.
        if (!cancelled && items.length === 0) {
          setItems(parents);
          setLoadingVersions(false);
        }

        // One bounded child batch per 25 parents; retain the old endpoint fallback.
        const children: VersionData[] = await loadVersionChildren(parents, zone);

        if (!cancelled) {
          setItems([...parents, ...children]);
          versionHistoryRevisionRef.current = studioDataRevision;
        }
      } catch (err) {
        console.error('Failed to fetch versions:', err);

        if (!cancelled && items.length === 0) {
          setItems([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingVersions(false);
        }
      }
    };

    void fetchVersions();

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, showStudio, studioDataRevision]);

  /** docs/fiza-studio-version-history-batch-qa-v1.md: load older parent pages. */
  const loadOlderHistoryVersions = async () => {
    if (!isLoggedIn || historyLoadingMore || historyLastPage) {
      return;
    }
    setHistoryLoadingMore(true);
    const zone = getBrowserTimeZone();
    const nextPage = historyParentPage + 1;
    try {
      const response = await requestWithCache(
        `user:versions:parents:${zone}:page:${nextPage}`,
        () =>
          api.getRequest(
            `fiza/image/versions?pageNo=${nextPage}&pageSize=24&sortBy=id&sortDir=DESC`,
            { Accept: '*/*', 'time-zone': zone }
          )
      );
      const parents: VersionData[] = response?.data?.content || [];

      if (!parents.length) {
        setHistoryLastPage(true);

        return;
      }
      setItems((current) => {
        const map = new Map(current.map((version) => [version.id, version]));
        parents.forEach((version) => map.set(version.id, version));

        return Array.from(map.values());
      });
      setHistoryParentPage(nextPage);
      setHistoryLastPage(
        Boolean(response?.data?.isLastPage ?? response?.data?.lastPage ?? parents.length < 24)
      );
      const children = await loadVersionChildren(parents, zone);
      setItems((current) => {
        const map = new Map(current.map((version) => [version.id, version]));
        children.forEach((version) => map.set(version.id, version));

        return Array.from(map.values());
      });
    } catch (error) {
      console.error('FIZA_STUDIO_HISTORY_MORE_FAILED', {
        reason: error instanceof Error ? error.name : 'unknown',
      });
    } finally {
      setHistoryLoadingMore(false);
    }
  };

  // docs/fiza-collective-staging-integration.md: sort-scoped request lifecycle.
  const fetchCollective = async (pageNo = 0, append = false) => {
    // A sort switch immediately invalidates the old request, even while
    // React is waiting to render the new selected sort.
    const requestedSort = collectiveSort;
    const requestedScope = collectiveScope;

    if (
      requestedScope === null ||
      requestedSort !== collectiveSortRef.current ||
      requestedScope !== collectiveScopeRef.current
    ) {
      return;
    }
    const signature = `${requestedSort}:${requestedScope}:${pageNo}`;

    if (collectivePagingRef.current && (append || collectiveInFlightRef.current === signature)) {
      return;
    }
    const revision = append ? collectiveRequestRef.current : ++collectiveRequestRef.current;
    collectivePagingRef.current = true;
    collectiveInFlightRef.current = signature;
    setLoadingCollective(true);
    try {
      const query = collectiveSortParams(requestedSort);
      const url = `fiza/collective/feed?pageNo=${pageNo}&pageSize=${FIZA_PAGE_SIZE.collective}&${query}&contentScope=${requestedScope}`;
      // Session pagination is already deduplicated above; a shared response
      // cache could return an older sort's in-flight first page after A→B→A.
      const response = await api.getRequest(url, { Accept: '*/*' });

      if (
        revision !== collectiveRequestRef.current ||
        requestedSort !== collectiveSortRef.current ||
        requestedScope !== collectiveScopeRef.current
      ) {
        return;
      }

      if (response.status && response.data && Array.isArray(response.data.content)) {
        const content = response.data.content as VersionDataa[];
        const currentPage =
          typeof response.data.currentPage === 'number' ? response.data.currentPage : pageNo;
        const reportedPages =
          typeof response.data.totalPages === 'number' ? response.data.totalPages : null;
        const totalPages = reportedPages ?? 1;
        const lastPage =
          response.data.lastPage === true ||
          (reportedPages !== null && reportedPages > 0 && currentPage + 1 >= reportedPages) ||
          content.length < FIZA_PAGE_SIZE.collective;
        setCollectiveItems((prev) =>
          append ? mergeCollectivePage(prev, content) : mergeCollectivePage([], content)
        );
        setCollectivePage(currentPage);
        setCollectiveTotalPages(totalPages);
        setCollectiveLastPage(lastPage);
        collectiveFetchedSortRef.current = requestedSort;
        collectiveFetchedScopeRef.current = requestedScope;
        setCollectiveFeedError('');
      } else {
        // Diagnostic metadata only; never log customer content or credentials.
        console.error('[Fiza Collective] Unexpected feed response', {
          sort: requestedSort,
          page: pageNo,
          status: response.status,
          hasContent: Array.isArray(response.data?.content),
        });
        setCollectiveFeedError('Collective feed could not be loaded. Please retry.');

        if (!append) {
          setCollectiveLastPage(true);
        }
      }
    } catch (err) {
      if (
        revision !== collectiveRequestRef.current ||
        requestedSort !== collectiveSortRef.current ||
        requestedScope !== collectiveScopeRef.current
      ) {
        return;
      }
      console.error('[Fiza Collective] Unable to read feed', err);
      setCollectiveFeedError('Collective feed could not be loaded. Please retry.');

      // Avoid erasing already loaded posts on a temporary network failure.
      if (!append && collectiveItems.length === 0) {
        setCollectiveLastPage(true);
      }
    } finally {
      if (revision === collectiveRequestRef.current) {
        collectivePagingRef.current = false;
        collectiveInFlightRef.current = '';
        setLoadingCollective(false);
      }
    }
  };

  // docs/fiza-saved-hub-redesign-qa-v1.md: signed-in saved feeds are
  // account-scoped, deduplicated, and refreshed after real save/unsave actions.
  const fetchFavourites = async (pageNo = 0, append = false) => {
    const sequence = ++favouriteRequestRef.current;
    const owner = currentCartOwner();
    setLoadingFavourites(true);

    try {
      const url = `fiza/collective/fav_list?pageNo=${pageNo}&pageSize=${FIZA_PAGE_SIZE.favorites}&sortBy=id&sortDir=DESC`;
      const response = await requestWithCache(
        `feed:favorites:${owner}:${pageNo}`,
        () => api.getRequest(url, { Accept: '*/*' }, { silent: true }),
        { ttlMs: 0 }
      );

      if (sequence !== favouriteRequestRef.current || owner !== currentCartOwner()) {
        return;
      }

      if (response?.status && Array.isArray(response?.data?.content)) {
        const content: FavouriteItem[] = response.data.content;
        const isLastPage =
          response.data.isLastPage ??
          response.data.lastPage ??
          pageNo + 1 >= Number(response.data.totalPages || 1);
        const currentPage =
          typeof response.data.currentPage === 'number' ? response.data.currentPage : pageNo;
        const totalPages = Number(response.data.totalPages || 1);

        setFavouriteItems((previous) => {
          const merged = append ? [...previous, ...content] : content;

          return Array.from(new Map(merged.map((item) => [item.id, item])).values());
        });
        setFavouritePage(currentPage);
        setFavouriteTotalPages(totalPages);
        setFavouriteLastPage(Boolean(isLastPage));
        console.debug('FIZA_SAVED_FEED_PAGE', { page: pageNo, count: content.length });
      } else if (!append) {
        setFavouriteItems([]);
        console.warn('FIZA_SAVED_FEED_UNAVAILABLE', { page: pageNo });
      }
    } catch {
      if (sequence === favouriteRequestRef.current && owner === currentCartOwner()) {
        console.warn('FIZA_SAVED_FEED_ERROR', { page: pageNo });

        if (!append) {
          setFavouriteItems([]);
        }
      }
    } finally {
      if (sequence === favouriteRequestRef.current) {
        setLoadingFavourites(false);
      }

      if (append) {
        favouritePageInFlightRef.current = false;
      }
    }
  };

  // docs/fiza-saved-hub-redesign-qa-v1.md: never display one account's Saved feed to another.
  useEffect(() => {
    const clearForAccountChange = () => {
      const owner = currentCartOwner();

      if (owner === favouriteOwnerRef.current) {
        return;
      }
      favouriteOwnerRef.current = owner;
      // docs/fiza-studio-tab-persistence-v1.md: discard private in-memory drafts on owner change.
      setStudioSessionKey((current) => current + 1);
      setBusinessCreationToOpen(null);
      setFreeDesignToFindBusiness(null);
      setHistoryViewFocus(null);
      setBusinessResultVisible(false);
      setApprovalBusiness(null);
      setShowStudio(false);
      console.debug('FIZA_STUDIO_OWNER_RESET');
      ++favouriteRequestRef.current;
      favouritePageInFlightRef.current = false;
      setFavouriteItems([]);
      setFavouritePage(0);
      setFavouriteTotalPages(1);
      setFavouriteLastPage(false);
      setLoadingFavourites(false);
      favoritesViewRef.current = 'all';
      fizaScrollStateRef.current.favorites = 0;
      invalidateRequestCache('feed:favorites:');
      console.debug('FIZA_SAVED_ACCOUNT_RESET');

      if (
        owner !== 'anonymous' &&
        isLoggedIn &&
        selectedTab === 'lookbook' &&
        selectlookbook === 'Favorites'
      ) {
        void fetchFavourites(0, false);
      }
    };
    clearForAccountChange();
    window.addEventListener('fiza:auth-changed', clearForAccountChange);

    return () => window.removeEventListener('fiza:auth-changed', clearForAccountChange);
  }, [isLoggedIn, selectedTab, selectlookbook]);

  useEffect(() => {
    const changed = () => {
      invalidateRequestCache('feed:favorites:');

      if (isLoggedIn && selectedTab === 'lookbook' && selectlookbook === 'Favorites') {
        void fetchFavourites(0, false);
      }
    };
    window.addEventListener('fiza:favorites-changed', changed);

    return () => window.removeEventListener('fiza:favorites-changed', changed);
  }, [isLoggedIn, selectedTab, selectlookbook]);

  const handleLoadMoreCollective = () => {
    if (collectivePagingRef.current || collectiveLastPage) {
      return;
    }
    void fetchCollective(collectivePage + 1, true);
  };

  const handleLoadMoreFavourites = () => {
    if (loadingFavourites || favouriteLastPage || favouritePageInFlightRef.current) {
      return;
    }
    favouritePageInFlightRef.current = true;
    void fetchFavourites(favouritePage + 1, true);
  };

  // Keep the Explore business list in memory while moving between Fiza sections.
  useEffect(() => {
    if (
      selectedTab === 'lookbook' &&
      selectlookbook === 'Explore Designers' &&
      portfolios.length === 0 &&
      !loadingPortfolios
    ) {
      fetchPortfolios(0, false, searchhTerm);
    }
  }, [selectedTab, selectlookbook]);

  // Restore a saved merchant independently of the public directory page. Never
  // replace the directory with the result of a saved-username lookup.
  useEffect(() => {
    const username = openBusinessUsername;

    if (
      selectedTab !== 'lookbook' ||
      selectlookbook !== 'Explore Designers' ||
      !username ||
      openBusinessRef.current !== username ||
      selectedPortfolio?.userName === username
    ) {
      return;
    }

    let active = true;
    const url = `portfolio/fetch-all?pageNo=0&pageSize=24&query=${encodeURIComponent(username)}`;
    void requestWithCache(`portfolio:direct:${username}`, () => api.getRequest(url))
      .then((res) => {
        if (!active || openBusinessRef.current !== username) {
          return;
        }

        const target =
          res?.status && Array.isArray(res.data?.content)
            ? res.data.content.find((entry: Portfolio) => entry.userName === username)
            : null;

        if (target) {
          setSelectedPortfolio(target);
        } else {
          setBusinessOpenState(false);
          clearBusinessReturnSection();
        }
      })
      .catch(() => {
        if (active && openBusinessRef.current === username) {
          setBusinessOpenState(false);
          clearBusinessReturnSection();
        }
      });

    return () => {
      active = false;
    };
  }, [
    selectedTab,
    selectlookbook,
    openBusinessUsername,
    selectedPortfolio?.userName,
    setBusinessOpenState,
    clearBusinessReturnSection,
  ]);

  const warmBusinessProfile = useCallback((username: string) => {
    if (!username) {
      return;
    }

    const url = `portfolio/fetch-by-username?username=${encodeURIComponent(username)}`;

    void requestWithCache(`portfolio:profile:${username}`, () => api.getRequest(url), {
      ttlMs: FIZA_CACHE_TTL.businessProfile,
    }).catch(() => {
      // Intent prefetch is opportunistic; opening the profile will retry normally.
    });
  }, []);

  const handleLoadMorePortfolios = () => {
    if (
      loadingPortfolios ||
      loadingPortfoliosMore ||
      portfoliosLastPage ||
      searchDebounceRef.current
    ) {
      return;
    }

    const nextPage = portfoliosPage + 1;
    // guard: don't request beyond totalPages (if known)

    if (portfoliosTotalPages && nextPage >= portfoliosTotalPages) {
      return;
    }

    fetchPortfolios(nextPage, true, searchhTerm);
  };

  const handleVersionSelect = async (
    entry: VersionData,
    focus?: { viewKey: string; imageId: string }
  ) => {
    setHistoryViewFocus(focus || null);
    try {
      const linked = parseBusinessStudioCreation({
        data: entry.data,
        images: [entry.imageUrl],
      });

      if (linked) {
        // A business-created version must reopen the original merchant's
        // public service, not the legacy Create Freely result editor.
        setCurrentVersionEntry(entry);
        setShowMobilePreview(false);
        setShowStudio(false);
        setStudioMode('business');
        setFreeHistoryOpen(false);
        setBusinessCreationIntent('shop');
        setFreeDesignToFindBusiness(null);
        setBusinessCreationToOpen({
          ...linked,
          ownerVersionId: entry.id,
          ownerCollective: Boolean(entry.collective),
          // Private to authenticated Version History; do not put this raw
          // generation record in a public Collective recipe or share payload.
          ownerOriginalImageData: entry.data,
        });
        setSelectedTab('studio');
        localStorage.setItem('selected_tab', 'studio');

        return;
      }
      // A free history selection may be opened while Business Studio is active.
      // Always switch modes BEFORE showing the free result pane.
      setStudioMode('free');
      setFreeHistoryOpen(true);
      setBusinessCreationToOpen(null);
      setFreeDesignToFindBusiness(null);
      setSelectedTab('studio');
      localStorage.setItem('selected_tab', 'studio');
      setShowStudio(false);

      if (window.innerWidth < 768) {
        setShowMobilePreview(true);
      }

      let parsedData: any = {};
      try {
        parsedData =
          typeof entry.data === 'string' ? JSON.parse(entry.data || '{}') : entry.data || {};
      } catch {
        // A historical image without valid form JSON must still be viewable.
        parsedData = {};
      }
      setCurrentVersionEntry(entry);
      setFreeExtraViews(readStudioExtraViews(entry.parentId || entry.id));
      setFreeViewHistoryRevision((value) => value + 1);
      void syncStudioViewsFromBackend(entry.parentId || entry.id)
        .then(() => {
          setFreeExtraViews(readStudioExtraViews(entry.parentId || entry.id));
          setFreeViewHistoryRevision((value) => value + 1);
        })
        .catch(() => {
          /* Existing saved image remains viewable offline. */
        });
      setFreeViewError('');
      // eslint-disable-next-line no-console
      //console.log(parsedData);

      // Update formDataSection234 with the selected version data
      // Older Create Freely versions can omit fields that today's Step 4
      // accesses unconditionally. Merge instead of replacing the form with
      // potentially incomplete history JSON.
      setFormDataSection234((previous) => ({
        ...previous,
        ...parsedData,
        aboutYou: parsedData.aboutYou || previous.aboutYou || formDataSection1,
        selectedOutfit:
          typeof parsedData.selectedOutfit === 'string' ? parsedData.selectedOutfit : null,
        colorFabricInstructions: String(parsedData.colorFabricInstructions || ''),
        specialInstructions: String(parsedData.specialInstructions || ''),
        stitchOptions:
          parsedData.stitchOptions &&
          typeof parsedData.stitchOptions === 'object' &&
          !Array.isArray(parsedData.stitchOptions)
            ? parsedData.stitchOptions
            : {},
      }));

      // Keep the result frame stable while the selected version is prepared.
      setLoadingImageVersion(true);
      setAnimationStep('loading');
      setIsImageLoaded(false);
      setGeneratedImageUrl(null);

      // Display the saved result immediately. A slow or invalid image must
      // never leave History navigation looking as if the click did nothing.
      setGeneratedImageUrl(entry.imageUrl);
      setIsImageLoaded(true);
      setLoadingImageVersion(false);
      void prepareImageForReveal(entry.imageUrl).catch(() => {
        // Browser image element shows its normal fallback on failure.
      });

      // Update formDataSection1 with aboutYou data from the version
      if (parsedData.aboutYou) {
        setFormDataSection1(parsedData.aboutYou);
      }

      // Find the outfit index based on selected outfit
      if (parsedData.selectedOutfit) {
        const selectedOutfit = outfitOptions.find(
          (outfit) => outfit.outfit_name === parsedData.selectedOutfit
        );

        if (selectedOutfit) {
          setoutfit_index(selectedOutfit.outfit_index);

          // Fetch stitch options for the selected outfit and then set the values
          const fetchStitchOptionsAndSetValues = async () => {
            try {
              setLoadingStitchOptions(true);
              const response = await requestWithCache(
                `master:stitch-options:${selectedOutfit.outfit_index}`,
                () => api.getRequest(`fiza/outfit/${selectedOutfit.outfit_index}/stitch_options`),
                { ttlMs: FIZA_CACHE_TTL.masterData }
              );

              if (response.status && response.data) {
                setStitchOptionGroups(response.data);

                // After setting stitch option groups, set the values from parsed data
                if (parsedData.stitchOptions) {
                  setFormDataSection234((prev) => ({
                    ...prev,
                    stitchOptions: parsedData.stitchOptions,
                  }));
                }
              }
            } catch (error) {
              // eslint-disable-next-line no-console
              console.error('Error fetching stitch options:', error);
            } finally {
              setLoadingStitchOptions(false);
            }
          };

          fetchStitchOptionsAndSetValues();
        } else {
          setoutfit_index(undefined);
          setStitchOptionGroups([]);
        }
      }

      // Set the current step to 4 (stitch options) to show the complete form
      setCurrentStep(4);
      setAnimationStep('complete');

      // You can now access additional properties from the entry object:
      // entry.id - the version ID
      // entry.version - the version number
      // entry.parentId - parent version ID if applicable
      // entry.createdAt - creation timestamp
      // entry.userId - user who created this version
    } catch (error) {
      setLoadingImageVersion(false);
      setAnimationStep('idle');
      // eslint-disable-next-line no-console
      console.error('Error parsing version data:', error);
    }
  };

  const handleCollectiveToggle = async () => {
    if (!currentVersionEntry) {
      return;
    }

    setCollectiveLoading(true);

    try {
      const imageVersionId = currentVersionEntry.parentId || currentVersionEntry.id;
      const addToCollective = !currentVersionEntry.collective;

      if (addToCollective) {
        await saveStudioPublicGallery(imageVersionId);
      }

      const apiUrl = addToCollective
        ? `fiza/collective/mark_as_collective?imageVersionId=${imageVersionId}`
        : `fiza/collective/remove_from_collective?imageVersionId=${imageVersionId}`;

      // ❗Minimal change: removed token + firebase user
      const response = await api.putRequest(
        apiUrl,
        {},
        false,
        { Accept: '*/*' } // apiRequest adds Bearer + boutique automatically
      );

      if (response.status) {
        setCurrentVersionEntry({
          ...currentVersionEntry,
          collective: addToCollective,
        });
        setItems((previous) =>
          previous.map((item) =>
            item.id === imageVersionId ? { ...item, collective: addToCollective } : item
          )
        );

        toast.success(
          addToCollective
            ? 'Shared. Public feed visibility not yet verified.'
            : 'Removed from Collective'
        );
        void fetchCollective(0, false);
      } else {
        throw new Error('API error');
      }
    } catch (error: any) {
      toast.error(error?.message || 'Unable to update Collective.');
    } finally {
      setCollectiveLoading(false);
    }
  };

  /** STUDIO_FINALIZED_PUBLIC_GALLERY_QA.md — explicit published-view refresh. */
  const refreshFreePublicGallery = async () => {
    if (!currentVersionEntry) {
      return;
    }
    try {
      await saveStudioPublicGallery(currentVersionEntry.parentId || currentVersionEntry.id);
      toast.success('Finalized public gallery updated.');
      void fetchCollective(0, false);
    } catch (error: any) {
      toast.error(error?.message || 'Unable to update the public gallery.');
    }
  };

  // Explore portfolio loading lives near the render boundary below. Discovery
  // intentionally does not send IP coordinates until Nearby has a defined backend contract.

  // Update form data for section 1
  const updateFormDataSection1 = (field: keyof FormDataSection1, value: any) => {
    setFormDataSection1((prev) => ({ ...prev, [field]: value }));
  };

  // Update form data for sections 2, 3, and 4
  const updateFormDataSection234 = (
    field: keyof FormDataSection234,
    value: string | number | null | Record<string, string | number | null> | any
  ) => {
    setFormDataSection234((prev) => ({ ...prev, [field]: value }));
  };

  // Update stitch option value using label as key
  const updateStitchOption = (label: string, value: string | number | null) => {
    setFormDataSection234((prev) => ({
      ...prev,
      stitchOptions: {
        ...prev.stitchOptions,
        [label]: value,
      },
    }));
  };

  // Handle next button click
  const handleNext = () => {
    setCurrentStep((prev) => prev + 1);
  };

  // Keep the legacy selectedOutfit field because the current generation API
  // already understands it. Generic item metadata is additive and can be used
  // by the future category-neutral backend contract.
  const handleStudioItemSelect = (selection: StudioItemSelection) => {
    setFormDataSection234((prev) => ({
      ...prev,
      selectedOutfit: selection.label,
      creationCategory: selection.category,
      creationItemType: selection.displayLabel,
      creationMode: selection.source,
      stitchOptions: selection.source === 'backend-outfit' ? prev.stitchOptions : {},
    }));

    if (selection.source === 'backend-outfit' && selection.backendIndex !== undefined) {
      setoutfit_index(selection.backendIndex);
    } else {
      setoutfit_index(undefined);
      setStitchOptionGroups([]);
      setLoadingStitchOptions(false);
      setError(null);
    }

    // Keep a brief selected state before advancing, consistent with the existing UX.
    window.setTimeout(() => setCurrentStep(3), 220);
  };

  // Increment counter for stitch option
  const incrementCounter = (label: string, maxValue: string) => {
    const currentValue = (formDataSection234.stitchOptions[label] as number) || 0;
    const max = parseInt(maxValue);

    if (currentValue < max) {
      updateStitchOption(label, currentValue + 1);
    }
  };

  // Decrement counter for stitch option
  const decrementCounter = (label: string, minValue: string) => {
    const currentValue = (formDataSection234.stitchOptions[label] as number) || 0;
    const min = parseInt(minValue);

    if (currentValue > min) {
      updateStitchOption(label, currentValue - 1);
    }
  };
  // Clear all stitch options
  const handleClearAll = () => {
    const clearedOptions: Record<string, null> = {};
    stitchOptionGroups.forEach((group) => {
      group.stitch_options.forEach((option) => {
        clearedOptions[option.label] = null;
      });
    });

    setFormDataSection234((prev) => ({
      ...prev,
      stitchOptions: clearedOptions,
    }));
  };

  const prepareImageForReveal = async (url: string) => {
    await new Promise<void>((resolve, reject) => {
      const image = new Image();
      image.decoding = 'async';

      image.onload = async () => {
        try {
          if (typeof image.decode === 'function') {
            await image.decode();
          }
        } catch {
          // Some browsers reject decode() even after onload; onload still means
          // the image is available in the browser cache, so reveal it safely.
        }

        resolve();
      };

      image.onerror = () => reject(new Error('Generated image could not be loaded'));
      image.src = url;
    });
  };

  // Update the handleGeneratePreview function
  const handleGeneratePreview = async (entry?: VersionData) => {
    try {
      // Check if user has 0 tokens
      if (coinBalance === 0) {
        setShowPopup(true);

        return;
      }

      if (window.innerWidth < 768) {
        setShowMobilePreview(true);
      }

      setAnimationStep('ticking');
      setTickedOptions(new Set());
      setIsImageLoaded(false);
      setGeneratedImageUrl(null);

      // Get all selected options
      const selectedOptions: string[] = [];
      stitchOptionGroups.forEach((group) => {
        group.stitch_options.forEach((option) => {
          if (formDataSection234.stitchOptions[option.label] !== null) {
            selectedOptions.push(option.label);
          }
        });
      });

      // Add color options to the list
      if (formDataSection234.topColor) {
        selectedOptions.push('topColor');
      }

      if (formDataSection234.bottomColor) {
        selectedOptions.push('bottomColor');
      }

      // Explicit provenance: this path is only used by Create Freely.
      // Backend gives businessStudio precedence if such metadata exists,
      // so a merchant design can never become a free multi-merchant request.
      const visual = studioVisualContext({
        title: String(
          formDataSection234.creationItemType || formDataSection234.selectedOutfit || ''
        ),
        category: String(formDataSection234.creationCategory || ''),
        mode: freeVisualMode,
        profile: formDataSection1,
      });
      const dimensionText = applyFreeDimensions
        ? safeVisualDimensions(
            studioDimensionPresets(
              formDataSection234.creationCategory,
              formDataSection234.creationItemType || formDataSection234.selectedOutfit
            ).map((label) => ({
              label,
              value: freeDimensionValues[label] || '',
              unit: 'cm',
            }))
          )
        : '';
      const freeCreationData = {
        ...formDataSection234,
        fizaCreationSource: 'FREE' as const,
        aboutYou: visual.aboutYou,
        specialInstructions: [
          formDataSection234.specialInstructions,
          visual.prompt,
          dimensionText
            ? `Visual proportions only: ${dimensionText}. Do not add rulers, numeric labels or arrows.`
            : '',
        ]
          .filter(Boolean)
          .join('\n'),
      };
      const requestBody = {
        data: JSON.stringify(freeCreationData),
        topFebric: topFabric,
        bottomFebric: bottomFabric,
      };

      // Start API call immediately but don't await it yet
      const apiCallPromise =
        entry && entry.id !== null
          ? api.postRequest(`fiza/image/edit?id=${entry.id}`, requestBody, false, {
              'Content-Type': 'application/json',
            })
          : api.postRequest('fiza/image/generate', requestBody, false, {
              'Content-Type': 'application/json',
            });

      // Show ticking animation first
      for (let i = 0; i < selectedOptions.length; i++) {
        await new Promise((resolve) => setTimeout(resolve, 800));
        setTickedOptions((prev) => {
          const newSet = new Set(prev);
          newSet.add(selectedOptions[i]);

          return newSet;
        });
      }

      // Wait a bit after all ticks are shown
      await new Promise((resolve) => setTimeout(resolve, 300));

      // Show loading state and wait for API response
      setAnimationStep('loading');
      setIsGeneratingImage(true);
      const response = await apiCallPromise;

      // Handle the response
      if (response.status && response.data) {
        if (response.data.img) {
          // The API can finish before the browser has downloaded/decoded the image.
          // Keep the glass loader visible until the asset is actually ready, then
          // reveal the complete result in one frame instead of progressive painting.
          await prepareImageForReveal(response.data.img);
          setGeneratedImageUrl(response.data.img);
          setIsImageLoaded(true);

          // Editing an existing child can change its image without changing the
          // parent's child count. Invalidate only that parent's cached children.
          if (response.data.parentId && response.data.userId) {
            invalidateRequestCache(
              `user:version-children:${response.data.userId}:${response.data.parentId}:`
            );
          }

          setStudioDataRevision((current) => current + 1);
          setAnimationStep('complete');

          // Update currentVersionEntry with the new response data
          if (response.data.id) {
            setFreeExtraViews(readStudioExtraViews(Number(response.data.id)));
            setCurrentVersionEntry({
              id: response.data.id,
              data: JSON.stringify(freeCreationData),
              version: response.data.version,
              parentId: response.data.parentId || null,
              createdAt: response.data.createdAt || new Date().toISOString(),
              imageUrl: response.data.img,
              userId: response.data.userId,
              children: response.data.children || null,
              collective: response.data.collective || false,
              likeCount: response.data.likeCount || null,
              likedByCurrentUser: response.data.likedByCurrentUser || null,
              prof_pic: response.data.prof_pic || null,
            });
          }
        } else {
          alert('No image URL received in the response');
          setAnimationStep('idle');
        }
      } else {
        setGeneratedImageUrl(null);
        setAnimationStep('idle');
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error generating preview:', error);
      setGeneratedImageUrl(null);
      setAnimationStep('idle');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  /**
   * Frontend-only Business Studio bridge to the EXISTING Fiza image generator.
   * The commerce item ID, business, options, and selected material products
   * remain structured in the Studio UI and canonical Darzee commerce flow.
   * Existing image API accepts a Studio form payload; arbitrary services may
   * still be rejected and the user sees that error rather than a fake preview.
   */
  /**
   * Additional views use the SAME existing paid Fiza image-edit API.
   * No local balance decrement and no new payment contract.
   */
  const generatePaidView = async (
    parentId: number,
    rawData: unknown,
    mainImageUrl: string,
    request: ViewRequest
  ): Promise<DesignView> => {
    if (!Number.isSafeInteger(parentId) || parentId <= 0) {
      throw new Error('Save the main design before generating another view.');
    }

    if (Number(coinBalance) < STUDIO_COIN_COST_PER_VERSION) {
      setShowPopup(true);
      throw new Error('Not enough Fiza Coins to generate this view.');
    }
    const requestBody = createViewEditBody(rawData, mainImageUrl, request);
    const response = await api.postRequest(`fiza/image/edit?id=${parentId}`, requestBody, false, {
      'Content-Type': 'application/json',
    });

    if (!response?.status || !/^https:\/\//i.test(response.data?.img || '')) {
      throw new Error(response?.message || 'Fiza did not generate this view.');
    }
    const savedId = Number(response.data?.id);

    if (!Number.isSafeInteger(savedId) || savedId <= 0) {
      throw new Error(
        'Fiza returned an image without a saved version ID; history cannot be linked.'
      );
    }
    const view: DesignView = {
      id: String(savedId),
      viewKey: request.key,
      label: request.label,
      imageUrl: String(response.data.img),
      backendVersion: Number(response.data?.version) || undefined,
    };
    // Child versions already exist in Fiza history; session index groups
    // images by their original parent, not as independent new designs.
    saveStudioExtraView(parentId, view);
    invalidateRequestCache('user:versions:parents:');

    if (response.data?.parentId && response.data?.userId) {
      invalidateRequestCache(
        `user:version-children:${response.data.userId}:${response.data.parentId}:`
      );
    }
    setStudioDataRevision((value) => value + 1);
    await Promise.resolve(refreshCoinBalance());

    return view;
  };

  /** STUDIO_RESULT_MULTIVIEW_QA.md — one API edit per requested image. */
  const generateFreeViews = async (request: ViewRequest, count: number): Promise<boolean> => {
    const current = currentVersionEntry;

    if (
      !current ||
      !generatedImageUrl ||
      freeViewBusy ||
      count < 1 ||
      count > 4 ||
      Number(coinBalance) < count * STUDIO_COIN_COST_PER_VERSION
    ) {
      return false;
    }
    setFreeViewError('');
    setFreeViewBusy(true);
    setFreeViewProgress({ key: request.key, label: request.label, completed: 0, total: count });
    const parentId = current.parentId || current.id;
    let completed = 0;
    try {
      for (let index = 0; index < count; index++) {
        try {
          await generatePaidView(parentId, current.data, current.imageUrl, request);
          completed++;
          setFreeViewProgress({ key: request.key, label: request.label, completed, total: count });
          setFreeExtraViews(readStudioExtraViews(parentId));
          setFreeViewHistoryRevision((value) => value + 1);
        } catch (reason: any) {
          setFreeViewError(
            `Saved ${completed} of ${count} views. ${
              reason?.message || 'Generation failed.'
            } Check your Fiza Coin balance before trying again.`
          );

          return false;
        }
      }
      toast.success(`${completed} ${request.label} views generated`);

      return true;
    } finally {
      setFreeViewBusy(false);
      setFreeViewProgress(null);
    }
  };

  const handleBusinessGenerate = async (
    design: BusinessDesign
  ): Promise<{
    imageUrl: string;
    versionId?: number;
  }> => {
    const token = getValueFromLocalStorage('userToken') || getValueFromLocalStorage('token');

    if (!token) {
      setpopup(true);
      throw new Error('Sign in to Fiza with OTP before generating your design.');
    }

    if (Number(coinBalance) < STUDIO_COIN_COST_PER_VERSION) {
      setShowPopup(true);
      throw new Error('You need Fiza Coins to generate this design.');
    }

    const requestBody = buildBusinessStudioImageRequest(
      design,
      formDataSection234.aboutYou || formDataSection1
    );
    const response = await api.postRequest('fiza/image/generate', requestBody, false, {
      'Content-Type': 'application/json',
    });
    const output = response?.data?.img;

    if (response?.status === false || !output || typeof output !== 'string') {
      throw new Error(
        response?.message ||
          'The current Fiza image generator could not visualize this business service. Try different options or Create Freely.'
      );
    }
    invalidateRequestCache('user:versions:parents:');
    setStudioDataRevision((current) => current + 1);
    void refreshCoinBalance();
    const versionId = Number(response?.data?.id);

    return {
      imageUrl: output,
      versionId: Number.isSafeInteger(versionId) && versionId > 0 ? versionId : undefined,
    };
  };

  // eslint-disable-next-line no-console
  // console.log(generatedImageUrl);

  // Find selected outfit details
  const selectedOutfitDetails = outfitOptions.find(
    (outfit) => outfit.outfit_name === formDataSection234.selectedOutfit
  );
  const selectedStudioCategory: StudioCategoryId =
    formDataSection234.creationCategory || (selectedOutfitDetails ? 'fashion' : 'custom');
  const appearanceStepLabel = getStudioAppearanceLabel(selectedStudioCategory);

  // Add this function before the return statement
  const handleRegisterUser = async () => {
    try {
      // Check if we have a mobile number
      const verifiedPhone = getVerifiedFizaPhone() || userMobileNumber;

      if (!verifiedPhone) {
        alert('Please verify your phone number again before saving the profile.');

        return;
      }

      // Prepare the request body using form data
      const requestBody = {
        mobileNumber: verifiedPhone,
        userPreference: {
          gender: formDataSection1.gender,
          height: Number(formDataSection1.height) || 0,
          heightUnit: formDataSection1.heightUnit,
          weight: Number(formDataSection1.weight) || 0,
          weightUnit: formDataSection1.weightUnit,
          bodyType: formDataSection1.bodyType,
          colorCode: formDataSection1.skinColor,
          age: formDataSection1.age,
          profilePicture: formDataSection1.profilePicture?.[0]?.short_lived_url || '',
        },
        first_name: formDataSection1.first_name,
        last_name: formDataSection1.last_name,
      };

      // Make the API call using the api utility
      const response = await api.postRequest('auth/user/register', requestBody);

      // Handle the response
      if (response.status && response.data) {
        // Store user data in localStorage
        const userData = {
          user: {
            first_name: formDataSection1.first_name,
            last_name: formDataSection1.last_name,
            phoneNumber: verifiedPhone,
            userPreference: {
              gender: formDataSection1.gender,
              age: formDataSection1.age,
              weight: parseFloat(formDataSection1.weight),
              height: parseFloat(formDataSection1.height),
              bodyType: formDataSection1.bodyType,
              colorCode: formDataSection1.skinColor,
              weightUnit: formDataSection1.weightUnit,
              heightUnit: formDataSection1.heightUnit,
              profilePicture: formDataSection1.profilePicture?.[0]?.short_lived_url || '',
            },
          },
        };
        localStorage.setItem('fizaaiuser', JSON.stringify(userData));

        // If registration is successful, proceed to the next step
        setShowStudio(false);
        handleNext();
      } else {
        // If there's an error, show an alert or handle it appropriately
        alert('Registration failed. Please try again.');
      }
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error registering user:', error);
      alert('An error occurred during registration. Please try again.');
    }
  };

  // Add this function before the return statement
  // docs/fiza-profile-onboarding-impact.md: only first name is mandatory.
  const isAboutYouSectionValid = () => formDataSection1.first_name.trim().length > 0;

  // // eslint-disable-next-line no-console
  // console.log(generatedImageUrl);

  // // eslint-disable-next-line no-console
  // console.log(formDataSection234);

  const handleNewOutfit = () => {
    setFreeHistoryOpen(false);
    setFreeVisualMode('generic');
    setFreeDimensionValues({});
    setApplyFreeDimensions(false);
    // Check if user is already on a fresh/new outfit
    const isOnNewOutfit =
      currentStep === 1 ||
      (currentStep === 2 && !formDataSection234.selectedOutfit) ||
      (currentStep > 2 && !formDataSection234.selectedOutfit && !generatedImageUrl);

    // If already on new outfit, do nothing
    if (isOnNewOutfit) {
      setCurrentStep(2);

      return;
    }

    // Reset to create new outfit
    setCurrentStep(2); // Start from outfit selection
    setFormDataSection234({
      aboutYou: formDataSection1,
      selectedOutfit: null,
      creationCategory: null,
      creationItemType: null,
      creationMode: null,
      topColor: null,
      bottomColor: null,
      fabricImageTop: undefined,
      fabricImageBottom: undefined,
      colorFabricInstructions: '',
      specialInstructions: '',
      stitchOptions: {},
    });
    setGeneratedImageUrl(null);
    setCurrentVersionEntry(null);
    setAnimationStep('idle');
    setTickedOptions(new Set());
    setoutfit_index(undefined);
    setStitchOptionGroups([]);
    setShowMobilePreview(false);
  };

  const handleStartNewDesign = () => {
    // Reset the selected creation and merchant-specific intent, but leave saved
    // history untouched. Remounting Studio clears its internal draft.
    setBusinessCreationToOpen(null);
    setBusinessCreationIntent('shop');
    setFreeDesignToFindBusiness(null);
    setHistoryViewFocus(null);
    setBusinessResultVisible(false);
    setShowStudio(false);
    setStudioMode('business');
    setStudioSessionKey((current) => current + 1);
    navigateMobile('studio');
  };

  // Function to download the generated image
  const handleDownloadImage = async () => {
    if (!generatedImageUrl) {
      alert('No image available to download');

      return;
    }

    setIsDownloading(true);

    // setIsDownloading(true); // Show loader

    const version = currentVersionEntry?.version ?? 1;
    const outfitName = formDataSection234?.selectedOutfit || 'Outfit';
    const fileName = `${outfitName} Version ${version}.jpg`;
    const ap = process.env.REACT_APP_BASE_API_URL;

    // const ap1 = 'https://app.fizaai.com/';
    // eslint-disable-next-line no-console
    // console.log(ap);

    try {
      const apiUrl = `${ap}file/download-file?fileUrl=${encodeURIComponent(generatedImageUrl)}`;
      const response = await fetch(apiUrl, { mode: 'cors', credentials: 'omit' });

      if (!response.ok) {
        throw new Error('Network response was not OK');
      }

      const blob = await response.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
    } catch (error) {
      window.open(generatedImageUrl, '_blank');
      alert('Could not force download – image opened in a new tab instead.');
    } finally {
      // setIsDownloading(false); // Hide loader
      setIsDownloading(false);
    }
  };

  // Fetch portfolios with optional search query
  const fetchPortfolios = async (pageNo = 0, append = false, query = '', force = false) => {
    const requestSequence = append
      ? portfolioRequestSequenceRef.current
      : ++portfolioRequestSequenceRef.current;

    try {
      if (append) {
        setLoadingPortfoliosMore(true);
      } else {
        setLoadingPortfolios(true);
      }

      setError(null);

      // Keep discovery stable. We display the business location returned by the
      // portfolio API, but do not send IP coordinates until nearby sorting is defined.
      const url = exploreDirectoryUrl(pageNo, FIZA_PAGE_SIZE.businesses, query);

      // Collapse duplicate requests caused by fast tab/search transitions and
      // keep a very short public-list cache so one-page-ahead prefetch is useful.
      // Pull-to-refresh bypasses the resolved cache with force=true.
      const res = await requestWithCache(`portfolio:list:${url}`, () => api.getRequest(url), {
        ttlMs: FIZA_CACHE_TTL.businessLists,
        force,
      });

      if (requestSequence !== portfolioRequestSequenceRef.current) {
        return;
      }

      if (res?.status && Array.isArray(res.data?.content)) {
        const content = res.data.content;
        const lastPage = Boolean(res.data.lastPage);
        const currentPage =
          typeof res.data.currentPage === 'number' ? res.data.currentPage : pageNo;
        const totalPages = typeof res.data.totalPages === 'number' ? res.data.totalPages : 1;

        if (append) {
          setPortfolios((prev) => {
            const existing = new Set(prev.map((item) => item.userName));
            const additions = content.filter((item: Portfolio) => !existing.has(item.userName));

            return [...prev, ...additions];
          });
        } else {
          setPortfolios(content);
          setSelectedPortfolio((previous) => {
            if (openBusinessRef.current) {
              return previous;
            }

            if (!previous) {
              return content.length > 0 ? content[0] : null;
            }

            return (
              content.find((item: Portfolio) => item.userName === previous.userName) ||
              (content.length > 0 ? content[0] : null)
            );
          });
        }
        setPortfoliosPage(currentPage);
        setPortfoliosTotalPages(totalPages);
        setPortfoliosLastPage(lastPage);

        // docs/fiza-explore-shop-pagination-v1.md: no eager next-page fetch.
        // The Explore sentinel loads one page only after meaningful user scroll.
      } else if (!append && !openBusinessRef.current) {
        setPortfolios([]);
        setSelectedPortfolio(null);
      }
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Failed to fetch portfolios:', err);

      if (
        requestSequence === portfolioRequestSequenceRef.current &&
        !append &&
        portfolios.length === 0 &&
        !openBusinessRef.current
      ) {
        setPortfolios([]);
        setSelectedPortfolio(null);
      }
    } finally {
      if (append) {
        setLoadingPortfoliosMore(false);
      } else if (requestSequence === portfolioRequestSequenceRef.current) {
        setLoadingPortfolios(false);
      }
    }
  };

  const openBusinessFromSection = async (
    username: string,
    returnSection: 'Favorites' | 'Collective',
    knownPortfolio?: Portfolio
  ) => {
    if (!username) {
      return;
    }

    let target =
      knownPortfolio || portfolios.find((portfolio) => portfolio.userName === username) || null;

    if (!target) {
      try {
        const directUrl = `portfolio/fetch-all?pageNo=0&pageSize=24&query=${encodeURIComponent(
          username
        )}`;
        const res = await requestWithCache(`portfolio:direct:${username}`, () =>
          api.getRequest(directUrl)
        );

        if (res?.status && Array.isArray(res.data?.content) && res.data.content.length > 0) {
          target = res.data.content.find((entry: Portfolio) => entry.userName === username) || null;
        }
      } catch {
        target = null;
      }
    }

    if (!target) {
      return;
    }

    setBusinessReturnRoute(returnSection);
    setBusinessOpenState(true, username);
    setSelectedPortfolio(target);
    setSelectlookbook('Explore Designers');
    localStorage.setItem('selectlookbook', 'Explore Designers');
    setMobileNavVisible(true);

    if (portfolios.length === 0) {
      // Fill the swipe rail in the background without replacing the selected business.
      void fetchPortfolios(0, false, searchhTerm);
    }
  };

  const businessDetailOpen =
    selectedTab === 'lookbook' &&
    selectlookbook === 'Explore Designers' &&
    Boolean(openBusinessUsername);

  /**
   * docs/fiza-studio-cart-mobile-qa-v1.md: detect mobile clipping after Studio
   * navigation. Log geometry only, never cart contents or customer identifiers.
   */
  useEffect(() => {
    if (!authHydrated || selectedTab !== 'studio' || typeof window === 'undefined') {
      return;
    }

    const inspectCart = () => {
      if (window.innerWidth >= 768) {
        return;
      }

      const button = document.querySelector<HTMLButtonElement>('[data-fiza-header-cart="mobile"]');

      if (!button) {
        console.warn('FIZA_STUDIO_CART_BUTTON_MISSING');

        return;
      }

      const bounds = button.getBoundingClientRect();

      if (bounds.width < 30 || bounds.left < 0 || bounds.right > window.innerWidth + 1) {
        console.warn('FIZA_STUDIO_CART_BUTTON_CLIPPED', {
          viewport: window.innerWidth,
          left: Math.round(bounds.left),
          right: Math.round(bounds.right),
        });
      }
    };

    const frame = window.requestAnimationFrame(inspectCart);
    window.addEventListener('resize', inspectCart);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', inspectCart);
    };
  }, [authHydrated, selectedTab]);

  if (!authHydrated) {
    return (
      <div className="grid min-h-[100dvh] w-full place-items-center bg-[#F8F9FB]">
        <div className="flex flex-col items-center text-center">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-xl text-[#5F3055] shadow-[0_8px_26px_rgba(68,45,62,0.10)] animate-pulse">
            ✦
          </div>
          <p className="mt-3 text-sm font-extrabold text-[#3A303C]">Fiza AI</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex w-full min-h-screen relative bg-[#F8F9FB] text-[#25223A] ${
        selectedTab === 'lookbook' ? 'overflow-x-hidden overflow-y-auto' : 'overflow-hidden'
      }`}
    >
      {/* docs/fiza-qa-notification-test-popup-cleanup-v1.md:
          keep the subscribed FCM listener mounted even while the bell is closed. */}
      <FizaWebPushOptIn signedIn={isLoggedIn} headless />
      {/* Sidebar */}
      {(showStudio || sidebarAnimating) && (
        <>
          <button
            type="button"
            aria-label="Close version history"
            onClick={() => setShowStudio(false)}
            className={`fixed inset-0 z-[90] bg-black/25 backdrop-blur-[1px] transition-opacity duration-200 ${
              showStudio ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          />
          <div
            className={`md:w-[320px] w-[90vw] max-w-[360px] md:max-w-none md:fixed md:left-0 md:top-0 fixed left-0 top-0 md:min-w-[280px] h-[100dvh] bg-white border-r border-[#ECE9F8] shadow-[0_18px_60px_rgba(31,24,61,0.12)] z-[100] transform transition-[transform,opacity] duration-200 ease-out ${
              showStudio
                ? 'md:translate-x-0 translate-x-0 opacity-100'
                : 'md:-translate-x-full -translate-x-full opacity-0'
            }`}
            onTransitionEnd={() => {
              if (!showStudio) {
                setSidebarAnimating(false);
              }
            }}
          >
            <Suspense fallback={<DeferredSectionFallback label="Loading history…" />}>
              <StudioSidebar
                setShowStudio={(value) => {
                  if (!value) {
                    setShowStudio(false);
                  } else {
                    setShowStudio(true);
                  }
                }}
                generatedImageUrl={generatedImageUrl}
                onVersionSelect={handleVersionSelect}
                items={items}
                onNewOutfit={handleStartNewDesign}
                // This is the global *version history* drawer even when the
                // current page is Explore/Collective/Favorites.
                selectedTab="studio"
                selectlookbook={selectlookbook}
                setSelectlookbook={setSelectlookbook}
                // This now expects the entire entry object
                loadingVersions={loadingVersions}
                hasOlderVersions={!historyLastPage}
                loadingOlderVersions={historyLoadingMore}
                onLoadOlderVersions={() => void loadOlderHistoryVersions()}
              />
            </Suspense>
          </div>
        </>
      )}

      {/* Main Content Area */}
      <div
        onClick={() => {
          // Only close studio on mobile screens
          if (window.innerWidth < 768) {
            setShowStudio(false);
          }
        }}
        className={`w-full flex flex-col items-center justify-between flex-1 min-h-screen bg-[#F8F9FB] md:transition-all md:duration-200 md:ease-out ${'md:ml-0'}`}
      >
        {/* signup-popup */}
        {popup && (
          <div className="fixed inset-0 z-[900] flex items-center justify-center bg-[#756f6f98]">
            <div className="md:w-[450px] rounded-lg border bg-white shadow-sm mx-[.5rem]">
              <Suspense fallback={<DeferredSectionFallback label="Loading sign in…" />}>
                <SignupFlow
                  popup={popup}
                  setPopup={setpopup}
                  setCurrentStep1={setCurrentStep}
                  onMobileNumberVerified={(mobileNumber) => setUserMobileNumber(mobileNumber)}
                />
              </Suspense>
            </div>
          </div>
        )}

        {/* docs/fiza-qa-header-push-delivery-v2.md: one-row mobile header.
            It collapses when the independently-scrolling feed moves down. */}
        <header
          className={
            selectedTab === 'lookbook' && businessDetailOpen
              ? 'hidden md:block w-full border-b border-[#E6DEE9] bg-white px-3 py-2 relative z-20 md:px-6 md:py-3'
              : `relative z-50 w-full border-b border-[#E6DEE9] bg-white px-3 transition-[max-height,opacity,padding] duration-200 md:sticky md:top-0 md:max-h-none md:overflow-visible md:bg-white/95 md:px-6 md:py-3 md:opacity-100 md:backdrop-blur-xl ${
                  mobileHeaderHidden && selectedTab !== 'studio'
                    ? 'max-h-0 overflow-hidden border-b-0 py-0 opacity-0 pointer-events-none'
                    : 'max-h-[84px] py-2 opacity-100'
                }`
          }
        >
          <div className="flex min-h-[44px] w-full min-w-0 items-center gap-1.5 md:hidden">
            {selectedTab === 'studio' && (
              <button
                type="button"
                onClick={handleShowStudio}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-[#ECE9F8] bg-white"
                aria-label="Open version history"
              >
                <img src={sidebar} alt="" className="h-5 w-5 object-contain" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowProfile(false);
                setBusinessOpenState(false);
                clearBusinessReturnSection();
                handleTabChange('studio');
              }}
              className="min-w-0 flex-1 truncate text-left"
            >
              <span className="block truncate text-[clamp(12px,3.8vw,16px)] font-extrabold leading-5 text-[#18111C]">
                {selectedTab === 'studio'
                  ? 'Fiza AI'
                  : selectlookbook === 'Explore Designers'
                    ? 'Explore'
                    : selectlookbook === 'Favorites'
                      ? 'Saved'
                      : selectlookbook}
              </span>
            </button>
            <div
              className="ml-auto flex max-w-full shrink-0 items-center gap-1"
              data-fiza-mobile-header-actions
            >
              <FizaApprovalUpdates business={approvalBusiness} />
              {/* docs/fiza-studio-cart-mobile-qa-v1.md: never hide the bag in Studio. */}
              <FizaHeaderCartButton compact />
              <FizaCoinHeaderPromo
                minimal
                balance={coinBalance}
                coinImage={coins}
                opportunities={rewardOpportunities}
                onTopUp={() => setShowPopup(true)}
                onReviewOrder={openReviewOpportunity}
              />
            </div>
          </div>

          <div className="hidden md:flex w-full items-center justify-between gap-3">
            <DesktopNavigation
              activeKey={mobileNavKey}
              onNavigate={navigateMobile}
              onWarmNavigate={warmMobileDestination}
              onOpenHistory={handleShowStudio}
              onNewDesign={handleStartNewDesign}
            />
            <div className="flex h-12 shrink-0 self-center items-center justify-end gap-2">
              <FizaApprovalUpdates business={approvalBusiness} />
              <FizaHeaderCartButton />
              <FizaCoinHeaderPromo
                balance={coinBalance}
                coinImage={coins}
                opportunities={rewardOpportunities}
                onTopUp={() => setShowPopup(true)}
                onReviewOrder={openReviewOpportunity}
              />
            </div>
          </div>
        </header>

        {showPopup && (
          <Suspense fallback={null}>
            <TokenPopup
              onClose={() => setShowPopup(false)}
              onPurchaseComplete={refreshCoinBalance}
              balance={coinBalance}
              opportunities={rewardOpportunities}
              onReviewOrder={openReviewOpportunity}
            />
          </Suspense>
        )}

        {showProfile && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Fiza profile"
            className="fixed inset-x-0 top-0 bottom-[calc(70px+env(safe-area-inset-bottom))] z-[110] overflow-y-auto bg-white md:inset-0 md:flex md:items-start md:justify-center md:bg-black/40 md:px-5 md:pb-6 md:pt-12"
          >
            <div className="relative min-h-full bg-white md:min-h-0 md:max-h-[calc(100dvh-6rem)] md:w-full md:max-w-[620px] md:overflow-y-auto md:rounded-[26px] md:shadow-2xl">
              <Suspense fallback={<DeferredSectionFallback label="Loading profile…" />}>
                <UserProfile showProfile={showProfile} setShowProfile={setProfileVisibility} />
              </Suspense>
            </div>
          </div>
        )}

        {!(selectedTab === 'studio' && studioMode === 'business' && studioWorkspaceActive) && (
          <MobileBottomNav
            activeKey={mobileNavKey}
            onNavigate={navigateMobile}
            onWarmNavigate={warmMobileDestination}
          />
        )}
        {selectedTab === 'studio' && studioMode === 'free' && (
          <button
            type="button"
            onClick={() => setStudioMode('business')}
            className="mx-auto mt-3 rounded-full border border-[#E6DCE7] bg-white px-4 py-2 text-xs font-bold text-[#5F3055]"
          >
            ← Design with a business
          </button>
        )}

        {studioMode === 'business' && (
          <PersistentStudio key={studioSessionKey} active={selectedTab === 'studio'}>
            <Suspense fallback={<DeferredSectionFallback label="Preparing Business AI Studio…" />}>
              <BusinessAIStudio
                initialCreation={businessCreationToOpen}
                initialHistoryFocus={historyViewFocus}
                initialCreationIntent={businessCreationIntent}
                initialFreeReference={freeDesignToFindBusiness}
                visualProfile={formDataSection1}
                onResultVisibilityChange={setBusinessResultVisible}
                onWorkspaceChange={setStudioWorkspaceActive}
                onOpenVersionHistory={handleShowStudio}
                onApprovalBusinessChange={updateApprovalBusiness}
                onCollectiveUpdated={() => {
                  void fetchCollective(0, false);
                }}
                onCreationPublicationChanged={(id, collective) => {
                  setItems((previous) =>
                    previous.map((item) => (item.id === id ? { ...item, collective } : item))
                  );
                  setCurrentVersionEntry((previous) =>
                    previous?.id === id ? { ...previous, collective } : previous
                  );
                }}
                onCreateFreely={() => {
                  setBusinessCreationToOpen(null);
                  setFreeDesignToFindBusiness(null);
                  setStudioMode('free');

                  if (currentStep > 1) {
                    handleNewOutfit();
                  }
                }}
                onGenerate={handleBusinessGenerate}
                onGenerateView={generatePaidView}
                onShareCreation={openBusinessShareModal}
                generationCredits={coinBalance}
                generatingCost={STUDIO_COIN_COST_PER_VERSION}
              />
            </Suspense>
          </PersistentStudio>
        )}

        {currentStep === 1 && (selectedTab !== 'studio' || studioMode === 'free') && (
          <div
            style={{
              scrollbarWidth: 'none',
              msOverflowStyle: 'none',
            }}
            className="mx-auto mb-[3.5rem] flex w-full max-w-3xl flex-col gap-3 overflow-y-scroll px-4 pt-4 md:mb-8 md:gap-4 md:overflow-visible"
          >
            {/* FIZA_RESPONSIVE_UX_PASS2_QA.md — same profile contract, clearer desktop presentation. */}
            <div className="mb-2 rounded-2xl border border-[#E9DEEA] bg-white px-4 py-4 md:px-5">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#8F7191]">
                Your Fiza profile
              </p>
              <h2 className="mt-1 text-xl font-extrabold text-[#332338]">
                Set up your visual reference
              </h2>
              <p className="mt-1 text-sm leading-6 text-[#7A6D7D]">
                Add your profile details before creating. How they are used depends on the item you
                create. Use a suitable reference image if you want your appearance reflected in a
                design.
              </p>
            </div>
            {/* Profile Picture */}
            <div className="mb-4 relative">
              <label className="block mb-3 font-medium text-sm md:text-base">Profile Picture</label>
              {/* Profile Picture Preview */}

              <Suspense fallback={<div className="h-20 animate-pulse rounded-2xl bg-[#F2EDF3]" />}>
                <BulkImageUploadFieldp
                  label="Upload Profile Picture"
                  placeholder="Upload Profile Picture"
                  type="file"
                  required={false}
                  multiple={true}
                  maxUpload={1}
                  fileTypeRequired={false}
                  value={formDataSection1.profilePicture}
                  onChange={(value: any) => {
                    updateFormDataSection1('profilePicture', value);
                  }}
                />
              </Suspense>
            </div>
            {/* Gender Selection */}
            <div className="mb-4">
              <label className="block mb-3 font-medium text-sm md:text-base">Gender</label>
              <div className="flex gap-3 md:gap-4">
                <button
                  className={`flex-1 md:flex-none md:px-6 px-4 py-2.5 md:py-2 rounded-md text-sm md:text-base font-medium transition-colors ${
                    formDataSection1.gender === 'male'
                      ? 'bg-[#5F3055] text-white shadow-sm'
                      : 'bg-white border border-[#DDD9F3] text-[#5F3055] hover:bg-[#F8F7FC]'
                  }`}
                  onClick={() => updateFormDataSection1('gender', 'male')}
                >
                  Male
                </button>
                <button
                  className={`flex-1 md:flex-none md:px-6 px-4 py-2.5 md:py-2 rounded-md text-sm md:text-base font-medium transition-colors ${
                    formDataSection1.gender === 'female'
                      ? 'bg-[#5F3055] text-white shadow-sm'
                      : 'bg-white border border-[#DDD9F3] text-[#5F3055] hover:bg-[#F8F7FC]'
                  }`}
                  onClick={() => updateFormDataSection1('gender', 'female')}
                >
                  Female
                </button>
              </div>
            </div>

            {/* First Name and Last Name */}
            <div className="flex flex-col md:flex-row md:gap-6 gap-4">
              <div className="flex-1">
                <label className="block mb-2 font-medium text-sm md:text-base">First Name</label>
                <input
                  type="text"
                  className="w-full px-3 md:px-4 py-2.5 md:py-2 border border-[#79539F] rounded-md text-sm md:text-base focus:outline-none focus:ring-2 focus:ring-[#79539F] focus:border-transparent"
                  value={formDataSection1.first_name}
                  onChange={(e) => updateFormDataSection1('first_name', e.target.value)}
                  placeholder="Enter your first name"
                />
              </div>
              <div className="flex-1">
                <label className="block mb-2 font-medium text-sm md:text-base">Last Name</label>
                <input
                  type="text"
                  className="w-full px-3 md:px-4 py-2.5 md:py-2 border border-[#79539F] rounded-md text-sm md:text-base focus:outline-none focus:ring-2 focus:ring-[#79539F] focus:border-transparent"
                  value={formDataSection1.last_name}
                  onChange={(e) => updateFormDataSection1('last_name', e.target.value)}
                  placeholder="Enter your last name"
                />
              </div>
            </div>

            {/* Age and Weight */}
            <div className="flex flex-col md:flex-row md:gap-6 gap-4">
              <div className="flex-1">
                <label className="block mb-2 font-medium text-sm md:text-base">Age</label>
                <input
                  type="text"
                  className="w-full px-3 md:px-4 py-2.5 md:py-2 border border-[#79539F] rounded-md text-sm md:text-base focus:outline-none focus:ring-2 focus:ring-[#79539F] focus:border-transparent"
                  value={formDataSection1.age}
                  onChange={(e) => updateFormDataSection1('age', e.target.value)}
                  placeholder="Enter your age"
                />
              </div>
              <div className="flex-1">
                <label className="block mb-2 font-medium text-sm md:text-base">Weight</label>
                <div className="flex">
                  <input
                    type="text"
                    className="w-full px-3 md:px-4 py-2.5 md:py-2 border border-[#79539F] rounded-l-md text-sm md:text-base focus:outline-none focus:ring-2 focus:ring-[#79539F] focus:border-transparent"
                    value={formDataSection1.weight}
                    onChange={(e) => updateFormDataSection1('weight', e.target.value)}
                    placeholder="Enter your weight"
                  />
                  <div className="relative">
                    <button
                      type="button"
                      className="flex items-center px-2 md:px-3 py-2.5 md:py-2 border border-l-0 border-[#79539F] rounded-r-md bg-white hover:bg-gray-50 min-w-[80px] md:min-w-[100px] text-sm md:text-base"
                      onClick={() => setIsWeightUnitDropdownOpen(!isWeightUnitDropdownOpen)}
                      disabled={loadingWeightUnits}
                    >
                      <span className="mr-1 md:mr-2 truncate">
                        {loadingWeightUnits ? '...' : formDataSection1.weightUnit || 'Select'}
                      </span>
                      <FaChevronDown size={12} className="md:w-4 md:h-4 flex-shrink-0" />
                    </button>
                    {isWeightUnitDropdownOpen && !loadingWeightUnits && (
                      <div className="absolute top-full left-0 right-0 bg-white border border-gray-300 rounded-md shadow-lg z-20 max-h-40 overflow-y-auto">
                        {weightUnits.map((unit) => (
                          <button
                            key={unit.id}
                            type="button"
                            className="w-full px-3 py-2 text-left hover:bg-gray-50 first:rounded-t-md last:rounded-b-md text-sm md:text-base"
                            onClick={() => {
                              updateFormDataSection1('weightUnit', unit.weightUnit);
                              setIsWeightUnitDropdownOpen(false);
                            }}
                          >
                            {unit.weightUnit}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Height */}
            <div className="mb-4">
              <label className="block mb-2 font-medium text-sm md:text-base">Height</label>
              <div className="flex">
                <input
                  type="text"
                  className="w-full px-3 md:px-4 py-2.5 md:py-2 border border-[#79539F] rounded-l-md text-sm md:text-base focus:outline-none focus:ring-2 focus:ring-[#79539F] focus:border-transparent"
                  value={formDataSection1.height}
                  onChange={(e) => updateFormDataSection1('height', e.target.value)}
                  placeholder="Enter your height"
                />
                <div className="relative">
                  <button
                    type="button"
                    className="flex items-center px-2 md:px-3 py-2.5 md:py-2 border border-l-0 border-[#79539F] rounded-r-md bg-white hover:bg-gray-50 min-w-[80px] md:min-w-[100px] text-sm md:text-base"
                    onClick={() => setIsHeightUnitDropdownOpen(!isHeightUnitDropdownOpen)}
                    disabled={loadingHeightUnits}
                  >
                    <span className="mr-1 md:mr-2 truncate">
                      {loadingHeightUnits ? '...' : formDataSection1.heightUnit || 'Select'}
                    </span>
                    <FaChevronDown size={12} className="md:w-4 md:h-4 flex-shrink-0" />
                  </button>
                  {isHeightUnitDropdownOpen && !loadingHeightUnits && (
                    <div className="absolute top-full left-0 right-0 bg-white border border-gray-300 rounded-md shadow-lg z-20 max-h-40 overflow-y-auto">
                      {heightUnits.map((unit) => (
                        <button
                          key={unit.id}
                          type="button"
                          className="w-full px-3 py-2 text-left hover:bg-gray-50 first:rounded-t-md last:rounded-b-md text-sm md:text-base"
                          onClick={() => {
                            updateFormDataSection1('heightUnit', unit.heightUnit);
                            setIsHeightUnitDropdownOpen(false);
                          }}
                        >
                          {unit.heightUnit}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Body Type Selection */}
            <div className="mb-4">
              <label className="block mb-3 font-medium text-sm md:text-base">
                Select body type
              </label>
              {loadingBodyTypes ? (
                <div className="flex justify-center items-center h-16">
                  <div className="animate-spin rounded-full h-6 w-6 md:h-8 md:w-8 border-t-2 border-b-2 border-[#79539f]"></div>
                </div>
              ) : (
                <div
                  className="flex gap-3 md:gap-4 overflow-x-auto pb-2"
                  style={{
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                  }}
                >
                  {bodyTypes.map((bodyType) => (
                    <button
                      key={bodyType.id}
                      className={`px-6 py-2 rounded-md flex flex-col items-center justify-center text-[1rem] font-light relative ${
                        formDataSection1.bodyType === bodyType.bodyType
                          ? 'bg-[#79539f  border-2 border-[#79539F]  text-black shadow-md '
                          : 'bg-white border border-[#79539F] '
                      }`}
                      onClick={() => updateFormDataSection1('bodyType', bodyType.bodyType)}
                    >
                      {/* Checkmark for selected state */}
                      {formDataSection1.bodyType === bodyType.bodyType && (
                        <div className="absolute top-1 md:top-2 right-1 md:right-2 w-4 h-4 md:w-6 md:h-6 bg-white rounded-full flex items-center justify-center">
                          <FaCheckCircle className="text-[#79539f] text-xs md:text-sm" />
                        </div>
                      )}
                      <img
                        src={bodyType.imageUrl || ''}
                        alt={bodyType.bodyType}
                        className="h-16 w-12 md:min-h-[115px] md:min-w-[90px] object-contain mb-1 md:mb-2"
                      />
                      <span className="text-center leading-tight">{bodyType.bodyType}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Skin Color Selection */}
            <div className="md:mb-1 mb-[4rem]">
              <label className="block  font-medium text-sm md:text-base">Select skin color</label>
              {loadingSkinColors ? (
                <div className="flex justify-center items-center h-16">
                  <div className="animate-spin rounded-full h-6 w-6 md:h-8 md:w-8 border-t-2 border-b-2 border-[#79539f]"></div>
                </div>
              ) : (
                <div
                  className="flex gap-3 md:gap-4 overflow-x-auto h-fit py-8 px-2 "
                  style={{
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                  }}
                >
                  {skinColors.map((color) => (
                    <button
                      key={color.id}
                      className={`flex-shrink-0 w-10 h-10 md:w-10 md:h-10 rounded-full border-2 transition-all ${
                        formDataSection1.skinColor === color.colorCode
                          ? 'border-[#79539f] ring-1 ring-offset-1 ring-[#79539f] scale-110'
                          : 'border-gray-300 hover:border-[#79539f]'
                      }`}
                      style={{ backgroundColor: color.colorCode }}
                      onClick={() => updateFormDataSection1('skinColor', color.colorCode)}
                      title={`Skin tone ${color.id}`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Next Button */}
            <div className="fixed bottom-0 left-0 right-0 md:relative md:bottom-auto md:left-auto md:right-auto bg-white md:bg-transparent border-t md:border-t-0 border-gray-200 md:border-gray-0 p-4 md:p-0 z-30">
              <button
                onClick={currentStep === 1 ? handleRegisterUser : handleNext}
                disabled={currentStep === 1 && !isAboutYouSectionValid()}
                className={`flex items-center justify-center w-full md:max-w-xs md:mx-auto px-6 py-3 md:py-3 rounded-md text-sm md:text-base font-medium transition-colors ${
                  currentStep === 1 && !isAboutYouSectionValid()
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-[#4f2945] text-white hover:bg-[#3d1f35]'
                }`}
              >
                <span>Save</span>
                <FaArrowRight className="ml-2" size={16} />
              </button>
            </div>
          </div>
        )}

        {currentStep > 1 &&
          (selectedTab === 'studio' && studioMode === 'business' ? null : selectedTab ===
            'studio' ? (
            <div className="flex flex-1 w-full ">
              {/* Left side - Form (50%) */}
              <div
                className={`${
                  freeHistoryOpen
                    ? 'hidden'
                    : showMobilePreview
                      ? 'hidden md:block md:w-1/2'
                      : 'md:w-1/2 w-full'
                } overflow-auto max-h-[calc(100dvh-72px)] md:p-6 px-4 pt-4 pb-[calc(190px+env(safe-area-inset-bottom))] md:pb-28 custom-scrollbar bg-[#F8F9FB] `}
              >
                <div className="md:px-6 md:py-5 font-semibold md:mb-1 mb-[2rem] relative max-w-[760px] w-full mx-auto">
                  <div className="md:hidden mb-5">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#8B7F8E] mb-1">
                      AI Studio
                    </p>
                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <h2 className="text-[24px] leading-7 font-extrabold tracking-[-0.02em] text-[#18111C]">
                          Create your look
                        </h2>
                        <p className="text-xs text-[#7A707D] mt-1 font-medium">
                          Item → reference & color → options
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <span className="text-[11px] font-extrabold text-[#5F3055] bg-[#F5EEF6] px-3 py-2 rounded-full whitespace-nowrap">
                          Step {Math.max(1, currentStep - 1)} of 3
                        </span>
                        <span className="text-[10px] font-bold text-[#8A7D8C]">
                          {STUDIO_COIN_COST_PER_VERSION} coin / version
                        </span>
                      </div>
                    </div>
                  </div>
                  {/* Steps */}
                  <div className="flex w-full items-center justify-between md:mb-7 mb-5 md:px-4 px-2 rounded-2xl border border-[#E6DEE9] bg-white md:p-3 py-2.5 shadow-[0_8px_24px_rgba(41,20,35,0.04)] ">
                    <div
                      className="flex items-center md:ml-4 ml-1 cursor-pointer"
                      onClick={() => {
                        // Allow direct navigation to step 2
                        setCurrentStep(2);
                      }}
                    >
                      <div
                        className={`md:w-8 w-6 md:h-8 h-6 rounded-full ${
                          currentStep > 2
                            ? 'bg-[#5F3055]'
                            : currentStep === 2
                              ? 'bg-[#5F3055]'
                              : 'bg-[#ECEAF2]'
                        } ${
                          currentStep >= 2 ? 'text-white' : 'text-gray-500'
                        } flex items-center justify-center`}
                      >
                        {currentStep > 2 ? <FaCheckCircle size={16} /> : '1'}
                      </div>
                      <span
                        className={`ml-2 md:text-[1.15rem] text-[.8rem] ${
                          currentStep > 2
                            ? 'text-[#5F3055]'
                            : currentStep === 2
                              ? 'font-semibold'
                              : 'text-gray-500'
                        }`}
                      >
                        Item
                      </span>
                    </div>
                    <div
                      className="flex items-center md:ml-4 ml-1 cursor-pointer"
                      onClick={() => {
                        // Allow direct navigation to step 3
                        setCurrentStep(3);
                      }}
                    >
                      <div
                        className={`md:w-8 w-6 md:h-8 h-6 rounded-full ${
                          currentStep > 3
                            ? 'bg-[#5F3055]'
                            : currentStep === 3
                              ? 'bg-[#5F3055]'
                              : 'bg-[#ECEAF2]'
                        } ${
                          currentStep >= 3 ? 'text-white' : 'text-gray-500'
                        } flex items-center justify-center`}
                      >
                        {currentStep > 3 ? <FaCheckCircle size={16} /> : '2'}
                      </div>
                      <span
                        className={`ml-2 md:text-[1.15rem] text-[.8rem] ${
                          currentStep > 3
                            ? 'text-[#5F3055]'
                            : currentStep === 3
                              ? 'font-medium'
                              : 'text-gray-500'
                        }`}
                      >
                        {appearanceStepLabel}
                      </span>
                    </div>
                    <div
                      className={`flex items-center md:ml-4 ml-1 cursor-pointer rounded-xl transition-all duration-200 ${
                        currentStep === 3 && nudgeOptions
                          ? 'bg-[#F5EEF6] px-2 py-1 ring-2 ring-[#5F3055]/15'
                          : ''
                      }`}
                      onClick={() => {
                        setCurrentStep(4);
                      }}
                    >
                      <div
                        className={`md:w-8 w-6 md:h-8 h-6 rounded-full ${
                          currentStep === 4 ? 'bg-[#5F3055]' : 'bg-[#ECEAF2]'
                        } ${
                          currentStep === 4 ? 'text-white' : 'text-gray-500'
                        } flex items-center justify-center`}
                      >
                        3
                      </div>
                      <span
                        className={`ml-2 md:text-[1.15rem] text-[.8rem] ${
                          currentStep === 4 ? 'font-medium' : 'text-gray-500'
                        }`}
                      >
                        Options
                      </span>
                    </div>
                  </div>

                  {currentStep === 2 && (
                    <div className="mb-6 md:mb-8 flex flex-col gap-2">
                      <div>
                        <div className="mb-4">
                          <h2 className="text-[20px] leading-6 font-extrabold text-[#18111C] md:text-[1.3rem]">
                            What do you want to create?
                          </h2>
                          <p className="mt-1 text-xs font-medium text-[#7A707D]">
                            Start with fashion, furniture, pottery, jewelry, home decor, accessories
                            — or search for any item.
                          </p>
                        </div>

                        <Suspense fallback={<DeferredSectionFallback label="Loading items…" />}>
                          <StudioItemPicker
                            backendItems={outfitOptions}
                            selectedLabel={formDataSection234.selectedOutfit}
                            loading={loading}
                            error={error}
                            onSelect={handleStudioItemSelect}
                          />
                        </Suspense>

                        <div className="mt-3 rounded-[16px] border border-[#E7E1EA] bg-[#FBF8FC] px-3.5 py-2.5">
                          <div className="text-[12px] font-extrabold text-[#4D3E4B]">
                            Have a reference image?
                          </div>
                          <p className="mt-0.5 text-[10.5px] leading-4 text-[#7A707D]">
                            Pick the item now. Add your reference, material or inspiration image on
                            the next step.
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {currentStep === 3 && (
                    <div className="md:mb-8 mb-[2.5rem] flex flex-col gap-1 rounded-[24px] border border-[#E6DEE9] bg-white p-4 md:p-6 shadow-[0_12px_34px_rgba(41,20,35,0.05)]">
                      <div className="mb-10">
                        <h2 className="text-[20px] leading-6 font-extrabold text-[#18111C]">
                          {appearanceStepLabel}
                        </h2>
                        <p className="text-xs text-[#7A707D] mt-1 mb-5 font-medium">
                          Set the visual direction and add a reference or material image. Everything
                          here is optional.
                        </p>

                        {selectedOutfitDetails && selectedOutfitDetails.pieces > 1 ? (
                          <>
                            {/* Top Color */}
                            <div className="mb-6">
                              <div className="flex items-center gap-5 mb-5 ">
                                <label className="block mb-3 font-medium">Top</label>
                                <div className="flex gap-3 items-center">
                                  <div style={{ position: 'relative', display: 'inline-block' }}>
                                    <div
                                      onClick={() => setShowPicker(!showPicker)}
                                      style={{
                                        width: 44,
                                        height: 44,
                                        borderRadius: 9999,
                                        cursor: 'pointer',
                                        backgroundColor: toppcolor,
                                        border: '3px solid #fff',
                                        boxShadow:
                                          '0 0 0 2px #5F3055, 0 5px 14px rgba(61,37,55,0.12)',
                                      }}
                                      title="More colors"
                                    />

                                    {showPicker && (
                                      <div
                                        style={{
                                          position: 'absolute',
                                          top: 'calc(100% + 8px)',
                                          left: 0,
                                          zIndex: 1000,
                                          boxShadow: '0 18px 45px rgba(55,36,51,0.18)',
                                          border: '1px solid #E8E0EA',
                                          borderRadius: 18,
                                          backgroundColor: 'rgba(255,255,255,0.98)',
                                          padding: 12,
                                        }}
                                      >
                                        <Suspense
                                          fallback={
                                            <div className="h-[200px] w-[200px] animate-pulse rounded-xl bg-[#F2EDF3]" />
                                          }
                                        >
                                          <HexColorPicker
                                            color={toppcolor}
                                            onChange={(newColor) =>
                                              updateFormDataSection234('topColor', newColor)
                                            }
                                          />
                                        </Suspense>
                                        <button
                                          onClick={() => setShowPicker(false)}
                                          style={{
                                            marginTop: 8,
                                            padding: '7px 10px',
                                            border: 'none',
                                            background: '#5F3055',
                                            color: 'white',
                                            borderRadius: 10,
                                            cursor: 'pointer',
                                            width: '100%',
                                          }}
                                        >
                                          Done
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                  <span className="ml-2 rounded-full bg-[#F7F3F8] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#675D69]">
                                    {formDataSection234.topColor}
                                  </span>
                                </div>
                              </div>
                              {/* Keep the existing color options as presets */}
                              <div className="flex flex-wrap items-center gap-2.5 ">
                                {colorOptions.map((color) => (
                                  <div
                                    key={`top-${color.id}`}
                                    className={`w-9 h-9 rounded-full cursor-pointer border border-[#E6DEE9] shadow-sm transition-transform active:scale-95 ${
                                      formDataSection234.topColor === color.color
                                        ? 'ring-[3px] ring-offset-2 ring-[#5F3055] scale-105'
                                        : ''
                                    }`}
                                    style={{
                                      backgroundColor: color.color,
                                      border:
                                        color.color === '#ffffff' ? '1px solid #e2e8f0' : 'none',
                                    }}
                                    onClick={() =>
                                      updateFormDataSection234('topColor', color.color)
                                    }
                                  />
                                ))}
                                <button
                                  type="button"
                                  onClick={() => setShowPicker(true)}
                                  className="h-9 rounded-full border border-[#DED5E1] bg-[#FBF8FC] px-3 text-[11px] font-extrabold text-[#5F3055] active:scale-[0.98] transition"
                                >
                                  More colors
                                </button>
                              </div>
                            </div>

                            {/* Bottom Color */}
                            <div className="mb-6">
                              <div className="flex items-center gap-5 mb-5 ">
                                <label className="block mb-3 font-medium">Bottom</label>
                                <div className="flex gap-3 items-center">
                                  <div style={{ position: 'relative', display: 'inline-block' }}>
                                    {/* Color preview box to open picker */}
                                    <div
                                      onClick={() => setShowPickerone(!showPickerone)}
                                      style={{
                                        width: 44,
                                        height: 44,
                                        borderRadius: 9999,
                                        cursor: 'pointer',
                                        backgroundColor: bottommcolor,
                                        border: '3px solid #fff',
                                        boxShadow:
                                          '0 0 0 2px #5F3055, 0 5px 14px rgba(61,37,55,0.12)',
                                        display: 'inline-block',
                                      }}
                                      title="More colors"
                                    />

                                    {/* Pop-up color picker */}
                                    {showPickerone && (
                                      <div
                                        style={{
                                          position: 'absolute',
                                          top: 'calc(100% + 8px)',
                                          left: 0,
                                          zIndex: 1000,
                                          boxShadow: '0 18px 45px rgba(55,36,51,0.18)',
                                          border: '1px solid #E8E0EA',
                                          borderRadius: 18,
                                          backgroundColor: 'rgba(255,255,255,0.98)',
                                          padding: 12,
                                        }}
                                      >
                                        <Suspense
                                          fallback={
                                            <div className="h-[200px] w-[200px] animate-pulse rounded-xl bg-[#F2EDF3]" />
                                          }
                                        >
                                          <HexColorPicker
                                            color={bottommcolor}
                                            onChange={(newColor) =>
                                              updateFormDataSection234('bottomColor', newColor)
                                            }
                                          />
                                        </Suspense>
                                        <button
                                          onClick={() => setShowPickerone(false)}
                                          style={{
                                            marginTop: 8,
                                            padding: '7px 10px',
                                            border: 'none',
                                            background: '#5F3055',
                                            color: 'white',
                                            borderRadius: 10,
                                            cursor: 'pointer',
                                            width: '100%',
                                          }}
                                        >
                                          Done
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                  <span className="ml-2 rounded-full bg-[#F7F3F8] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#675D69]">
                                    {formDataSection234.bottomColor}
                                  </span>
                                </div>
                              </div>
                              {/* Keep the existing color options as presets */}
                              <div className="flex flex-wrap items-center gap-2.5">
                                {colorOptions.map((color) => (
                                  <div
                                    key={`bottom-${color.id}`}
                                    className={`w-9 h-9 rounded-full cursor-pointer border border-[#E6DEE9] shadow-sm transition-transform active:scale-95 ${
                                      formDataSection234.bottomColor === color.color
                                        ? 'ring-[3px] ring-offset-2 ring-[#5F3055] scale-105'
                                        : ''
                                    }`}
                                    style={{
                                      backgroundColor: color.color,
                                      border:
                                        color.color === '#ffffff' ? '1px solid #e2e8f0' : 'none',
                                    }}
                                    onClick={() =>
                                      updateFormDataSection234('bottomColor', color.color)
                                    }
                                  />
                                ))}
                                <button
                                  type="button"
                                  onClick={() => setShowPickerone(true)}
                                  className="h-9 rounded-full border border-[#DED5E1] bg-[#FBF8FC] px-3 text-[11px] font-extrabold text-[#5F3055] active:scale-[0.98] transition"
                                >
                                  More colors
                                </button>
                              </div>
                            </div>
                          </>
                        ) : (
                          /* Single Color for one-piece outfits */
                          <div className="mb-6">
                            <div className="flex items-center gap-5 mb-5 ">
                              <label className="block mb-3 font-medium">
                                {selectedOutfitDetails?.outfit_type === 'BOTTOM' ? 'Bottom' : 'Top'}
                              </label>
                              <div className="flex gap-3 items-center">
                                <div style={{ position: 'relative', display: 'inline-block' }}>
                                  <div
                                    onClick={() =>
                                      selectedOutfitDetails?.outfit_type === 'BOTTOM'
                                        ? setShowPickerone(!showPickerone)
                                        : setShowPicker(!showPicker)
                                    }
                                    style={{
                                      width: 44,
                                      height: 44,
                                      borderRadius: 9999,
                                      cursor: 'pointer',
                                      backgroundColor:
                                        selectedOutfitDetails?.outfit_type === 'BOTTOM'
                                          ? bottommcolor
                                          : toppcolor,
                                      border: '3px solid #fff',
                                      boxShadow:
                                        '0 0 0 2px #5F3055, 0 5px 14px rgba(61,37,55,0.12)',
                                    }}
                                    title="More colors"
                                  />

                                  {((selectedOutfitDetails?.outfit_type === 'BOTTOM' &&
                                    showPickerone) ||
                                    (selectedOutfitDetails?.outfit_type !== 'BOTTOM' &&
                                      showPicker)) && (
                                    <div
                                      style={{
                                        position: 'absolute',
                                        top: 'calc(100% + 8px)',
                                        left: 0,
                                        zIndex: 1000,
                                        boxShadow: '0 18px 45px rgba(55,36,51,0.18)',
                                        border: '1px solid #E8E0EA',
                                        borderRadius: 18,
                                        backgroundColor: 'rgba(255,255,255,0.98)',
                                        padding: 12,
                                      }}
                                    >
                                      <Suspense
                                        fallback={
                                          <div className="h-[200px] w-[200px] animate-pulse rounded-xl bg-[#F2EDF3]" />
                                        }
                                      >
                                        <HexColorPicker
                                          color={
                                            selectedOutfitDetails?.outfit_type === 'BOTTOM'
                                              ? bottommcolor
                                              : toppcolor
                                          }
                                          onChange={(newColor) =>
                                            selectedOutfitDetails?.outfit_type === 'BOTTOM'
                                              ? updateFormDataSection234('bottomColor', newColor)
                                              : updateFormDataSection234('topColor', newColor)
                                          }
                                        />
                                      </Suspense>
                                      <button
                                        onClick={() =>
                                          selectedOutfitDetails?.outfit_type === 'BOTTOM'
                                            ? setShowPickerone(false)
                                            : setShowPicker(false)
                                        }
                                        style={{
                                          marginTop: 8,
                                          padding: '7px 10px',
                                          border: 'none',
                                          background: '#5F3055',
                                          color: 'white',
                                          borderRadius: 10,
                                          cursor: 'pointer',
                                          width: '100%',
                                        }}
                                      >
                                        Done
                                      </button>
                                    </div>
                                  )}
                                </div>
                                <span className="ml-2 rounded-full bg-[#F7F3F8] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#675D69]">
                                  {selectedOutfitDetails?.outfit_type === 'BOTTOM'
                                    ? formDataSection234.bottomColor
                                    : formDataSection234.topColor}
                                </span>
                              </div>
                            </div>
                            {/* Keep the existing color options as presets */}
                            <div className="flex flex-wrap items-center gap-2.5 ">
                              {colorOptions.map((color) => (
                                <div
                                  key={`single-${color.id}`}
                                  className={`w-9 h-9 rounded-full cursor-pointer border border-[#E6DEE9] shadow-sm transition-transform active:scale-95 ${
                                    (selectedOutfitDetails?.outfit_type === 'BOTTOM'
                                      ? formDataSection234.bottomColor
                                      : formDataSection234.topColor) === color.color
                                      ? 'ring-[3px] ring-offset-2 ring-[#5F3055] scale-105'
                                      : ''
                                  }`}
                                  style={{
                                    backgroundColor: color.color,
                                    border:
                                      color.color === '#ffffff' ? '1px solid #e2e8f0' : 'none',
                                  }}
                                  onClick={() =>
                                    selectedOutfitDetails?.outfit_type === 'BOTTOM'
                                      ? updateFormDataSection234('bottomColor', color.color)
                                      : updateFormDataSection234('topColor', color.color)
                                  }
                                />
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  selectedOutfitDetails?.outfit_type === 'BOTTOM'
                                    ? setShowPickerone(true)
                                    : setShowPicker(true)
                                }
                                className="h-9 rounded-full border border-[#DED5E1] bg-[#FBF8FC] px-3 text-[11px] font-extrabold text-[#5F3055] active:scale-[0.98] transition"
                              >
                                More colors
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Fabric Image */}
                        <div className="mb-6">
                          <label className="block mb-2 font-extrabold text-[#18111C]">
                            Reference / material image
                          </label>
                          <p className="text-xs text-[#7A707D] mb-3">
                            Upload an existing item, material sample, fabric swatch or any
                            inspiration image.
                          </p>
                          <Suspense
                            fallback={
                              <div className="h-24 animate-pulse rounded-2xl bg-[#F2EDF3]" />
                            }
                          >
                            <BulkImageUploadField
                              label={
                                selectedStudioCategory === 'fashion'
                                  ? 'Top fabric (optional)'
                                  : 'Reference image (optional)'
                              }
                              placeholder={
                                selectedStudioCategory === 'fashion'
                                  ? 'Upload fabric image'
                                  : 'Upload reference image'
                              }
                              className="studio-compact-upload"
                              type="file"
                              required={false}
                              multiple={true}
                              maxUpload={1}
                              fileTypeRequired={false}
                              value={formDataSection234.fabricImageTop}
                              onChange={(value: any) => {
                                updateFormDataSection234('fabricImageTop', value);
                              }}
                            />
                          </Suspense>

                          {selectedOutfitDetails && selectedOutfitDetails.pieces > 1 && (
                            <div className="mt-4">
                              <label className="block mb-3 font-medium">Bottom Fabric Image</label>
                              <Suspense
                                fallback={
                                  <div className="h-24 animate-pulse rounded-2xl bg-[#F2EDF3]" />
                                }
                              >
                                <BulkImageUploadField
                                  label="Bottom fabric (optional)"
                                  placeholder="Upload bottom fabric image"
                                  className="studio-compact-upload"
                                  type="file"
                                  required={false}
                                  multiple={true}
                                  maxUpload={1}
                                  fileTypeRequired={false}
                                  value={formDataSection234.fabricImageBottom}
                                  onChange={(value: any) => {
                                    updateFormDataSection234('fabricImageBottom', value);
                                  }}
                                />
                              </Suspense>
                            </div>
                          )}
                        </div>

                        <p className="mt-2 text-xs font-medium text-[#8B7F8E]">
                          Reference images are optional. Tell Fiza what to keep, change or borrow in
                          Options.
                        </p>
                      </div>
                    </div>
                  )}

                  {currentStep === 4 && (
                    <div className="md:mb-8 mb-[2rem] flex flex-col gap-1">
                      <div className="mb-5">
                        <h2 className="text-[20px] leading-6 font-extrabold text-[#18111C]">
                          Options
                        </h2>
                        <p className="text-xs text-[#7A707D] mt-1 font-medium">
                          Fine-tune details, explain the reference image and add any final
                          instruction.
                        </p>
                      </div>
                      {loadingStitchOptions ? (
                        <div className="flex justify-center items-center h-40">
                          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[#79539f]"></div>
                        </div>
                      ) : error ? (
                        <div className="text-red-500 text-center p-4">{error}</div>
                      ) : (
                        <>
                          {generatedImageUrl && (
                            <div className=" w-full md:hidden flex gap-2 items-center justify-end">
                              <img src={woman} alt="" className="h-12 aspect-auto pb-2  " />
                              <button
                                onClick={() => {
                                  setShowMobilePreview(true);
                                }}
                                className="bg-[#4F2945] text-[.8rem] font-semibold px-3 py-1.5 text-white flex items-center rounded-xl gap-2"
                              >
                                Preview <img src={preview} alt="" className="h-4 aspect-auto " />
                              </button>
                            </div>
                          )}
                          {stitchOptionGroups.map((group, groupIndex) => (
                            <div
                              key={groupIndex}
                              className="md:mb-8 mb-4 rounded-[22px] border border-[#E6DEE9] bg-white p-4 md:p-0 md:border-0 md:bg-transparent"
                            >
                              <h2 className="text-[15px] md:text-xl font-extrabold md:font-medium text-[#18111C] md:mb-4 mb-4">
                                {group.side}
                              </h2>

                              {group.stitch_options.map((option, optionIndex) => (
                                <div key={optionIndex} className="mb-5 last:mb-0">
                                  <label className="block md:mb-3 mb-2 text-[13px] font-bold text-[#5F5662]">
                                    {option.label}
                                  </label>

                                  {option.type === 'radio' && (
                                    <div className="flex flex-wrap gap-3">
                                      {option.options.map((choice, choiceIndex) => {
                                        // Check if this option is selected
                                        const isSelected =
                                          formDataSection234.stitchOptions[option.label] !== null &&
                                          String(formDataSection234.stitchOptions[option.label]) ===
                                            String(choice.value);

                                        return (
                                          <button
                                            key={choiceIndex}
                                            className={`md:px-4 px-3 md:py-2 py-1.5 rounded-full text-sm font-medium ${
                                              isSelected
                                                ? 'bg-[#5F3055] text-white shadow-sm border border-[#5F3055]'
                                                : 'bg-[#FAF7FA] border border-[#E6DEE9] hover:bg-[#F5EEF6] text-[#4C485A]'
                                            }`}
                                            onClick={() =>
                                              updateStitchOption(option.label, choice.value)
                                            }
                                          >
                                            {choice.label}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  )}

                                  {option.type === 'counter' && (
                                    <div className="flex items-center">
                                      <button
                                        className="w-11 h-11 flex items-center justify-center border border-[#E6DEE9] rounded-l-xl bg-[#FAF7FA] text-[#5F3055]"
                                        onClick={() => {
                                          // Initialize to min_value if null
                                          if (
                                            formDataSection234.stitchOptions[option.label] === null
                                          ) {
                                            updateStitchOption(
                                              option.label,
                                              parseInt(option.min_value || '0')
                                            );
                                          } else {
                                            decrementCounter(option.label, option.min_value);
                                          }
                                        }}
                                      >
                                        <FaMinus size={16} />
                                      </button>
                                      <div className="w-16 h-11 flex items-center justify-center border-t border-b border-[#E6DEE9] bg-white font-extrabold text-[#2A222C]">
                                        {formDataSection234.stitchOptions[option.label] !== null
                                          ? formDataSection234.stitchOptions[option.label]
                                          : '-'}
                                      </div>
                                      <button
                                        className="w-11 h-11 flex items-center justify-center border border-[#E6DEE9] rounded-r-xl bg-[#FAF7FA] text-[#5F3055]"
                                        onClick={() => {
                                          // Initialize to min_value if null
                                          if (
                                            formDataSection234.stitchOptions[option.label] === null
                                          ) {
                                            updateStitchOption(
                                              option.label,
                                              parseInt(option.min_value || '0')
                                            );
                                          } else {
                                            incrementCounter(option.label, option.max_value);
                                          }
                                        }}
                                      >
                                        <FaPlus size={16} />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          ))}

                          <div className="mb-4 rounded-[22px] border border-[#E6DEE9] bg-white p-4 md:p-0 md:border-0 md:bg-transparent">
                            <label className="block mb-1 text-[15px] font-extrabold text-[#18111C]">
                              Reference image instructions
                            </label>
                            <p className="md:hidden text-xs text-[#7A707D] mb-3 font-medium">
                              Tell Fiza what to keep, change, copy or reinterpret from the image you
                              uploaded.
                            </p>
                            <textarea
                              className="w-full p-4 border border-[#E6DEE9] rounded-2xl resize-none h-24 bg-[#FAF7FA] outline-none focus:ring-2 focus:ring-[#5F3055]/10 focus:border-[#8D6A86] text-sm"
                              placeholder="Example: use this fabric for the blouse, keep the border visible..."
                              value={formDataSection234.colorFabricInstructions}
                              onChange={(e) =>
                                updateFormDataSection234('colorFabricInstructions', e.target.value)
                              }
                            />
                          </div>

                          {/* Special Instructions */}
                          <div className="mb-8 rounded-[22px] border border-[#E6DEE9] bg-white p-4 md:p-0 md:border-0 md:bg-transparent">
                            <label className="block mb-1 text-[15px] font-extrabold text-[#18111C]">
                              Anything else?
                            </label>
                            <p className="md:hidden text-xs text-[#7A707D] mb-3 font-medium">
                              Add optional details you want Fiza to consider.
                            </p>
                            <div className="relative">
                              <div className="absolute top-1 left-2 text-[#8227ff]">
                                <img src={aiimage} alt="" className=" h-8 mt-2 aspect-auto " />
                              </div>
                              <textarea
                                className="w-full p-4 pl-12 border border-[#E6DEE9] rounded-2xl resize-none h-24 md:mb-1 mb-2 bg-[#FAF7FA] outline-none focus:ring-2 focus:ring-[#5F3055]/10 focus:border-[#8D6A86] text-sm"
                                placeholder="Add any special instructions here..."
                                value={formDataSection234.specialInstructions}
                                onChange={(e) =>
                                  updateFormDataSection234('specialInstructions', e.target.value)
                                }
                              />
                            </div>
                          </div>

                          <section
                            aria-label="AI image context"
                            className="mb-4 rounded-2xl border border-[#E7DDE8] bg-white p-4"
                          >
                            <h3 className="text-sm font-extrabold">
                              How should Fiza show your design?
                            </h3>
                            <div className="mt-3 flex flex-wrap gap-2">
                              {(
                                [
                                  { id: 'generic', label: 'Generic model' },
                                  { id: 'item-only', label: 'Item only' },
                                  ...(studioSubjectIsWearable(
                                    formDataSection234.creationCategory,
                                    formDataSection234.creationItemType ||
                                      formDataSection234.selectedOutfit
                                  )
                                    ? [{ id: 'my-photo', label: 'Use my profile photo' }]
                                    : []),
                                ] as Array<{ id: StudioVisualMode; label: string }>
                              ).map((option) => (
                                <button
                                  key={option.id}
                                  type="button"
                                  aria-pressed={freeVisualMode === option.id}
                                  onClick={() => setFreeVisualMode(option.id)}
                                  disabled={
                                    option.id === 'my-photo' &&
                                    !studioVisualContext({
                                      title: String(
                                        formDataSection234.creationItemType ||
                                          formDataSection234.selectedOutfit ||
                                          ''
                                      ),
                                      category: String(formDataSection234.creationCategory || ''),
                                      mode: 'my-photo',
                                      profile: formDataSection1,
                                    }).photoAvailable
                                  }
                                  className={`rounded-full border px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40 ${
                                    freeVisualMode === option.id
                                      ? 'border-[#5F3055] bg-[#5F3055] text-white'
                                      : 'border-[#E1D5E1] bg-white text-[#5F3055]'
                                  }`}
                                >
                                  {option.label}
                                </button>
                              ))}
                            </div>
                            {freeVisualMode === 'my-photo' && (
                              <p className="mt-2 text-xs text-[#985166]">
                                Your photo and body details may remain in image history and appear
                                when shared. Only use this with your consent.
                              </p>
                            )}
                            <section className="mt-3 rounded-xl border border-[#E9E0E9] p-3">
                              <h3 className="text-xs font-bold">
                                Optional measurements & dimensions
                              </h3>
                              <p className="mt-2 text-xs text-[#807282]">
                                Visual proportions only. Enter dimensions in cm.
                              </p>
                              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                                {studioDimensionPresets(
                                  formDataSection234.creationCategory,
                                  formDataSection234.creationItemType ||
                                    formDataSection234.selectedOutfit
                                ).map((label) => (
                                  <label key={label} className="text-xs font-semibold">
                                    {label} (cm)
                                    <input
                                      inputMode="decimal"
                                      value={freeDimensionValues[label] || ''}
                                      onChange={(event) =>
                                        setFreeDimensionValues((current) => ({
                                          ...current,
                                          [label]: event.target.value,
                                        }))
                                      }
                                      placeholder="Optional"
                                      className="mt-1 w-full rounded-xl border border-[#DDD3DE] px-3 py-2 text-sm"
                                    />
                                  </label>
                                ))}
                              </div>
                              <label className="mt-3 flex items-start gap-2 text-xs leading-5">
                                <input
                                  type="checkbox"
                                  checked={applyFreeDimensions}
                                  onChange={(event) => setApplyFreeDimensions(event.target.checked)}
                                  className="mt-1"
                                />
                                Use these dimensions for generation. They may remain in image
                                history; do not enter private details you would not want shared.
                              </label>
                            </section>
                          </section>

                          <div className="mb-3 rounded-2xl border border-[#EEE4C6] bg-[#FFF9E8] px-4 py-3 text-[11px] font-bold text-[#76631C]">
                            Each generated or edited version uses {STUDIO_COIN_COST_PER_VERSION}{' '}
                            Fiza coin.
                          </div>

                          {/* Action Buttons */}
                          <div
                            className={`fixed flex items-center justify-between md:bottom-1 bottom-[calc(70px+env(safe-area-inset-bottom))] left-0 gap-3 bg-white/95 md:bg-transparent backdrop-blur-xl md:backdrop-blur-none py-3 px-4 md:py-4 md:px-6 border-t border-[#E6DEE9] md:border-0 transition-all duration-200 ease-out w-full z-40 ${
                              showStudio
                                ? 'md:w-[calc(58%-300px)] md:ml-[300px]'
                                : 'md:w-1/2 md:ml-0'
                            }`}
                          >
                            <button
                              className="flex-1 flex items-center md:text-[1rem] text-[.9rem] justify-center gap-2 px-5 py-3.5 bg-[#F5EEF6] text-[#5F3055] rounded-2xl font-bold"
                              onClick={handleClearAll}
                            >
                              <FaSync className="md:block hidden" size={18} />
                              <span>Clear All</span>
                            </button>
                            <button
                              className="flex-[1.4] flex items-center justify-center gap-2 px-5 py-3.5 bg-[#5F3055] text-white rounded-2xl font-extrabold shadow-[0_8px_20px_rgba(95,48,85,0.20)]"
                              onClick={() =>
                                handleGeneratePreview(currentVersionEntry || undefined)
                              }
                              // disabled={isGeneratingImage || animationStep !== 'idle'}
                            >
                              {animationStep === 'ticking' ? (
                                <>
                                  {/* <div className="animate-pulse h-5 w-5 bg-green-500 rounded-full"></div> */}
                                  <span>Processing...</span>
                                </>
                              ) : isGeneratingImage || animationStep === 'loading' ? (
                                <>
                                  <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                                  <span>Generating...</span>
                                </>
                              ) : (
                                <>
                                  <FaEye className="md:block hidden" size={18} />
                                  <span className="md:text-[1rem] text-[.9rem] leading-5 text-nowrap">
                                    Create with Fiza · {STUDIO_COIN_COST_PER_VERSION} coin
                                  </span>
                                </>
                              )}
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {/* Next Button - Only show if not on the last step */}
                  {currentStep < 4 && (
                    <div
                      className={`fixed md:bottom-1 bottom-[calc(70px+env(safe-area-inset-bottom))] left-0 w-full bg-white/92 md:bg-transparent backdrop-blur-xl md:backdrop-blur-none border-t border-[#EEE8F0] md:border-0 py-3 px-6 z-40 transition-all duration-200 ease-out ${
                        showStudio ? 'md:w-[calc(100%-350px)] ' : 'md:w-1/2 md:ml-0'
                      }`}
                    >
                      <button
                        onClick={handleNext}
                        disabled={
                          (currentStep === 1 && !isAboutYouSectionValid()) ||
                          (currentStep === 2 && !formDataSection234.selectedOutfit)
                        }
                        className={`flex items-center justify-center w-full max-w-xs mx-auto px-6 py-3.5 rounded-2xl font-extrabold transition-all duration-200 ${
                          (currentStep === 1 && !isAboutYouSectionValid()) ||
                          (currentStep === 2 && !formDataSection234.selectedOutfit)
                            ? 'bg-[#E8E6EF] text-[#9B97A8] cursor-not-allowed'
                            : 'bg-[#5F3055] text-white shadow-[0_8px_24px_rgba(91,95,236,0.22)]'
                        } ${
                          currentStep === 3 && nudgeOptions
                            ? 'animate-pulse ring-4 ring-[#5F3055]/10'
                            : ''
                        }`}
                      >
                        <span>
                          {currentStep === 3
                            ? 'Next: Options'
                            : currentStep === 2
                              ? `Next: ${appearanceStepLabel}`
                              : 'Next'}
                        </span>
                        <FaArrowRight className="ml-2" size={18} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Vertical divider */}
              <div
                className={`w-1 bg-[#FEF6EA] ${showMobilePreview ? 'hidden' : 'md:block hidden'}`}
              ></div>

              {/* Right side - Preview (50%) */}
              <div
                onScroll={(event) => {
                  if (!showMobilePreview || window.innerWidth >= 768) {
                    return;
                  }
                  const current = event.currentTarget.scrollTop;
                  const delta = current - previewLastScrollTopRef.current;

                  if (current < 16) {
                    setMobileChromeVisible(true);
                  } else if (delta > 8) {
                    setMobileChromeVisible(false);
                  } else if (delta < -5) {
                    setMobileChromeVisible(true);
                  }
                  previewLastScrollTopRef.current = current;
                }}
                onTouchStart={(event) => {
                  previewTouchYRef.current = event.touches[0]?.clientY ?? null;
                }}
                onTouchMove={(event) => {
                  if (!showMobilePreview || window.innerWidth >= 768) {
                    return;
                  }
                  const y = event.touches[0]?.clientY;

                  if (previewTouchYRef.current === null || y === undefined) {
                    return;
                  }
                  const delta = y - previewTouchYRef.current;

                  if (delta > 6) {
                    setMobileChromeVisible(true);
                  } else if (delta < -10) {
                    setMobileChromeVisible(false);
                  }
                  previewTouchYRef.current = y;
                }}
                className={`${
                  freeHistoryOpen
                    ? 'w-full md:w-full'
                    : showMobilePreview
                      ? 'w-full md:w-1/2'
                      : 'w-1/2 md:block hidden'
                } h-[calc(100dvh-64px)] md:h-auto md:min-h-[calc(100vh-72px)] md:p-7 px-0 md:px-7 pt-2 pb-[calc(7.5rem+env(safe-area-inset-bottom))] md:pb-28 relative overflow-y-auto overscroll-contain bg-[#F8F9FB] md:bg-white border-l border-[#ECE9F8]`}
              >
                <div className="flex items-center justify-between md:mb-6 mb-3 px-4 md:px-0">
                  <div className="flex items-center">
                    <TiArrowLeft
                      onClick={() => {
                        setFreeHistoryOpen(false);
                        setShowMobilePreview(false);
                      }}
                      className={`${
                        showMobilePreview ? ' block' : ' hidden'
                      } size-8 cursor-pointer`}
                    />
                    <div>
                      <h2 className="text-[20px] md:text-xl font-extrabold md:font-semibold text-[#18111C]">
                        Your creation
                      </h2>
                    </div>
                  </div>
                  {isImageLoaded && (
                    <div className="hidden md:flex items-center md:gap-7 gap-4">
                      <img
                        src={share}
                        alt="Share creation"
                        className="md:h-8 h-6 aspect-auto cursor-pointer hover:opacity-70 transition-opacity"
                        onClick={openFreeShareModal}
                      />
                      {isDownloading ? (
                        <div className="md:h-8 h-6 flex items-center justify-center">
                          <svg
                            className="animate-spin h-6 w-6 "
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="#79539F"
                              strokeWidth="4"
                            ></circle>
                            <path
                              className="opacity-75"
                              fill="#79539F"
                              d="M4 12a8 8 0 018-8v8H4z"
                            ></path>
                          </svg>
                        </div>
                      ) : (
                        <img
                          src={download}
                          alt="Download creation"
                          className="md:h-8 h-6 aspect-auto cursor-pointer hover:opacity-70 transition-opacity"
                          onClick={handleDownloadImage}
                        />
                      )}

                      {isWhatsAppSharing ? (
                        <div className="md:h-8 h-6 flex items-center justify-center">
                          <svg
                            className="animate-spin h-6 w-6"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                          >
                            <circle
                              className="opacity-25"
                              cx="12"
                              cy="12"
                              r="10"
                              stroke="#79539F"
                              strokeWidth="4"
                            ></circle>
                            <path
                              className="opacity-75"
                              fill="#79539F"
                              d="M4 12a8 8 0 018-8v8H4z"
                            ></path>
                          </svg>
                        </div>
                      ) : (
                        <img
                          onClick={handleWhatsAppShare}
                          src={whatapp}
                          alt="Share on WhatsApp"
                          className="md:h-8 h-6 aspect-auto cursor-pointer hover:opacity-70 transition-opacity"
                        />
                      )}
                    </div>
                  )}
                </div>

                <div className="border border-[#E6DEE9] rounded-[26px] min-h-0 md:min-h-[calc(100vh-210px)] md:max-h-[calc(100vh-152px)] flex flex-col items-center justify-center py-4 flex-wrap overflow-visible md:overflow-y-auto bg-white shadow-[0_12px_34px_rgba(41,20,35,0.05)] md:pt-[4rem] custom-scrollbar">
                  {currentStep === 2 && !formDataSection234.selectedOutfit && (
                    <>
                      <div className="relative mb-4">
                        <div className="bg-white border border-[#79539F] rounded-xl p-4 flex items-center gap-3 max-w-xs">
                          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#F4EEF5] text-[#5F3055]">
                            <StudioCategoryIcon iconKey={selectedStudioCategory} size={22} />
                          </div>
                          <div className="font-medium">Let&apos;s create something</div>
                        </div>
                        <div className="absolute  -bottom-4 left-6 w-0 h-0 border-l-[2px] border-l-transparent border-t-[16px] border-t-[#79539F] border-r-[12px] border-r-transparent rotate-"></div>
                      </div>
                      <div className="text-center mt-8">
                        <h3 className="text-3xl font-bold mb-2">Start selecting</h3>
                        <h3 className="text-3xl font-bold mb-2">options to visualize</h3>
                        <h3 className="text-3xl font-bold">your idea</h3>
                      </div>
                    </>
                  )}

                  {currentStep === 2 && formDataSection234.selectedOutfit && (
                    <div className="w-full flex flex-col items-center justify-between">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#F4EEF5] text-[#5F3055]">
                          <StudioCategoryIcon iconKey={selectedStudioCategory} size={22} />
                        </div>
                        <div className="font-medium text-xl">
                          {selectedOutfitDetails?.outfit_details_title ||
                            formDataSection234.selectedOutfit}
                        </div>
                      </div>

                      {selectedOutfitDetails && (
                        <div className="space-y-6">
                          <div>
                            <h3 className="font-medium mb-2">Details:</h3>
                            <ul className="space-y-1 text-sm">
                              <li>- {selectedOutfitDetails.pieces} piece(s)</li>
                              <li>
                                -{' '}
                                {selectedOutfitDetails.stitch_options_exist
                                  ? 'Has stitch options'
                                  : 'No stitch options'}
                              </li>
                              <li>
                                -{' '}
                                {selectedOutfitDetails.portfolio_eligible
                                  ? 'Portfolio eligible'
                                  : 'Not portfolio eligible'}
                              </li>
                            </ul>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {currentStep === 3 && (
                    <div className="w-full flex flex-col items-center justify-between">
                      <div className="flex items-center gap-3 mb-6">
                        <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#F4EEF5] text-[#5F3055]">
                          <StudioCategoryIcon iconKey={selectedStudioCategory} size={22} />
                        </div>
                        <div className="font-medium text-xl">
                          {selectedOutfitDetails?.outfit_details_title ||
                            formDataSection234.selectedOutfit}
                        </div>
                      </div>

                      <div className="space-y-6">
                        {selectedOutfitDetails && selectedOutfitDetails.pieces > 1 ? (
                          <>
                            <div>
                              <h3 className="font-medium mb-2">Top:</h3>
                              <ul className="space-y-1 text-sm">
                                <li className="flex items-center mt-2">
                                  - Color:{' '}
                                  <span
                                    className="ml-2 w-4 h-4 inline-block rounded"
                                    style={{
                                      backgroundColor: formDataSection234.topColor || '#cccccc',
                                    }}
                                  ></span>
                                </li>
                              </ul>
                            </div>

                            <div>
                              <h3 className="font-medium mb-2">Bottom:</h3>
                              <ul className="space-y-1 text-sm">
                                <li className="flex items-center mt-2">
                                  - Color:{' '}
                                  <span
                                    className="ml-2 w-4 h-4 inline-block rounded"
                                    style={{
                                      backgroundColor: formDataSection234.bottomColor || '#cccccc',
                                    }}
                                  ></span>
                                </li>
                              </ul>
                            </div>
                          </>
                        ) : (
                          <div>
                            <h3 className="font-medium mb-2">
                              {selectedStudioCategory === 'fashion' ? 'Color' : 'Primary color'}
                            </h3>
                            <ul className="space-y-1 text-sm">
                              <li className="flex items-center mt-2">
                                <span
                                  className="ml-2 w-4 h-4 inline-block rounded"
                                  style={{
                                    backgroundColor: formDataSection234.topColor || '#cccccc',
                                  }}
                                ></span>
                              </li>
                            </ul>
                          </div>
                        )}

                        {formDataSection234.colorFabricInstructions && (
                          <div className="w-fulL h-fit ">
                            <h3 className="font-medium mb-2">Color and Fabric Instructions:</h3>
                            <p className="text-sm italic flex flex-wrap h-fit text-wrap ">
                              {formDataSection234.colorFabricInstructions}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {currentStep === 4 && (
                    <div className="w-full flex flex-col items-center justify-between">
                      {animationStep === 'loading' || isGeneratingImage ? (
                        <div className="w-full px-4 md:px-0">
                          <StudioGenerationLoading
                            itemName={
                              formDataSection234.creationItemType ||
                              formDataSection234.selectedOutfit ||
                              'your creation'
                            }
                          />
                        </div>
                      ) : animationStep === 'complete' && generatedImageUrl ? (
                        // Display the generated image when available
                        <div className="w-full flex flex-col items-center justify-center">
                          {loadingImageVersion ? (
                            // Show loader while image version is changing
                            <div className="flex flex-col items-center justify-center">
                              <img
                                src={Ai_refresh}
                                alt="Loading new version..."
                                className="h-[15rem] w-[15rem] mb-4"
                              />
                              <p className="text-lg font-medium text-gray-700">
                                Loading version...
                              </p>
                              <p className="text-sm text-gray-500 mt-2">Please wait</p>
                            </div>
                          ) : (
                            <div className="w-full h-full object-contain flex flex-col items-center">
                              <div className="w-full bg-[#F8F5F8] md:rounded-2xl md:border border-[#E6DEE9] p-2">
                                <StudioDesignGallery
                                  title={formDataSection234.selectedOutfit || 'Your AI creation'}
                                  views={[
                                    {
                                      id: 'main',
                                      label: 'Front · full view',
                                      imageUrl: generatedImageUrl,
                                    },
                                    ...freeExtraViews,
                                  ]}
                                  viewHistories={readStudioViewGroups(
                                    currentVersionEntry?.parentId || currentVersionEntry?.id || 0
                                  )}
                                  generating={freeViewProgress}
                                  focusViewKey={historyViewFocus?.viewKey}
                                  focusVersionId={historyViewFocus?.imageId}
                                  onSelectVersion={(viewKey, versionId) => {
                                    const rootId =
                                      currentVersionEntry?.parentId || currentVersionEntry?.id;

                                    if (!rootId) {
                                      return;
                                    }
                                    selectStudioViewVersion(rootId, viewKey, versionId);
                                    setFreeExtraViews(readStudioExtraViews(rootId));
                                    setFreeViewHistoryRevision((value) => value + 1);
                                  }}
                                />
                              </div>

                              {freeHistoryOpen && (
                                <div className="mt-3 flex w-full justify-start px-4 md:px-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setFreeHistoryOpen(false);
                                      setShowMobilePreview(false);
                                    }}
                                    className="rounded-xl border border-[#E0D5E1] bg-white px-4 py-3 text-sm font-bold text-[#5F3055]"
                                  >
                                    Edit saved design
                                  </button>
                                </div>
                              )}
                              {currentVersionEntry?.id && (
                                <div className="mt-3 w-full px-4 md:px-0">
                                  <p className="text-xs font-bold text-[#5F3055]">
                                    Generate another view · {STUDIO_COIN_COST_PER_VERSION} coin each
                                  </p>
                                  <div className="mt-2 flex flex-wrap gap-2">
                                    {defaultViewRequests().map((request) => (
                                      <button
                                        type="button"
                                        key={request.key}
                                        disabled={
                                          freeViewBusy || coinBalance < STUDIO_COIN_COST_PER_VERSION
                                        }
                                        onClick={() => {
                                          setFreeViewError('');
                                          setFreeViewRequest(request);
                                        }}
                                        className="rounded-full border border-[#DED2E0] bg-white px-4 py-2 text-xs font-bold text-[#5F3055] disabled:opacity-40"
                                      >
                                        {freeViewBusy ? 'Generating…' : `+ ${request.label}`}
                                      </button>
                                    ))}
                                    <button
                                      type="button"
                                      disabled={
                                        freeViewBusy || coinBalance < STUDIO_COIN_COST_PER_VERSION
                                      }
                                      onClick={() => {
                                        setFreeViewError('');
                                        setFreeViewRequest({
                                          key: 'piece:custom',
                                          label: 'Piece',
                                          instruction:
                                            'Isolate the requested component from the original subject.',
                                        });
                                      }}
                                      className="rounded-full border border-[#DED2E0] bg-white px-4 py-2 text-xs font-bold text-[#5F3055] disabled:opacity-40"
                                    >
                                      + Piece view
                                    </button>
                                  </div>
                                  {freeViewRequest && (
                                    <StudioViewGenerationDialog
                                      key={freeViewRequest.key}
                                      request={freeViewRequest}
                                      coinCost={STUDIO_COIN_COST_PER_VERSION}
                                      coinsAvailable={Number(coinBalance)}
                                      feedback={freeViewError}
                                      onClose={() => {
                                        if (!freeViewBusy) {
                                          setFreeViewRequest(null);
                                          setFreeViewError('');
                                        }
                                      }}
                                      onGenerate={(request, count) => {
                                        setFreeViewRequest(null);

                                        return generateFreeViews(request, count);
                                      }}
                                    />
                                  )}
                                  {freeViewError && (
                                    <p role="alert" className="mt-2 text-xs text-[#985166]">
                                      {freeViewError}
                                    </p>
                                  )}
                                  <p className="mt-2 text-[11px] text-[#807486]">
                                    Views use Fiza's existing paid image-edit API, grouped here
                                    under your original image.
                                  </p>
                                </div>
                              )}
                              {isImageLoaded && (
                                <div className="md:hidden w-full grid grid-cols-3 gap-2.5 pt-3 px-4">
                                  <button
                                    type="button"
                                    onClick={openFreeShareModal}
                                    className="min-h-[64px] rounded-[18px] border border-[#E6DEE9] bg-white flex flex-col items-center justify-center gap-1.5 text-[#3A303C] active:scale-[0.98] transition-transform"
                                  >
                                    <img src={share} alt="" className="h-5 w-5 object-contain" />
                                    <span className="text-[11px] font-extrabold">Share</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={handleDownloadImage}
                                    disabled={isDownloading}
                                    className="min-h-[64px] rounded-[18px] border border-[#E6DEE9] bg-white flex flex-col items-center justify-center gap-1.5 text-[#3A303C] active:scale-[0.98] transition-transform disabled:opacity-60"
                                  >
                                    {isDownloading ? (
                                      <svg
                                        className="animate-spin h-5 w-5"
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                      >
                                        <circle
                                          className="opacity-25"
                                          cx="12"
                                          cy="12"
                                          r="10"
                                          stroke="#5F3055"
                                          strokeWidth="4"
                                        ></circle>
                                        <path
                                          className="opacity-75"
                                          fill="#5F3055"
                                          d="M4 12a8 8 0 018-8v8H4z"
                                        ></path>
                                      </svg>
                                    ) : (
                                      <img
                                        src={download}
                                        alt=""
                                        className="h-5 w-5 object-contain"
                                      />
                                    )}
                                    <span className="text-[11px] font-extrabold">Download</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={handleWhatsAppShare}
                                    disabled={isWhatsAppSharing}
                                    className="min-h-[64px] rounded-[18px] border border-[#E6DEE9] bg-white flex flex-col items-center justify-center gap-1.5 text-[#3A303C] active:scale-[0.98] transition-transform disabled:opacity-60"
                                  >
                                    {isWhatsAppSharing ? (
                                      <svg
                                        className="animate-spin h-5 w-5"
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                      >
                                        <circle
                                          className="opacity-25"
                                          cx="12"
                                          cy="12"
                                          r="10"
                                          stroke="#5F3055"
                                          strokeWidth="4"
                                        ></circle>
                                        <path
                                          className="opacity-75"
                                          fill="#5F3055"
                                          d="M4 12a8 8 0 018-8v8H4z"
                                        ></path>
                                      </svg>
                                    ) : (
                                      <img
                                        src={whatapp}
                                        alt=""
                                        className="h-5 w-5 object-contain"
                                      />
                                    )}
                                    <span className="text-[11px] font-extrabold">WhatsApp</span>
                                  </button>
                                </div>
                              )}

                              <div className="w-full pt-4 px-4 md:px-0">
                                <div className="flex items-start justify-between gap-3">
                                  <div>
                                    <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#8B7F8E]">
                                      Created with Fiza
                                    </p>
                                    <h3 className="text-[18px] font-extrabold text-[#18111C] mt-0.5">
                                      {selectedOutfitDetails?.outfit_details_title ||
                                        formDataSection234.selectedOutfit ||
                                        'Your AI creation'}
                                    </h3>
                                    <p className="text-xs text-[#7A707D] mt-1">
                                      AI preview based on your selections
                                    </p>
                                  </div>
                                </div>

                                <div className="mt-4 rounded-[20px] border border-[#E6DEE9] bg-[#FAF7FA] p-3.5 flex items-center justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="text-[13px] font-extrabold text-[#18111C]">
                                      Share with the Collective
                                    </p>
                                    <p className="text-[11px] leading-4 text-[#7A707D] mt-0.5">
                                      Let others discover this creation.
                                    </p>
                                  </div>
                                  <button
                                    disabled={collectiveLoading}
                                    type="button"
                                    aria-pressed={!!currentVersionEntry?.collective}
                                    className={`w-11 h-7 flex-shrink-0 flex items-center rounded-full transition-colors duration-200 ${
                                      currentVersionEntry?.collective
                                        ? 'bg-[#5F3055]'
                                        : 'bg-[#DCD4DC]'
                                    } relative`}
                                    onClick={handleCollectiveToggle}
                                  >
                                    <span
                                      className="w-6 h-6 bg-white rounded-full absolute top-0.5 left-0.5 transition-transform duration-200 shadow-sm"
                                      style={{
                                        transform: currentVersionEntry?.collective
                                          ? 'translateX(16px)'
                                          : 'translateX(0px)',
                                      }}
                                    />
                                  </button>
                                </div>

                                {currentVersionEntry?.collective && (
                                  <button
                                    type="button"
                                    onClick={() => void refreshFreePublicGallery()}
                                    className="mt-2 w-full rounded-xl border border-[#E0D5E1] bg-white px-4 py-3 text-xs font-bold text-[#5F3055]"
                                  >
                                    Update public gallery with selected views
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => {
                                    handleTabChange('lookbook');
                                    setSelectlookbook('Explore Designers');
                                    localStorage.setItem('selectlookbook', 'Explore Designers');
                                    setShowMobilePreview(false);
                                  }}
                                  className="mt-3 w-full rounded-[18px] bg-[#5F3055] text-white px-4 py-3.5 flex items-center justify-between gap-3 shadow-[0_8px_20px_rgba(95,48,85,0.18)]"
                                >
                                  <div className="flex items-center min-w-0">
                                    <div className="flex -space-x-2 mr-3">
                                      <img
                                        src={designerone}
                                        alt=""
                                        className="w-7 h-7 rounded-full border-2 border-white object-cover"
                                      />
                                      <img
                                        src={designertwo}
                                        alt=""
                                        className="w-7 h-7 rounded-full border-2 border-white object-cover"
                                      />
                                      <img
                                        src={designerthree}
                                        alt=""
                                        className="w-7 h-7 rounded-full border-2 border-white object-cover"
                                      />
                                    </div>
                                    <div className="text-left min-w-0">
                                      <span className="block text-[13px] font-extrabold">
                                        Find businesses
                                      </span>
                                      <span className="block text-[10px] text-white/75 truncate">
                                        Explore local businesses that can bring your idea to life
                                      </span>
                                    </div>
                                  </div>
                                  <FaArrowRight size={14} className="flex-shrink-0" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        // Show the regular preview content with animated ticks
                        <>
                          <div className="w-full flex flex-col items-center justify-between">
                            <div className="flex items-center gap-3 mb-6">
                              <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[#F4EEF5] text-[#5F3055]">
                                <StudioCategoryIcon iconKey={selectedStudioCategory} size={22} />
                              </div>
                              <div className="font-medium text-xl">
                                {selectedOutfitDetails?.outfit_details_title ||
                                  formDataSection234.selectedOutfit}
                              </div>
                            </div>

                            <div className=" pb-8">
                              {stitchOptionGroups.map((group, groupIndex) => (
                                <div key={groupIndex}>
                                  <h3 className="font-medium mb-2">{group.side}:</h3>
                                  <ul className="space-y-1 text-sm">
                                    {group.stitch_options.map((option, optionIndex) => {
                                      // Find the label for radio options
                                      let displayValue =
                                        formDataSection234.stitchOptions[option.label];
                                      const isSelected = displayValue !== null;
                                      const isAnimatingTick =
                                        animationStep === 'ticking' &&
                                        tickedOptions.has(option.label);

                                      // Only render if the option is selected
                                      if (!isSelected) {
                                        return null;
                                      }

                                      if (option.type === 'radio') {
                                        const selectedOption = option.options.find(
                                          (opt) => String(opt.value) === String(displayValue)
                                        );

                                        if (selectedOption) {
                                          displayValue = selectedOption.label;
                                        }
                                      }

                                      return (
                                        <li
                                          key={optionIndex}
                                          className="flex items-center justify-between gap-8 "
                                        >
                                          <span className="flex-1">
                                            - {option.label}: {displayValue}
                                          </span>
                                          <div className="ml-2 flex items-center">
                                            <div className="flex items-center">
                                              {/* Animated tick */}
                                              {isAnimatingTick ? (
                                                <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center animate-bounce">
                                                  <FaCheckCircle className="text-white text-xs" />
                                                </div>
                                              ) : animationStep === 'idle' ? (
                                                <div className="w-5 h-5 bg-green-500 rounded-full fle items-center justify-center hidden">
                                                  <FaCheckCircle className="text-white text-xs" />
                                                </div>
                                              ) : (
                                                <div className="w-6 h-6 bg-transparent rounded-full flex items-center justify-center">
                                                  <img
                                                    src={Ai_refresh1}
                                                    alt="Loading..."
                                                    className="h-5 w-5 "
                                                  />
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                        </li>
                                      );
                                    })}
                                    {group.side === 'Top' && (
                                      <li className="flex items-center mt-2 justify-between">
                                        <span className="flex-1">
                                          - Color:{' '}
                                          <span
                                            className="ml-2 w-4 h-4 inline-block rounded"
                                            style={{
                                              backgroundColor:
                                                formDataSection234.topColor || '#cccccc',
                                            }}
                                          ></span>
                                        </span>
                                        <div className="ml-2">
                                          {tickedOptions.has('topColor') &&
                                          animationStep === 'ticking' ? (
                                            <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center animate-bounce">
                                              <FaCheckCircle className="text-white text-xs" />
                                            </div>
                                          ) : animationStep === 'idle' ? (
                                            <div className="w-5 h-5 bg-green-500 rounded-full fle hidden items-center justify-center">
                                              <FaCheckCircle className="text-white text-xs" />
                                            </div>
                                          ) : (
                                            <div className="w-6 h-6 bg-transparent rounded-full flex items-center justify-center">
                                              <img
                                                src={Ai_refresh1}
                                                alt="Loading..."
                                                className="h-5 w-5 "
                                              />
                                            </div>
                                          )}
                                        </div>
                                      </li>
                                    )}
                                    {group.side === 'Bottom' && (
                                      <li className="flex items-center mt-2 justify-between">
                                        <span className="flex-1">
                                          - Color:{' '}
                                          <span
                                            className="ml-2 w-4 h-4 inline-block rounded"
                                            style={{
                                              backgroundColor:
                                                formDataSection234.bottomColor || '#cccccc',
                                            }}
                                          ></span>
                                        </span>
                                        <div className="ml-2">
                                          {tickedOptions.has('bottomColor') &&
                                          animationStep === 'ticking' ? (
                                            <div className="w-5 h-5 bg-green-500 rounded-full flex items-center justify-center animate-bounce">
                                              <FaCheckCircle className="text-white text-xs" />
                                            </div>
                                          ) : animationStep === 'idle' ? (
                                            <div className="w-5 h-5 bg-green-500 rounded-full fle hidden items-center justify-center">
                                              <FaCheckCircle className="text-white text-xs" />
                                            </div>
                                          ) : (
                                            <div className="w-6 h-6 bg-transparent rounded-full flex items-center justify-center">
                                              <img
                                                src={Ai_refresh1}
                                                alt="Loading..."
                                                className="h-5 w-5 "
                                              />
                                            </div>
                                          )}
                                        </div>
                                      </li>
                                    )}
                                  </ul>
                                </div>
                              ))}
                            </div>

                            <div className="md:w-[500px] h-fit overflow-x-hidden gap-5 mb-[2rem]">
                              {formDataSection234.colorFabricInstructions && (
                                <div className="w-fulL h-fit ">
                                  <h3 className="font-medium mb-2">
                                    Color and Fabric Instructions:
                                  </h3>
                                  <p className="text-sm italic flex flex-wrap h-fit text-wrap ">
                                    {formDataSection234.colorFabricInstructions}
                                  </p>
                                </div>
                              )}
                              {formDataSection234.specialInstructions && (
                                <div>
                                  <h3 className="font-medium mb-2">Special Instructions:</h3>
                                  <p className="text-sm italic flex flex-wrap h-fit text-wrap">
                                    {formDataSection234.specialInstructions}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : selectedTab === 'lookbook' ? (
            <div className="flex flex-1 w-full ">
              {(() => {
                switch (selectlookbook) {
                  case 'Explore Designers':
                    return (
                      <MarketplaceExplore
                        portfolios={portfolios}
                        loading={loadingPortfolios}
                        loadingMore={loadingPortfoliosMore}
                        selected={selectedPortfolio}
                        onSelect={(p) => setSelectedPortfolio(p)}
                        onRefresh={() => fetchPortfolios(0, false, searchhTerm, true)}
                        onLoadMore={handleLoadMorePortfolios}
                        onWarmBusiness={warmBusinessProfile}
                        openBusinessUsername={openBusinessUsername}
                        onBusinessOpenChange={setBusinessOpenState}
                        businessReturnSection={businessReturnSection}
                        onBusinessReturnSectionChange={setBusinessReturnRoute}
                        onNavigationVisibilityChange={setMobileChromeVisible}
                        searchTerm={searchhTerm}
                        onSearchChange={(v) => {
                          setSearchhTerm(v);
                          // Invalidate old page results immediately, including during debounce.
                          portfolioRequestSequenceRef.current += 1;
                          setBusinessOpenState(false);
                          clearBusinessReturnSection();

                          if (searchDebounceRef.current) {
                            clearTimeout(searchDebounceRef.current);
                          }
                          searchDebounceRef.current = setTimeout(() => {
                            searchDebounceRef.current = null;
                            fetchPortfolios(0, false, v);
                          }, 280);
                        }}
                        onAskFiza={() => {
                          setBusinessOpenState(false);
                          handleTabChange('studio');
                        }}
                        onOpenCollective={() => {
                          setBusinessOpenState(false);
                          handleTabChange('lookbook');
                          setSelectlookbook('Collective');
                          localStorage.setItem('selectlookbook', 'Collective');
                        }}
                        onReturnToSection={(section) => {
                          setSelectlookbook(section);
                          localStorage.setItem('selectlookbook', section);
                          setMobileNavVisible(true);
                        }}
                        savedScrollTop={fizaScrollStateRef.current.explore}
                        onScrollTopChange={rememberExploreScroll}
                        pageInfo={{
                          currentPage: portfoliosPage,
                          totalPages: portfoliosTotalPages,
                          totalItems: portfolios.length,
                          lastPage: portfoliosLastPage,
                        }}
                      />
                    );
                  case 'Outfits':
                    return (
                      <div>
                        {/* Add your Outfits component or UI here */}
                        <p>Outfits section coming soon...</p>
                      </div>
                    );
                  case 'Collective':
                    return (
                      <Suspense fallback={<DeferredSectionFallback label="Loading Collective…" />}>
                        <Collective
                          data={collectiveItems}
                          loading={loadingCollective}
                          feedError={collectiveFeedError}
                          onLoadMore={handleLoadMoreCollective}
                          onRefresh={() => fetchCollective(0, false)}
                          feedSort={collectiveSort}
                          designFeedReady={
                            collectiveFetchedSortRef.current === collectiveSort &&
                            collectiveFetchedScopeRef.current === collectiveScope
                          }
                          onContentFilterChange={(scope) => {
                            if (scope === collectiveScopeRef.current) {
                              return;
                            }
                            collectiveScopeRef.current = scope;
                            collectiveRequestRef.current++;
                            collectivePagingRef.current = false;
                            collectiveInFlightRef.current = '';
                            collectiveFetchedSortRef.current = null;
                            collectiveFetchedScopeRef.current = null;
                            setCollectiveItems([]);
                            setCollectivePage(0);
                            setCollectiveLastPage(false);
                            setLoadingCollective(scope !== null);
                            setCollectiveFeedError('');
                            setCollectiveScope(scope);
                          }}
                          onFeedSortChange={(next) => {
                            if (next === collectiveSortRef.current) {
                              return;
                            }
                            // Release the page lock before requesting the new sort.
                            // Any late previous-sort response is now ignored.
                            collectiveSortRef.current = next;
                            collectiveRequestRef.current++;
                            collectivePagingRef.current = false;
                            collectiveInFlightRef.current = '';
                            collectiveFetchedSortRef.current = null;
                            collectiveFetchedScopeRef.current = null;
                            setCollectiveItems([]);
                            setCollectivePage(0);
                            setCollectiveLastPage(false);
                            // Shop and Reviews use their own endpoints. Do not leave
                            // the global design-feed loading flag on during a Shop
                            // Latest/Popular switch (there is no design request).
                            setLoadingCollective(collectiveScopeRef.current !== null);
                            setCollectiveFeedError('');
                            setCollectiveSort(next);
                          }}
                          onOpenDesigner={(username) => {
                            void openBusinessFromSection(username, 'Collective');
                          }}
                          onOpenBusinessCreation={(creation, intent) => {
                            navigateMobile('studio');
                            setStudioMode('business');
                            setFreeDesignToFindBusiness(null);
                            setBusinessCreationIntent(intent);
                            setBusinessCreationToOpen(creation);
                          }}
                          onFindBusinesses={(reference) => {
                            navigateMobile('studio');
                            setStudioMode('business');
                            setBusinessCreationToOpen(null);
                            setFreeDesignToFindBusiness(reference);
                          }}
                          savedScrollTop={fizaScrollStateRef.current.collective}
                          onScrollTopChange={rememberCollectiveScroll}
                          pageInfo={{
                            currentPage: collectivePage,
                            totalPages: collectiveTotalPages,
                            lastPage: collectiveLastPage,
                            totalItems: collectiveItems.length,
                          }}
                        />
                      </Suspense>
                    );

                  case 'My Designs':
                    return (
                      <div>
                        {/* Add your My Designs component or UI here */}
                        <p>My Designs section coming soon...</p>
                      </div>
                    );
                  case 'Favorites':
                    return (
                      <Suspense fallback={<DeferredSectionFallback label="Loading Saved…" />}>
                        <Favourites
                          key={currentCartOwner()}
                          data={favouriteItems}
                          loading={loadingFavourites}
                          onLoadMore={handleLoadMoreFavourites}
                          onRefresh={() => fetchFavourites(0, false)}
                          onNavigationVisibilityChange={setMobileChromeVisible}
                          savedScrollTop={fizaScrollStateRef.current.favorites}
                          onScrollTopChange={rememberFavoritesScroll}
                          savedActiveTab={favoritesViewRef.current}
                          onActiveTabChange={rememberFavoritesView}
                          onOpenDesigner={(portfolio) => {
                            void openBusinessFromSection(
                              portfolio.userName,
                              'Favorites',
                              portfolio
                            );
                          }}
                          pageInfo={{
                            currentPage: favouritePage,
                            totalPages: favouriteTotalPages,
                            lastPage: favouriteLastPage,
                            totalItems: favouriteItems.length,
                          }}
                        />
                      </Suspense>
                    );

                  case 'Brought to life':
                    return (
                      <div>
                        {/* Add your Brought to life component or UI here */}
                        <p>Brought to life section coming soon...</p>
                      </div>
                    );
                  case 'Awaiting Artisan':
                    return (
                      <div>
                        {/* Add your Awaiting Artisan component or UI here */}
                        <p>Awaiting Artisan section coming soon...</p>
                      </div>
                    );
                  default:
                    return null;
                }
              })()}
            </div>
          ) : null)}

        {/* Share Modal */}
        {showShareModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[500] px-4">
            {/* White card container */}
            <div className="bg-white rounded-2xl shadow-lg flex flex-col items-center max-w-[430px] w-full px-4 sm:px-6 py-6">
              {/* Title */}
              {/* Title + Close Button */}
              <div className="w-full flex items-center justify-between mb-6">
                <div className="text-left font-medium text-[17px]">Share public link to chat</div>
                <button
                  onClick={() => setShowShareModal(false)}
                  className="text-gray-500 hover:text-gray-700 transition-colors"
                >
                  <FaTimes size={20} />
                </button>
              </div>

              {/* Warning Banner */}
              <div className="w-full rounded-2xl bg-[#d4c5ab] flex items-start px-6 py-4 mb-6">
                <div className="mt-0.5 mr-3 shrink-0">
                  <span className="inline-block w-6 h-6 rounded-full border border-[#00000022] bg-[#fff7ea] flex items-center justify-center">
                    <span className="text-[#62563c] font-bold text-base">i</span>
                  </span>
                </div>
                <div className="text-[14px] leading-snug flex-1">
                  <div className="font-semibold">This image may include personal information</div>
                  <div className="text-[#333] mt-1">
                    Take a moment to check the content before the sharing the link.
                  </div>
                </div>
              </div>

              {/* Privacy Subtext */}
              <div className="text-gray-500 text-[15px] mb-8 text-left w-full leading-snug">
                Anyone with the link can view this design. Avoid personal details: saved generation
                metadata may be accessible.
              </div>

              {/* Create Link Button */}
              <button
                onClick={async () => {
                  setIsGeneratingShareLink(true);
                  const ok = await handleGenerateShareLink();
                  setIsGeneratingShareLink(false);
                  setShowShareModal(false);

                  if (ok) {
                    setShowShareSuccessModal(true);
                  }
                }}
                className="flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-full bg-[#493041] hover:bg-[#2d1b26] text-white text-[14px] font-medium transition disabled:opacity-70 mx-auto"
                disabled={isGeneratingShareLink}
              >
                <LuLink size={20} className="mr-1" />
                {isGeneratingShareLink ? 'Generating...' : 'Create Link'}
              </button>
            </div>
          </div>
        )}
        {showShareSuccessModal && shareLink && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[500] px-4">
            <div className="bg-white rounded-lg p-6 w-full max-w-md mx-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Share Your Design</h3>
                <button
                  onClick={() => setShowShareSuccessModal(false)}
                  className="text-gray-500 hover:text-gray-700 transition-colors"
                >
                  <FaTimes size={20} />
                </button>
              </div>

              {/* Share Link with copy button */}
              <div className="flex items-center border border-gray-300 rounded-md p-2 mb-6">
                <input
                  type="text"
                  readOnly
                  value={shareLink}
                  className="flex-grow border-none focus:outline-none text-gray-700 text-sm px-2 truncate"
                  aria-label="Share link"
                />
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(shareLink);
                    toast.success('Link copied to clipboard!');
                  }}
                  className="ml-2 p-2 rounded bg-[#79539F] hover:bg-[#633a84] text-white transition"
                  title="Copy share link"
                  aria-label="Copy share link"
                >
                  <FaCopy size={18} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => handleShare('whatsapp')}
                  className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <img src={whatapp} alt="WhatsApp" className="h-6 w-6" />
                  <span>WhatsApp</span>
                </button>
                <button
                  onClick={() => handleShare('telegram')}
                  className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <FaTelegramPlane className="h-6 w-6 text-[#79539F]" />
                  <span>Telegram</span>
                </button>
                <button
                  onClick={() => handleShare('email')}
                  className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <FaEnvelope className="h-6 w-6 text-[#79539F]" />
                  <span>Email</span>
                </button>
                <button
                  onClick={() => handleShare('twitter')}
                  className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <FaTwitter className="h-6 w-6 text-[#79539F]" />
                  <span>Twitter</span>
                </button>
                <button
                  onClick={() => handleShare('facebook')}
                  className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <FaFacebookF className="h-6 w-6 text-[#79539F]" />
                  <span>Facebook</span>
                </button>
                <button
                  onClick={() => handleShare('copy')}
                  className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <FaCopy className="h-6 w-6 text-[#79539F]" />
                  <span>Copy Link</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
