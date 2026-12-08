import React, { useState, useEffect } from 'react';
import { resolvePublishedPreviewUrl } from './publicPreviewUrl';
import { canonicalFizaShareLink } from './publicShareLinks';
import { resolvePublicPortfolioCdnUrl } from './publicPortfolioCdn';
import {
  publicBusinessProfileSrc,
  fallbackPublicBusinessProfileImage,
} from './publicBusinessProfileCdn';
import { createPortal } from 'react-dom';
import {
  collectiveDesignMediaHeight,
  collectiveFeedCardWidth,
  collectiveUnavailableMediaHeight,
} from '../../features/commerce/collective/collectiveFeedSizing';
import { motion, AnimatePresence } from 'framer-motion';
import { useSwipeable } from 'react-swipeable';
//import coins from '../../assets/images/coins.png';
import Ai_refresh from '../../assets/icons/Ai_Loader.gif';
import { api } from '../../utils/apiRequest';
import like from '../../assets/icons/lked.png';
import notlike from '../../assets/icons/not-liked.png';
import femalelogo from '../../assets/icons/ai-stylist-female.png';
import malelogo from '../../assets/icons/ai-stylist-male.png';
import life from '../../assets/icons/life.png';
import notfavorite from '../../assets/icons/favorite.png';
import favorite from '../../assets/icons/favoritselected.png';
import TrustedBusinessBadge from '../../features/fiza-business/TrustedBusinessBadge';
import {
  materialPlacementSummary,
  type BusinessStudioCreation,
} from '../../features/studio/business/businessStudioCreation';
import {
  collectiveDesignRoute,
  type FreeDesignReference,
} from '../../features/studio/business/collectiveDesignRouting';
import { isTrustedBusiness } from '../../features/fiza-business/trustedBusiness';
import { isImageReady, markImageReady, warmImages } from '../../features/fiza-data/imagePreload';
import GlassMediaLoader from '../../features/fiza-media/GlassMediaLoader';
import CollectiveCommentsSheet from '../../features/commerce/collective/CollectiveCommentsSheet';
import CollectivePostFooter, {
  CollectivePostSocialActions,
} from '../../features/commerce/collective/CollectivePostFooter';
import PublicCommerceReviews from '../../features/commerce/reviews/PublicCommerceReviews';
import { usePublicBusinessStudioService } from '../../features/studio/business/usePublicBusinessStudioService';
import what from '../../assets/icons/whatt.png';
import vec from '../../assets/icons/vec.png';

export interface CollectiveItem {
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
  /** Source from public Fiza feed: FREE, BUSINESS, UNKNOWN. */
  designSource?: string | null;
  coinUsed?: number;
  addedToFav?: boolean;
  favCount?: number;
  originId?: number;
  /** Permanent Darzee catalog post fields returned by the feed backend. */
  postKind?: 'CATALOG_PRODUCT' | 'CATALOG_SERVICE' | string;
  catalogItemId?: number | null;
  catalogName?: string | null;
  catalogPrice?: number | null;
  catalogCurrency?: string | null;
  commentsCount?: number;
  dressInfo?: {
    selectedOutfit?: string;
    selectedSubOutfit?: string | string[];
    subOutfit?: string | string[];
    gender?: string | null;
  };
  userInfo?: {
    fullName?: string | null;
    profilePicture?: string | null;
    profilePictureCdnUrl?: string | null;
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

interface CollectiveCardProps {
  item: CollectiveItem;
  priority?: boolean;
  revealMedia?: boolean;
  onOpenDesigner?: (username: string) => void;
  onOpenBusinessCreation?: (creation: BusinessStudioCreation, intent: 'shop' | 'customize') => void;
  onFindBusinesses?: (reference: FreeDesignReference) => void;
}

const formatTimeline = (createdAt: string, platForm: any): string => {
  const createdDate = new Date(createdAt);
  const now = new Date();
  const diffMs = now.getTime() - createdDate.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  const label = platForm === 'DARZEE' ? 'Brought to Life' : 'Prompt Created';

  if (diffHours < 1) {
    return `${label} - just now`;
  }

  if (diffDays < 1) {
    return `${label} - ${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  }

  if (diffDays < 30) {
    return `${label} - ${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
  }

  const diffMonths = Math.floor(diffDays / 30);

  return `${label} - ${diffMonths} month${diffMonths !== 1 ? 's' : ''} ago`;
};

const CollectiveCard: React.FC<CollectiveCardProps> = ({
  item,
  priority = false,
  revealMedia = true,
  onOpenDesigner,
  onOpenBusinessCreation,
  onFindBusinesses,
}) => {
  const outfitName = item.dressInfo?.selectedOutfit
    ? item.dressInfo.selectedOutfit.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
    : 'Outfit';

  const designerName = item.userInfo?.fullName?.trim()
    ? item.userInfo.fullName.trim()
    : 'Unknown Designer';
  const designRoute = collectiveDesignRoute(item);
  const businessCreation = designRoute.kind === 'business' ? designRoute.creation : null;
  const freeReference = designRoute.kind === 'free' ? designRoute.reference : null;
  const trustedBusiness =
    Boolean(item.portfolioUserName || item.platForm === 'DARZEE') &&
    isTrustedBusiness(item.userInfo, item);

  const getProfilePic = () => {
    const profilePic = item.userInfo?.profilePicture?.trim();
    const userGender = item.dressInfo?.gender?.toLowerCase() || '';

    if (profilePic) {
      return item.platForm === 'DARZEE'
        ? publicBusinessProfileSrc(item.userInfo?.profilePictureCdnUrl, profilePic)
        : profilePic;
    }

    if (userGender === 'female') {
      return femalelogo;
    }

    if (userGender === 'male') {
      return malelogo;
    }

    // fallback if gender unknown
    return malelogo;
  };

  const [liked, setLiked] = useState(item.likeByCurrentUser);
  const [likeCount, setLikeCount] = useState(item.likeCount ?? 0);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const lastMediaSwipeAt = React.useRef(0);
  const [failedPreviewKey, setFailedPreviewKey] = useState('');
  const [failedPortfolioCdnKey, setFailedPortfolioCdnKey] = useState('');
  // docs/fiza-public-preview-frontend-pass-a.md: only backend-authorized
  // published previews can replace a Collective image, never private Studio media.
  const apiBase = process.env.REACT_APP_BASE_API_URL || '';
  const previewKey = `${item.id}:${currentImageIndex}`;
  const thumbnailUrl = resolvePublishedPreviewUrl(item.thumbnailUrls?.[currentImageIndex], apiBase);
  const displayUrl = resolvePublishedPreviewUrl(item.displayUrls?.[currentImageIndex], apiBase);
  // Public Darzee portfolio objects use the existing CDN. Private/signed S3 URLs stay unchanged.
  const originalMediaUrl = item.images[currentImageIndex] || '';
  const publicPortfolioUrl = resolvePublicPortfolioCdnUrl(originalMediaUrl);
  // A published optimized preview can fail independently of the public
  // portfolio CDN. Retry the known public CloudFront object before original S3.
  // Never synthesize a CDN URL for private or signed media.
  const usePublishedPreview =
    failedPreviewKey !== previewKey && Boolean(thumbnailUrl || displayUrl);
  const usePortfolioCdn =
    !usePublishedPreview && failedPortfolioCdnKey !== previewKey && Boolean(publicPortfolioUrl);
  const currentMediaUrl =
    (usePublishedPreview
      ? thumbnailUrl || displayUrl
      : usePortfolioCdn
        ? publicPortfolioUrl
        : originalMediaUrl) || '';
  const previewSrcSet =
    usePublishedPreview && thumbnailUrl && displayUrl
      ? `${thumbnailUrl} 480w, ${displayUrl} 960w`
      : undefined;
  const [mediaLoaded, setMediaLoaded] = useState(() => isImageReady(currentMediaUrl));
  const [mediaFailed, setMediaFailed] = useState(false);
  const [favorited, setFavorited] = useState(item.addedToFav ?? false);
  const [favCount, setFavCount] = useState(item.favCount ?? 0);
  const [whatsAppLoading, setWhatsAppLoading] = useState(false);
  const [showMobileDetails, setShowMobileDetails] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const mediaRef = React.useRef<HTMLDivElement | null>(null);
  const [nearViewport, setNearViewport] = useState(priority);
  // The saved design contains a merchant/service pointer, not proof that the
  // merchant still sells it. Only the public service read can unlock rating
  // and a price preview; checkout still revalidates the current configuration.
  const linkedService = usePublicBusinessStudioService(
    businessCreation?.username,
    businessCreation?.serviceId,
    nearViewport && Boolean(businessCreation)
  );

  const serverLikedRef = React.useRef(item.likeByCurrentUser);
  const desiredLikedRef = React.useRef(item.likeByCurrentUser);
  const likeSyncingRef = React.useRef(false);
  const serverFavoritedRef = React.useRef(item.addedToFav ?? false);
  const desiredFavoritedRef = React.useRef(item.addedToFav ?? false);
  const favoriteSyncingRef = React.useRef(false);
  const collectiveShareLinkRef = React.useRef('');

  const totalImages = item.images.length;

  useEffect(() => {
    setMediaLoaded(isImageReady(currentMediaUrl));
    setMediaFailed(false);
  }, [currentMediaUrl, revealMedia]);

  useEffect(() => {
    if (priority || nearViewport) {
      return;
    }

    const target = mediaRef.current;
    const root = document.querySelector('[data-collective-scroll="true"]');

    if (!target || !('IntersectionObserver' in window)) {
      setNearViewport(true);

      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      {
        root,
        rootMargin: '320px 0px',
      }
    );

    observer.observe(target);

    return () => observer.disconnect();
  }, [nearViewport, priority]);

  useEffect(() => {
    if (!nearViewport || totalImages < 2) {
      return;
    }

    const nextIndex = currentImageIndex + 1;
    const nextUrl =
      resolvePublishedPreviewUrl(item.thumbnailUrls?.[nextIndex], apiBase) ||
      resolvePublishedPreviewUrl(item.displayUrls?.[nextIndex], apiBase) ||
      item.images[nextIndex];

    if (!nextUrl) {
      return;
    }

    return warmImages([nextUrl], { concurrency: 1 });
  }, [
    apiBase,
    currentImageIndex,
    item.images,
    item.thumbnailUrls,
    item.displayUrls,
    nearViewport,
    totalImages,
  ]);

  const openMobileDetails = () => {
    setShowMobileDetails(true);
  };

  const closeMobileDetails = () => {
    setShowMobileDetails(false);
  };

  const getCollectiveShareLink = async () => {
    if (collectiveShareLinkRef.current) {
      return collectiveShareLinkRef.current;
    }

    const body = {
      imageId: item.id,
      parameters: ['collective'],
    };

    const data = await api.postRequest('collective_link_share/generate', body);
    const link = data?.data?.link;

    if (!link) {
      throw new Error('Could not generate the Collective share link.');
    }

    collectiveShareLinkRef.current = canonicalFizaShareLink(String(link));

    return collectiveShareLinkRef.current;
  };

  const handleWhatsAppClick = async (phoneNumber: string) => {
    if (!phoneNumber) {
      alert('WhatsApp number is not available');

      return;
    }

    let waNumber = phoneNumber.trim().replace(/\D/g, '');

    if (waNumber.length === 10 && !waNumber.startsWith('91')) {
      waNumber = '91' + waNumber;
    }

    setWhatsAppLoading(true);

    try {
      const link = await getCollectiveShareLink();
      const message = `I want to know more about this:\n\n${link}`;
      const whatsappUrl = `https://wa.me/${waNumber}?text=${encodeURIComponent(message)}`;

      window.open(whatsappUrl, '_blank');
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error opening business WhatsApp:', error);
    } finally {
      setWhatsAppLoading(false);
    }
  };

  const handleeWhatsAppClick = async () => {
    setWhatsAppLoading(true);

    try {
      const link = await getCollectiveShareLink();
      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(link)}`;

      window.open(whatsappUrl, '_blank');
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error('Error generating WhatsApp link:', error);
    } finally {
      setWhatsAppLoading(false);
    }
  };

  useEffect(() => {
    serverLikedRef.current = item.likeByCurrentUser;
    desiredLikedRef.current = item.likeByCurrentUser;
    setLiked(item.likeByCurrentUser);
    setLikeCount(item.likeCount ?? 0);
  }, [item.likeByCurrentUser, item.likeCount]);

  useEffect(() => {
    serverFavoritedRef.current = item.addedToFav ?? false;
    desiredFavoritedRef.current = item.addedToFav ?? false;
    setFavorited(item.addedToFav ?? false);
    setFavCount(item.favCount ?? 0);
  }, [item.addedToFav, item.favCount]);

  const syncFavoriteState = async () => {
    if (favoriteSyncingRef.current) {
      return;
    }

    favoriteSyncingRef.current = true;

    try {
      while (serverFavoritedRef.current !== desiredFavoritedRef.current) {
        const target = desiredFavoritedRef.current;
        const endpoint = target
          ? `fiza/collective/add_to_fav?elementId=${item.id}`
          : `fiza/collective/remove_from_fav?elementId=${item.id}`;

        const res = await api.putRequest(endpoint);

        if (!res?.status) {
          if (desiredFavoritedRef.current === target) {
            desiredFavoritedRef.current = serverFavoritedRef.current;
            setFavorited(serverFavoritedRef.current);
            setFavCount((prev) => Math.max(prev + (serverFavoritedRef.current ? 1 : -1), 0));
          }

          break;
        }

        serverFavoritedRef.current = target;
        window.dispatchEvent(
          new CustomEvent('fiza:favorites-changed', {
            detail: { kind: 'post', id: item.id, saved: target },
          })
        );
      }
    } catch (err) {
      desiredFavoritedRef.current = serverFavoritedRef.current;
      setFavorited(serverFavoritedRef.current);
      setFavCount((prev) => Math.max(prev + (serverFavoritedRef.current ? 1 : -1), 0));
      // eslint-disable-next-line no-console
      console.error('Error toggling favorite', err);
    } finally {
      favoriteSyncingRef.current = false;

      if (serverFavoritedRef.current !== desiredFavoritedRef.current) {
        void syncFavoriteState();
      }
    }
  };

  // docs/fiza-saved-hub-redesign-qa-v1.md: sync only after confirmed API success.
  const handleFavoriteToggle = () => {
    const next = !favorited;

    desiredFavoritedRef.current = next;
    setFavorited(next);
    setFavCount((prev) => Math.max(prev + (next ? 1 : -1), 0));
    void syncFavoriteState();
  };

  const syncLikeState = async () => {
    if (likeSyncingRef.current) {
      return;
    }

    likeSyncingRef.current = true;

    try {
      while (serverLikedRef.current !== desiredLikedRef.current) {
        const target = desiredLikedRef.current;
        const endpoint = target
          ? `fiza/collective/like_feed?elementId=${item.id}`
          : `fiza/collective/unlike_feed?elementId=${item.id}`;

        const res = await api.putRequest(endpoint);

        if (!res?.status) {
          if (desiredLikedRef.current === target) {
            desiredLikedRef.current = serverLikedRef.current;
            setLiked(serverLikedRef.current);
            setLikeCount((prev) => Math.max(prev + (serverLikedRef.current ? 1 : -1), 0));
          }

          break;
        }

        serverLikedRef.current = target;
      }
    } catch (err) {
      desiredLikedRef.current = serverLikedRef.current;
      setLiked(serverLikedRef.current);
      setLikeCount((prev) => Math.max(prev + (serverLikedRef.current ? 1 : -1), 0));
      // eslint-disable-next-line no-console
      console.error('Error toggling like', err);
    } finally {
      likeSyncingRef.current = false;

      if (serverLikedRef.current !== desiredLikedRef.current) {
        void syncLikeState();
      }
    }
  };

  const handleLikeToggle = () => {
    const next = !liked;

    desiredLikedRef.current = next;
    setLiked(next);
    setLikeCount((prev) => Math.max(prev + (next ? 1 : -1), 0));
    void syncLikeState();
  };

  const handlePrevImage = () => {
    setCurrentImageIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNextImage = () => {
    setCurrentImageIndex((prev) => Math.min(totalImages - 1, prev + 1));
  };

  const mediaSwipeHandlers = useSwipeable({
    onSwipedLeft: ({ absX, absY }) => {
      if (absX > absY * 1.25 && absX >= 50) {
        lastMediaSwipeAt.current = Date.now();
        handleNextImage();
      }
    },
    onSwipedRight: ({ absX, absY }) => {
      if (absX > absY * 1.25 && absX >= 50) {
        lastMediaSwipeAt.current = Date.now();
        handlePrevImage();
      }
    },
    delta: 10,
    preventScrollOnSwipe: false,
    trackMouse: false,
  });
  const { ref: mediaSwipeRef, ...mediaSwipeProps } = mediaSwipeHandlers;

  const setMediaNode = (node: HTMLDivElement | null) => {
    mediaRef.current = node;

    if (typeof mediaSwipeRef === 'function') {
      mediaSwipeRef(node);
    }
  };

  const maxLength = 17;

  const truncateText = (text: string, maxLength: number): string => {
    if (text.length > maxLength) {
      return text.substring(0, maxLength) + '...';
    }

    return text;
  };

  // const navigate = useNavigate();

  const formatAddress = (address?: {
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    state?: string;
    country?: string;
  }) => {
    if (!address) {
      return 'Location Not Available';
    }

    return [address.city, address.state, address.country].filter(Boolean).join(', ');
  };

  const handleOpenDesigner = (username: unknown) => {
    if (!username || !onOpenDesigner) {
      return;
    }

    onOpenDesigner(String(username));
  };

  return (
    <motion.div
      className={`${collectiveFeedCardWidth} relative flex flex-col overflow-hidden border-y border-[#E6DEE9] bg-white p-0 transition-shadow duration-300 md:mt-2 md:rounded-[30px] md:border md:p-5 md:shadow-[0_12px_34px_rgba(31,24,61,0.06)] md:hover:shadow-[0_18px_48px_rgba(31,24,61,0.10)]`}
    >
      {/* Detailed information remains available in the desktop treatment. */}

      {/* Mobile media stays unobstructed; profile and actions live below the image. */}

      {/* Left side */}
      <motion.div className="flex w-full flex-col items-center p-0 md:p-[10px]">
        <div
          ref={setMediaNode}
          onClick={() => {
            // docs/fiza-public-share-navigation-qa-20261118.md: swipes navigate images only.
            if (Date.now() - lastMediaSwipeAt.current > 450) {
              openMobileDetails();
            }
          }}
          className={`relative flex w-full items-center justify-center overflow-hidden bg-[#F8F9FB] md:rounded-[26px] md:border md:border-[#F0EEF7] ${
            currentMediaUrl && !mediaFailed
              ? collectiveDesignMediaHeight
              : collectiveUnavailableMediaHeight
          }`}
          {...(window.innerWidth < 768 ? mediaSwipeProps : {})}
        >
          {/* Slider Controls (Desktop) */}
          {totalImages > 1 && (
            <>
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  handlePrevImage();
                }}
                aria-label="Previous Image"
                className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 text-white bg-black/30 hover:bg-black/50 rounded-full p-2 z-10"
              >
                &#8249;
              </button>
              <button
                onClick={(event) => {
                  event.stopPropagation();
                  handleNextImage();
                }}
                aria-label="Next Image"
                className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 text-white bg-black/30 hover:bg-black/50 rounded-full p-2 z-10"
              >
                &#8250;
              </button>
            </>
          )}

          {nearViewport ? (
            currentMediaUrl && !mediaFailed ? (
              <>
                {(!mediaLoaded || !revealMedia) && <GlassMediaLoader />}
                <img
                  src={currentMediaUrl}
                  srcSet={previewSrcSet}
                  sizes={previewSrcSet ? '(min-width: 768px) 490px, 100vw' : undefined}
                  alt={`${outfitName} - Image ${currentImageIndex + 1}`}
                  loading={priority ? 'eager' : 'lazy'}
                  decoding="async"
                  onLoad={() => {
                    markImageReady(currentMediaUrl);
                    setMediaLoaded(true);
                  }}
                  onError={() => {
                    setMediaLoaded(false);

                    if (usePublishedPreview) {
                      console.warn(
                        '[Fiza CDN] optimized preview failed; trying public portfolio CDN',
                        {
                          postId: item.id,
                          imageIndex: currentImageIndex,
                          hasPortfolioCdn: Boolean(publicPortfolioUrl),
                        }
                      );
                      setFailedPreviewKey(previewKey);
                    } else if (usePortfolioCdn) {
                      console.warn('[Fiza CDN] public portfolio CDN failed; using original', {
                        postId: item.id,
                        imageIndex: currentImageIndex,
                      });
                      setFailedPortfolioCdnKey(previewKey);
                    } else {
                      setMediaFailed(true);
                    }
                  }}
                  className={`block h-full w-full object-contain object-center transition-opacity duration-300 ease-out ${
                    mediaLoaded && revealMedia ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </>
            ) : (
              <div className="grid h-full w-full place-items-center bg-[#F0EDF2] text-xs font-bold text-[#8A808D]">
                Image unavailable
              </div>
            )
          ) : (
            <div className="relative h-full w-full bg-[#F0EDF2]">
              <GlassMediaLoader />
            </div>
          )}
          {/* Mobile Dots Above Image */}
          {totalImages > 1 && (
            <div className="flex justify-center gap-1.5 md:hidden absolute bottom-2.5 left-1/2 -translate-x-1/2 z-30">
              {item.images.map((_, index) => (
                <button
                  key={index}
                  onClick={(event) => {
                    event.stopPropagation();
                    setCurrentImageIndex(index);
                  }}
                  aria-label={`Show image ${index + 1}`}
                  className={`rounded-full shadow-sm ${
                    index === currentImageIndex ? 'w-2 h-2 bg-white' : 'w-1.5 h-1.5 bg-white/60'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        <div className="hidden items-center gap-4 mt-4 text-base sm:text-sm md:text-lg font-semibold text-[#25223A] w-full px-1">
          <span> {truncateText(outfitName, maxLength)}</span>
          <button
            type="button"
            aria-label={liked ? 'Unlike' : 'Like'}
            onClick={handleLikeToggle}
            className="touch-manipulation flex items-center gap-1 text-black focus:outline-none active:scale-[0.9] transition-transform duration-100"
          >
            {liked ? (
              <img src={like} alt="Like Icon" className="h-5 w-auto" />
            ) : (
              <img src={notlike} alt="Unlike Icon" className="h-5 w-auto" />
            )}
            <span className="font-bold hidden md:block">{likeCount}</span>
          </button>
          <button
            type="button"
            aria-label={favorited ? 'Remove from Favorites' : 'Add to Favorites'}
            onClick={handleFavoriteToggle}
            className="touch-manipulation flex items-center gap-1 text-black focus:outline-none active:scale-[0.9] transition-transform duration-100"
          >
            {favorited ? (
              <img src={favorite} alt="Favorited" className="h-5 w-auto" />
            ) : (
              <img src={notfavorite} alt="Not Favorited" className="h-5 w-auto" />
            )}
            <span className="font-medium ">{favCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setCommentsOpen(true)}
            className="text-xs font-bold text-[#5F3055]"
            aria-label="Comments on this post"
          >
            Comments{item.commentsCount ? ` · ${item.commentsCount}` : ''}
          </button>
          <>
            <img
              onClick={handleeWhatsAppClick}
              src={what}
              alt="whatsapp"
              className="h-5 w-auto cursor-pointer "
            />
            <span className="text-sm font-medium">{item.sharedViaWhatsApp}</span>
          </>
        </div>

        <div className="md:flex items-center gap-5 mt-3 hidden ">
          <span
            className={`${
              item.platForm === 'DARZEE'
                ? 'bg-[#ECFDF3] text-[#16804A] border border-[#CDEEDB]'
                : 'bg-[#F0EEFF] text-[#5B5FEC] border border-[#DDD9FF]'
            } text-[10px] font-bold rounded-full flex items-center gap-1 px-2 py-0.5`}
          >
            {item.platForm === 'DARZEE' ? (
              <>
                <img src={life} alt="brought to life" className="h-4" />
                Brought to Life
              </>
            ) : (
              <>
                <img src={Ai_refresh} alt="AI Refresh" className="h-4" />
                AI
              </>
            )}
          </span>
        </div>
      </motion.div>

      {/* Right side (only desktop) */}
      <motion.div
        className="hidden"
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        <div className="flex flex-col gap-6 md:mt-4 rounded-3xl bg-[#FBFAFE] border border-[#ECE9F8] p-5">
          {/* Designer */}
          <div>
            <div className="font-semibold text-[10px] sm:text-[11px] text-gray-500 tracking-wide">
              DESIGNED BY
            </div>
            <div className="flex items-center gap-2 mt-1">
              {/* This whole panel is permanently hidden. Do not load the
                  profile image or trigger an invisible S3 fallback. */}
              <div aria-hidden="true" className="w-9 h-9 rounded-xl bg-[#F0EEFF]" />

              <span className="text-sm text-[#4E46B4] font-semibold cursor-pointer hover:underline">
                {designerName}
              </span>
            </div>
          </div>

          {/* Timeline */}
          <div>
            <div className="font-semibold text-[10px] sm:text-[11px] text-gray-500 tracking-wide">
              TIMELINE
            </div>
            <div className="text-xs sm:text-sm text-gray-700 mt-1 flex items-start gap-2">
              <span className="text-lg leading-none">•</span>
              <span> {formatTimeline(item.createdAt, item.platForm)}</span>
            </div>
          </div>
          {businessCreation && (
            <div className="space-y-3 rounded-2xl border border-[#ECE3EC] bg-white p-3">
              <details>
                <summary className="cursor-pointer text-sm font-bold text-[#5F3055]">
                  Design details · {businessCreation.serviceName}
                </summary>
                <p className="mt-2 text-xs leading-5 text-[#716575]">
                  Created with @{businessCreation.username}.
                  {businessCreation.pieceNames.length > 0
                    ? ` Pieces: ${businessCreation.pieceNames.join(', ')}.`
                    : ''}{' '}
                  The business confirms pricing, options and availability.
                </p>
                {businessCreation.optionLabels.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[#625565]">
                    {businessCreation.optionLabels.map((label, index) => (
                      <li key={index}>{label}</li>
                    ))}
                  </ul>
                )}
                {businessCreation.materials.length > 0 && (
                  <div className="mt-2 border-t border-[#E6DBE7] pt-2">
                    <p className="text-xs font-bold text-[#5F3055]">Saved material choices</p>
                    {businessCreation.materials.map((material, index) => (
                      <p
                        key={`${material.productId}:${index}`}
                        className="mt-1 text-xs text-[#716575]"
                      >
                        {material.productName} · {material.variantLabel || 'Variant not selected'}
                        {' · '}
                        {materialPlacementSummary(material)}
                      </p>
                    ))}
                    <p className="mt-2 text-[11px] text-[#8D7485]">
                      Visual reference only; not merchant-approved or verified stock.
                    </p>
                  </div>
                )}
              </details>
              <button
                type="button"
                onClick={() => onOpenBusinessCreation?.(businessCreation, 'shop')}
                className="w-full rounded-xl bg-[#5F3055] px-3 py-3 text-xs font-extrabold text-white"
              >
                Review design with this business
              </button>
              <button
                type="button"
                onClick={() => onOpenBusinessCreation?.(businessCreation, 'customize')}
                className="w-full rounded-xl border border-[#D4C5D5] px-3 py-3 text-xs font-extrabold text-[#5F3055]"
              >
                Customize this design
              </button>
              <p className="text-[11px] text-[#7A687C]">
                Only @{businessCreation.username} can sell this saved design.
              </p>
            </div>
          )}
          {freeReference && onFindBusinesses && (
            <button
              type="button"
              onClick={() => onFindBusinesses(freeReference)}
              className="rounded-xl bg-[#5F3055] px-4 py-3 text-xs font-bold text-white"
            >
              Find businesses for this design
            </button>
          )}
          {designRoute.kind === 'business-unavailable' && (
            <p role="status" className="rounded-xl bg-[#FFF6F5] p-3 text-xs text-[#925750]">
              Original business details are unavailable. This design cannot be moved to a different
              business.
            </p>
          )}
          {designRoute.kind === 'unknown' && item.platForm !== 'DARZEE' && (
            <p role="status" className="text-xs text-[#867589]">
              Fiza is verifying this design's origin before offering business actions.
            </p>
          )}
        </div>
      </motion.div>

      {/* Render the mobile sheet outside the card's motion/overflow stacking context.
          A single backdrop avoids the one-frame brightness flash seen on Android Chrome. */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {showMobileDetails && (
              <motion.div
                className="fixed inset-0 z-[120] flex items-end bg-black/35 md:items-stretch md:justify-end"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                onClick={closeMobileDetails}
              >
                <motion.div
                  className="w-full max-h-[78dvh] overflow-y-auto rounded-t-[28px] bg-white px-5 pt-4 pb-8 shadow-2xl md:h-full md:max-h-full md:max-w-[440px] md:rounded-none"
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ duration: 0.2, ease: 'easeOut' }}
                  onClick={(event) => event.stopPropagation()}
                >
                  <div className="w-10 h-1 rounded-full bg-[#D8D1DA] mx-auto mb-4" />
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="text-xl font-extrabold text-[#18111C]">{outfitName}</h2>
                      <div className="flex items-center gap-2 mt-2">
                        <img
                          src={getProfilePic()}
                          onError={(event) => {
                            if (item.platForm === 'DARZEE') {
                              fallbackPublicBusinessProfileImage(
                                event.currentTarget,
                                item.userInfo?.profilePictureCdnUrl,
                                item.userInfo?.profilePicture
                              );
                            }
                          }}
                          alt=""
                          className="w-7 h-7 rounded-full object-cover"
                        />
                        <span className="text-sm font-bold text-[#5F3055] truncate">
                          {designerName}
                        </span>
                        {trustedBusiness && <TrustedBusinessBadge size={16} />}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={closeMobileDetails}
                      aria-label="Close"
                      className="w-10 h-10 rounded-full bg-[#F5F2F6] text-xl font-bold"
                    >
                      ×
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-5">
                    <button
                      type="button"
                      onClick={handleLikeToggle}
                      className="rounded-2xl border border-[#E8E2EA] py-3 font-bold text-sm flex items-center justify-center gap-2"
                    >
                      <img src={liked ? like : notlike} alt="" className="h-5" /> {likeCount}
                    </button>
                    <button
                      type="button"
                      onClick={handleFavoriteToggle}
                      className="rounded-2xl border border-[#E8E2EA] py-3 font-bold text-sm flex items-center justify-center gap-2"
                    >
                      <img src={favorited ? favorite : notfavorite} alt="" className="h-5" />{' '}
                      {favCount}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCommentsOpen(true)}
                      className="rounded-2xl border border-[#E8E2EA] py-3 font-bold text-sm"
                    >
                      Comments
                    </button>
                    <button
                      type="button"
                      onClick={handleeWhatsAppClick}
                      className="rounded-2xl border border-[#E8E2EA] py-3 font-bold text-sm flex items-center justify-center gap-2"
                    >
                      <img src={what} alt="" className="h-5" /> Share
                    </button>
                  </div>

                  <div className="mt-5 rounded-2xl bg-[#F8F9FB] border border-[#ECE9F0] p-4">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#8A808D]">
                      Details
                    </p>
                    <p className="mt-2 text-sm text-[#4F4651]">
                      {formatTimeline(item.createdAt, item.platForm)}
                    </p>
                    <p className="mt-1 text-sm text-[#4F4651]">{formatAddress(item.address)}</p>
                  </div>

                  {businessCreation && (
                    <div className="mt-4 space-y-3">
                      {linkedService && (
                        <section className="rounded-2xl border border-[#E7DFEA] bg-white p-3">
                          <h3 className="text-xs font-extrabold text-[#5F3055]">
                            Merchant service
                          </h3>
                          <p className="mt-1 text-xs text-[#6E6375]">
                            {linkedService.priceRangeLabel
                              ? `Catalog range: ${linkedService.priceRangeLabel}`
                              : linkedService.priceLabel
                                ? `Catalog price: ${linkedService.priceLabel}`
                                : 'Price confirmed during configuration'}
                            {' · '}Final price may change with selected options and materials.
                          </p>
                          <div className="mt-2">
                            <PublicCommerceReviews
                              username={businessCreation.username}
                              type="service"
                              itemId={businessCreation.serviceId}
                              compact
                              allowLocalSampleToggle={false}
                            />
                          </div>
                        </section>
                      )}
                      <details className="rounded-2xl border border-[#ECE3EC] bg-[#FAF7FA] p-3">
                        <summary className="cursor-pointer text-sm font-bold text-[#5F3055]">
                          Design details · {businessCreation.serviceName}
                        </summary>
                        <p className="mt-2 text-xs text-[#6B5F6E]">
                          Originally designed with @{businessCreation.username}.
                          {businessCreation.pieceNames.length > 0
                            ? ` Pieces: ${businessCreation.pieceNames.join(', ')}.`
                            : ''}{' '}
                          Real options and final pricing must be reviewed with the business.
                          Customer measurements and private instructions are not public.
                        </p>
                        {businessCreation.optionLabels.length > 0 && (
                          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#625565]">
                            {businessCreation.optionLabels.map((label, index) => (
                              <li key={index}>{label}</li>
                            ))}
                          </ul>
                        )}
                        {businessCreation.materials.length > 0 && (
                          <div className="mt-3 border-t border-[#E6DBE7] pt-2">
                            <p className="text-xs font-bold text-[#5F3055]">
                              Catalog items chosen by the creator
                            </p>
                            <div className="mt-2 space-y-2">
                              {businessCreation.materials.map((material, index) => (
                                <div key={`${material.productId}:${index}`} className="text-xs">
                                  <p className="font-semibold">{material.productName}</p>
                                  <p className="text-[#716575]">
                                    {material.variantLabel || 'Variant not selected'}
                                    {' · '}
                                    {materialPlacementSummary(material)}
                                    {material.mode === 'order'
                                      ? ` · Quantity ${material.quantity}`
                                      : ' · Visual reference'}
                                  </p>
                                </div>
                              ))}
                            </div>
                            <p className="mt-2 text-[11px] text-[#8D7485]">
                              This is a saved design recipe, not merchant approval or verified
                              stock. Material changes require customizing a new version. This image
                              is not an approved merchant listing.
                            </p>
                          </div>
                        )}
                      </details>
                      <button
                        type="button"
                        onClick={() => {
                          closeMobileDetails();
                          onOpenBusinessCreation?.(businessCreation, 'shop');
                        }}
                        className="w-full rounded-2xl bg-[#5F3055] px-4 py-3 text-sm font-extrabold text-white"
                      >
                        Review design with this business
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          closeMobileDetails();
                          onOpenBusinessCreation?.(businessCreation, 'customize');
                        }}
                        className="w-full rounded-2xl border border-[#D4C5D5] px-4 py-3 text-sm font-extrabold text-[#5F3055]"
                      >
                        Customize this design
                      </button>
                      <p className="rounded-xl bg-[#F6F0F6] px-3 py-2 text-xs text-[#6A5570]">
                        This design can only be bought from @{businessCreation.username}. For a
                        different business, start a new design independently.
                      </p>
                    </div>
                  )}
                  {freeReference && onFindBusinesses && (
                    <button
                      type="button"
                      onClick={() => {
                        closeMobileDetails();
                        onFindBusinesses(freeReference);
                      }}
                      className="mt-4 w-full rounded-2xl bg-[#5F3055] px-4 py-3 text-sm font-bold text-white"
                    >
                      Find businesses for this design
                    </button>
                  )}
                  {designRoute.kind === 'business-unavailable' && (
                    <p
                      role="status"
                      className="mt-4 rounded-xl bg-[#FFF6F5] p-3 text-xs text-[#8F5954]"
                    >
                      This design belongs to its original business, but the public business details
                      are not available yet. Shopping with another business is not permitted.
                    </p>
                  )}
                  {designRoute.kind === 'unknown' && item.platForm !== 'DARZEE' && (
                    <p
                      role="status"
                      className="mt-4 rounded-xl bg-[#F7F3F7] p-3 text-xs text-[#716378]"
                    >
                      Fiza is verifying whether this design was created freely or with a business.
                      Business search is unavailable until verified.
                    </p>
                  )}

                  {item.platForm === 'DARZEE' && (
                    <div className="grid grid-cols-2 gap-3 mt-4">
                      <button
                        type="button"
                        onClick={() => handleOpenDesigner(item?.portfolioUserName)}
                        className="rounded-2xl bg-[#F5EEF6] text-[#5F3055] py-3 font-extrabold"
                      >
                        View business
                      </button>
                      <button
                        type="button"
                        onClick={() => handleWhatsAppClick(item.socialMedia?.whatsapp || '')}
                        className="rounded-2xl bg-[#238C5A] text-white py-3 font-extrabold"
                      >
                        WhatsApp
                      </button>
                    </div>
                  )}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      {/* Shared feed footer: social actions never compete with commerce buttons. */}
      <CollectivePostFooter
        title={outfitName}
        creatorName={designerName}
        creatorAvatarUrl={getProfilePic()}
        creatorType={item.platForm === 'DARZEE' ? 'Brought to Life' : 'AI'}
        onCreatorClick={
          item.platForm === 'DARZEE' && item.portfolioUserName && onOpenDesigner
            ? () => handleOpenDesigner(item.portfolioUserName)
            : undefined
        }
        socialActions={
          <CollectivePostSocialActions
            liked={liked}
            saved={favorited}
            likeCount={likeCount}
            savedCount={favCount}
            commentsCount={item.commentsCount}
            shareCount={item.sharedViaWhatsApp}
            onComments={() => setCommentsOpen(true)}
            onShare={handleeWhatsAppClick}
            onLike={handleLikeToggle}
            onSave={handleFavoriteToggle}
            shareDisabled={whatsAppLoading}
          />
        }
        reviews={
          businessCreation && linkedService ? (
            <PublicCommerceReviews
              username={businessCreation.username}
              type="service"
              itemId={businessCreation.serviceId}
              compact
              allowLocalSampleToggle={false}
            />
          ) : undefined
        }
        commerce={
          businessCreation
            ? {
                description: linkedService?.priceLabel
                  ? `Catalog: ${linkedService.priceLabel} · @${businessCreation.username} · ${businessCreation.serviceName}`
                  : `Created with @${businessCreation.username} · ${businessCreation.serviceName}`,
                actionLabel: 'View options',
                onAction: openMobileDetails,
              }
            : freeReference && onFindBusinesses
              ? {
                  description: 'Find a business to make this design',
                  actionLabel: 'Find businesses',
                  onAction: () => onFindBusinesses(freeReference),
                }
              : undefined
        }
      />
      {commentsOpen &&
        createPortal(
          <CollectiveCommentsSheet postId={item.id} onClose={() => setCommentsOpen(false)} />,
          document.body
        )}
    </motion.div>
  );
};

export default React.memo(CollectiveCard);
