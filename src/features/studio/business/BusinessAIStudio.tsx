import {
  publicProductPrecision,
  publicVariantStock,
} from '../../commerce/cart/createFizaCartDraft';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FaCheckCircle,
  FaCoins,
  FaHistory,
  FaImage,
  FaMagic,
  FaSearch,
  FaShoppingBag,
} from 'react-icons/fa';

import { api } from '../../../utils/apiRequest';
import { commerceApiPaths } from '../../commerce/api/paths';
import { getPublicCommerce } from '../../commerce/api/publicCommerceRead';
import {
  resolveCommerceBusiness,
  type CommerceBusinessResolution,
} from '../../commerce/business/resolveCommerceBusiness';
import { normalizeCommerceCatalogResponse } from '../../commerce/catalog/normalizeCatalogResponse';
import { normalizeCustomerCommerceDetail } from '../../commerce/item/normalizeCustomerCommerceDetail';
import { normalizePieceConfig, type PieceConfig } from '../../commerce/item/normalizePieceConfig';
import { catalogPriceLabel } from '../../commerce/pricing/catalogPrice';
import { merchantMoney } from '../../commerce/pricing/businessCurrency';
import StudioAutoTextarea from './StudioAutoTextarea';
import BusinessDiscovery from './BusinessDiscovery';
import StudioDiscoveryInspiration, {
  type StudioInspirationChoice,
} from './StudioDiscoveryInspiration';
import type { DiscoveryBusiness, DiscoveryService } from './studioDiscovery';
import { findPublicStudioBusinesses, resolveBusinessChoice } from './studioBusinessSearch';
import type { FreeDesignReference } from './collectiveDesignRouting';
import { buildBusinessStudioImageRequest } from './buildBusinessStudioImageRequest';
import {
  studioSubjectIsWearable,
  studioVisualContext,
  type StudioVisualMode,
} from './studioGenerationContext';
import {
  defaultViewRequests,
  readStudioExtraViews,
  readStudioViewGroups,
  selectStudioViewVersion,
  syncStudioViewsFromBackend,
  selectedPublicViewIds,
  type ViewRequest,
} from './studioGeneratedViews';
import type { DesignView, ViewGenerationProgress } from './StudioDesignGallery';
import type { StudioViewGroup } from './studioViewVersionModel';
import { useFizaCart } from '../../commerce/cart/FizaCartContext';
import FizaAiApprovalPanel from '../../commerce/aiApprovals/FizaAiApprovalPanel';
import {
  FIZA_AI_APPROVAL_ENABLED,
  listAiApprovals,
  matchingStudioApproval,
  reviewedMerchantQuote,
  submittedCustomerQuote,
  type CustomerAiApproval,
} from '../../commerce/aiApprovals/customerAiApprovalApi';
import type { StudioApprovalDraft } from '../../commerce/aiApprovals/customerAiApprovalApi';
import { readFizaCheckoutOwner } from '../../commerce/checkout/checkoutOwner';
import { buildReadyMaterialCartDrafts } from './studioCartMaterials';
import {
  revalidateCollectiveOptions,
  collectiveMaterialReviewStatus,
} from './collectiveDesignSafety';
import StudioGenerationLoading from './StudioGenerationLoading';
import { saveStudioPublicGallery } from './studioPublicGallery';
import StudioDesignGallery from './StudioDesignGallery';
import StudioViewGenerationDialog from './StudioViewGenerationDialog';
import {
  eligibleMainViewSource,
  canRestoreFromAuthenticatedHistory,
  resolveAuthenticatedMainRoot,
} from './studioViewEligibility';
import {
  studioOptionCharges,
  studioOptionValuePrice,
  studioOptionUnitPrice,
} from './studioOptionPricing';
import FizaCommerceItemSheet from '../../commerce/item/FizaCommerceItemSheet';
import BulkImageUploadField from '../../../components/FormComponents/BulkImageUploadField';
import type { BusinessStudioCreation } from './businessStudioCreation';
import {
  materialPieceIds,
  materialReadyForReview,
  merchantProductUnit,
  productUnitPriceLabel,
  normalizeMaterialChoice,
  selectedSellableVariant,
  sellableVariants,
  studioApprovalMaterial,
  variantDescription,
} from './studioMaterials';
import {
  businessDesignFingerprint,
  readBusinessDesign,
  readBusinessDesignVersions,
  saveBusinessDesign,
  updateBusinessDesignPublication,
  type SavedBusinessDesign,
  type StudioMaterialChoice,
} from './studioDesignSession';

import StudioVariantPicker, { studioVariantPhoto } from './StudioVariantPicker';

import { useStudioMaterialSearch } from './useStudioMaterialSearch';

type CatalogItem = Record<string, any> & { type: 'product' | 'service' };
type Piece = { id: string; name: string; imageUrl: string };
type Choice = { group: any; index: number; piece: Piece };
type StudioMaterialSelection = StudioMaterialChoice & { product: CatalogItem };
type BusinessStudioStep = 1 | 2 | 3 | 4 | 5;
const STEP_TITLES = [
  'Business & service',
  'Customize',
  'Materials (optional)',
  'Review & generate',
  'Your creation',
];
export type BusinessDesign = {
  username: string;
  boutiqueId: number | null;
  serviceId: number;
  serviceName: string;
  serviceCategory?: string;
  selectedOptions: Record<string, string | number | string[]>;
  optionDescriptions: string[];
  referenceProducts: Array<{
    id: number;
    name: string;
    imageUrl: string;
    pieceId: string | null;
    pieceIds?: string[];
    pieceNames?: string[];
    variantId?: number | null;
    variantLabel?: string;
    quantity?: number;
  }>;
  orderProducts: Array<{
    id: number;
    name: string;
    imageUrl: string;
    pieceId: string | null;
    pieceIds?: string[];
    pieceNames?: string[];
    variantId?: number | null;
    variantLabel?: string;
    quantity?: number;
  }>;
  pieceReferences?: Array<{ pieceId: string; pieceName: string; imageUrl: string }>;
  pieceNames?: string[];
  publicOptions?: Record<string, string | string[]>;
  publicOptionLabels?: string[];
  instructions: string;
  pieceInstructions?: Record<string, string>;
  /** Private generation choices, never placed in the public Collective recipe. */
  visualMode?: StudioVisualMode;
  useVisualMeasurements?: boolean;
  visualMeasurements?: Array<{ piece?: string; label: string; value: string; unit?: string }>;
  /** Visual reference from a confirmed free Fiza creation, not merchant-owned. */
  originalFreeImageUrl?: string;
};

type Props = {
  onCreateFreely: () => void;
  onGenerate: (design: BusinessDesign) => Promise<{
    imageUrl: string;
    versionId?: number;
  }>;
  onCollectiveUpdated?: () => void;
  onGenerateView: (
    parentId: number,
    data: unknown,
    mainImage: string,
    request: ViewRequest
  ) => Promise<DesignView>;
  onShareCreation: (
    imageVersionId: number,
    designName: string,
    selectedImageVersionIds: number[]
  ) => void;
  onCreationPublicationChanged?: (versionId: number, collective: boolean) => void;
  onResultVisibilityChange?: (visible: boolean) => void;
  onWorkspaceChange?: (active: boolean) => void;
  onOpenVersionHistory?: () => void;
  onApprovalBusinessChange?: (business: { username: string; name: string } | null) => void;
  initialCreation?: BusinessStudioCreation | null;
  initialHistoryFocus?: { viewKey: string; imageId: string } | null;
  initialCreationIntent?: 'shop' | 'customize';
  initialFreeReference?: FreeDesignReference | null;
  visualProfile?: Record<string, any>;
  generationCredits: number;
  generatingCost: number;
};

function nameOf(item: any) {
  return String(item?.display_name || item?.outfit_name || item?.name || 'Untitled item');
}
function photoOf(item: any) {
  return String(
    item?.image_url || item?.icon_url || item?.imageUrl || item?.image_urls?.[0] || ''
  ).trim();
}
function groupId(group: any, i: number) {
  return String(group?.id || group?.key || group?.name || group?.label || i);
}
function groupType(group: any) {
  const type = String(group?.type || group?.inputType || '').toUpperCase();

  if (type.includes('MULTI_LINE') || type === 'TEXT') {
    return 'text';
  }

  if (type.includes('COUNTER') || type.includes('INPUT_NUMBER')) {
    return 'counter';
  }

  if (type.includes('MULTI_SELECT')) {
    return 'multi';
  }

  return 'single';
}
function valuesOf(group: any) {
  return Array.isArray(group?.values) ? group.values : [];
}
function valueId(value: any, index: number) {
  return String(
    value?.ref_id ??
      value?.refId ??
      value?.id ??
      value?.value ??
      value?.field_label ??
      value?.fieldLabel ??
      value?.label ??
      index
  );
}
function valueName(value: any, index: number) {
  return String(
    value?.field_label ??
      value?.fieldLabel ??
      value?.name ??
      value?.label ??
      value?.value ??
      `Choice ${index + 1}`
  );
}

export default function BusinessAIStudio({
  onCreateFreely,
  onGenerate,
  onGenerateView,
  onShareCreation,
  onCollectiveUpdated,
  onCreationPublicationChanged,
  onResultVisibilityChange,
  onWorkspaceChange,
  onOpenVersionHistory,
  onApprovalBusinessChange,
  initialCreation,
  initialHistoryFocus,
  initialCreationIntent = 'shop',
  initialFreeReference,
  generationCredits,
  generatingCost,
  visualProfile,
}: Props) {
  const { items: cartItems } = useFizaCart();
  const [usernameInput, setUsernameInput] = useState('');
  const [businessMatches, setBusinessMatches] = useState<DiscoveryBusiness[]>([]);
  const [businessSearchPending, setBusinessSearchPending] = useState(false);
  const [businessSearchMessage, setBusinessSearchMessage] = useState('');
  const [businessHasMoreMatches, setBusinessHasMoreMatches] = useState(false);
  const [username, setUsername] = useState('');
  const [business, setBusiness] = useState<CommerceBusinessResolution | null>(null);
  const [businessName, setBusinessName] = useState('');
  const [services, setServices] = useState<CatalogItem[]>([]);
  const [products, setProducts] = useState<CatalogItem[]>([]);
  const [catalogPage, setCatalogPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [emptyProductCatalog, setEmptyProductCatalog] = useState(false);
  const [selectedService, setSelectedService] = useState<any | null>(null);
  const [config, setConfig] = useState<Record<string, PieceConfig>>({});
  const [options, setOptions] = useState<Record<string, string | number | string[]>>({});
  const [chosenMaterials, setChosenMaterials] = useState<Record<string, StudioMaterialSelection>>(
    {}
  );
  const [variantLoading, setVariantLoading] = useState<Record<string, boolean>>({});
  const [openingServiceId, setOpeningServiceId] = useState<string>('');
  const studioScrollRef = useRef<HTMLElement | null>(null);
  const catalogLoadedForRef = useRef('');
  const [step, setStep] = useState<BusinessStudioStep>(1);
  const [inspirationChoice, setInspirationChoice] = useState<StudioInspirationChoice | null>(null);
  const [pieceInstructions, setPieceInstructions] = useState<Record<string, string>>({});
  const [prompt, setPrompt] = useState('');
  const [visualMode, setVisualMode] = useState<StudioVisualMode>('generic');
  const [visualMeasurements, setVisualMeasurements] = useState<Record<string, string>>({});
  const [useVisualMeasurements, setUseVisualMeasurements] = useState(false);
  const [mainImageCount, setMainImageCount] = useState(1);
  const [pieceImages, setPieceImages] = useState<Record<string, Array<Record<string, string>>>>({});
  const [versions, setVersions] = useState<SavedBusinessDesign[]>([]);
  const [restoredCreationKey, setRestoredCreationKey] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [extraViews, setExtraViews] = useState<DesignView[]>([]);
  const [viewHistories, setViewHistories] = useState<StudioViewGroup[]>([]);
  const [viewHistoryError, setViewHistoryError] = useState('');
  const [viewBusy, setViewBusy] = useState('');
  const [viewProgress, setViewProgress] = useState<ViewGenerationProgress | null>(null);
  const [viewRequest, setViewRequest] = useState<ViewRequest | null>(null);
  // Capture the actual restored form state, not the legacy saved fingerprint.
  // This lets reopening work while preventing views after an ungenerated edit.
  const [restoredViewBaseline, setRestoredViewBaseline] = useState<{
    versionId: number;
    imageUrl: string;
    fingerprint: string;
  } | null>(null);
  const [viewBatchFeedback, setViewBatchFeedback] = useState('');
  const [collectiveIntent, setCollectiveIntent] = useState<'shop' | 'customize' | null>(null);
  const [collectiveReference, setCollectiveReference] = useState<BusinessStudioCreation | null>(
    null
  );
  const [collectiveIssues, setCollectiveIssues] = useState<string[]>([]);
  const [generatedVersion, setGeneratedVersion] = useState<{
    imageUrl: string;
    fingerprint: string;
    versionId?: number;
    collective?: boolean;
    isInspiration?: boolean;
    isRestoredForViews?: boolean;
  } | null>(null);
  const [busy, setBusy] = useState<'business' | 'catalog' | 'service' | 'generate' | ''>('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [aiApprovalOpen, setAiApprovalOpen] = useState(false);
  const [approvalActionError, setApprovalActionError] = useState('');
  const [aiApprovalDraft, setAiApprovalDraft] = useState<StudioApprovalDraft | null>(null);
  const [activeAiApproval, setActiveAiApproval] = useState<CustomerAiApproval | null>(null);
  const [approvalLookupPending, setApprovalLookupPending] = useState(false);
  const [approvalLookupFailed, setApprovalLookupFailed] = useState(false);
  const [approvalRefresh, setApprovalRefresh] = useState(0);
  const [orderItem, setOrderItem] = useState<CatalogItem | 'service' | null>(null);
  const [orderMaterialChoice, setOrderMaterialChoice] = useState<StudioMaterialChoice | null>(null);
  const [purchaseMaterialDrafts, setPurchaseMaterialDrafts] = useState<
    ReturnType<typeof buildReadyMaterialCartDrafts>['drafts']
  >([]);
  const [expandedOrderItem, setExpandedOrderItem] = useState(false);
  const [focusedProductId, setFocusedProductId] = useState<string | null>(null);
  const [materialAttempted, setMaterialAttempted] = useState(false);

  useEffect(() => {
    setMaterialAttempted(false);
  }, [focusedProductId]);
  const [productSearch, setProductSearch] = useState('');
  const [productCategory, setProductCategory] = useState('all');

  // docs/fiza-studio-search-open-ux-qa-v1.md:
  // Find eligible public businesses by partial name/username, with no API toast.
  useEffect(() => {
    const query = usernameInput.trim();

    if (query.length < 2) {
      setBusinessMatches([]);
      setBusinessHasMoreMatches(false);
      setBusinessSearchPending(false);
      setBusinessSearchMessage('');

      return;
    }
    let cancelled = false;
    setBusinessSearchPending(true);
    setBusinessSearchMessage('');
    const timer = window.setTimeout(async () => {
      try {
        const found = await findPublicStudioBusinesses(query);

        if (cancelled) {
          return;
        }
        setBusinessMatches(found.businesses);
        setBusinessHasMoreMatches(found.hasMore);
        console.debug('FIZA_STUDIO_BUSINESS_MATCHES', {
          matches: found.businesses.length,
          hasMore: found.hasMore,
        });
        setBusinessSearchMessage(
          found.businesses.length === 0 ? 'No public businesses match this search.' : ''
        );
      } catch {
        if (!cancelled) {
          setBusinessMatches([]);
          setBusinessSearchMessage('Business search is unavailable. Try again.');
        }
      } finally {
        if (!cancelled) {
          setBusinessSearchPending(false);
        }
      }
    }, 280);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [usernameInput]);
  // STUDIO_RESULT_MULTIVIEW_QA.md: recover authenticated Fiza child image versions
  // without altering the design, cart, or coin balance. Session entries are fallback.
  useEffect(() => {
    const parentId = generatedVersion?.versionId;
    let cancelled = false;
    setExtraViews(parentId ? readStudioExtraViews(parentId) : []);
    setViewHistories(parentId ? readStudioViewGroups(parentId) : []);
    setViewHistoryError('');

    if (!parentId || generatedVersion?.isInspiration) {
      return;
    }

    void syncStudioViewsFromBackend(parentId)
      .then(() => {
        if (cancelled) {
          return;
        }
        setExtraViews(readStudioExtraViews(parentId));
        setViewHistories(readStudioViewGroups(parentId));
      })
      .catch(() => {
        if (!cancelled) {
          setViewHistoryError('Saved views could not refresh. Available views are still shown.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [generatedVersion?.versionId, generatedVersion?.isInspiration]);

  useEffect(() => {
    const parentId = generatedVersion?.versionId;

    if (!parentId || !initialHistoryFocus) {
      return;
    }
    setExtraViews(readStudioExtraViews(parentId));
    setViewHistories(readStudioViewGroups(parentId));
  }, [generatedVersion?.versionId, initialHistoryFocus?.imageId]);

  useEffect(() => {
    onResultVisibilityChange?.(step === 5 && Boolean(selectedService));

    return () => onResultVisibilityChange?.(false);
  }, [step, selectedService, onResultVisibilityChange]);

  useEffect(() => {
    onWorkspaceChange?.(step >= 2 && step < 5);

    return () => onWorkspaceChange?.(false);
  }, [step, onWorkspaceChange]);

  const creationKey = initialCreation
    ? `${initialCreation.username}:${initialCreation.serviceId}:${initialCreation.imageUrl}`
    : '';
  const reopeningSavedCreation = Boolean(initialCreation && restoredCreationKey !== creationKey);
  const merchant = useMemo(
    () => ({
      boutiqueId: business?.boutiqueId ?? null,
      portfolioId: business?.portfolioId ?? null,
      username: business?.username || username,
      customerSafe: Boolean(business?.customerSafe && business?.commerceEnabled),
    }),
    [business, username]
  );
  const currency = business?.currency || '';
  const pieces: Piece[] = useMemo(
    () =>
      (selectedService?.pieces || []).map((piece: any, i: number) => ({
        id: String(piece?.id || i),
        name: String(piece?.name || piece?.label || `Piece ${i + 1}`),
        imageUrl: String(piece?.imageUrl || piece?.image_url || ''),
      })),
    [selectedService]
  );
  const selectedProducts = Object.values(chosenMaterials);
  const referenceProducts = selectedProducts.filter((m) => m.mode === 'reference');
  const orderProducts = selectedProducts.filter((m) => m.mode === 'order');
  const materialChoices: StudioMaterialChoice[] = selectedProducts.map((choice) =>
    normalizeMaterialChoice(choice)
  );
  const pieceReferences = pieces.flatMap((piece) => {
    const imageUrl = pieceImages[piece.id]?.[0]?.short_lived_url || '';

    return /^https:\/\//i.test(imageUrl)
      ? [{ pieceId: piece.id, pieceName: piece.name, imageUrl }]
      : [];
  });
  const designFingerprint = [
    businessDesignFingerprint(options, materialChoices, prompt, pieceReferences, pieceInstructions),
    visualMode,
    useVisualMeasurements ? JSON.stringify(visualMeasurements) : '',
  ].join(':');
  // An earlier image only represents the exact service options/materials/prompt
  // used to generate it. Editing any input hides it until regeneration.
  // Reuse the saved-view eligibility check for checkout. Restored owner images
  // remain eligible while their restored form is unchanged, never after edits.
  // Do not use the more permissive history override used to generate angles.
  const generatedImage = eligibleMainViewSource(
    generatedVersion,
    designFingerprint,
    restoredViewBaseline
  );
  // A reopened owner's main design may have a legacy fingerprint. After the
  // saved state is restored, record its live fingerprint exactly once.
  useEffect(() => {
    if (
      generatedVersion?.isRestoredForViews &&
      generatedVersion.versionId &&
      /^https:\/\//i.test(generatedVersion.imageUrl)
    ) {
      setRestoredViewBaseline({
        versionId: generatedVersion.versionId,
        imageUrl: generatedVersion.imageUrl,
        fingerprint: designFingerprint,
      });
    }
    // The baseline must not change when the user edits the form.
    // Deliberately restore only when the selected saved design identity changes.
  }, [
    generatedVersion?.versionId,
    generatedVersion?.imageUrl,
    generatedVersion?.isRestoredForViews,
  ]);
  const originalFreeImage = initialFreeReference?.imageUrl || '';
  // Authenticated history supplies the exact saved main version and original
  // request data. Public Collective recipes never provide ownerVersionId.
  const authenticatedMainRoot = resolveAuthenticatedMainRoot(
    collectiveReference,
    generatedVersion,
    username,
    Number(selectedService?.backendId || selectedService?.id || 0)
  );
  // If the original browser session lost the saved ID, recover ONLY the main
  // version explicitly selected from authenticated Fiza Version History.
  const mainVersionForViews =
    generatedVersion && authenticatedMainRoot
      ? { ...generatedVersion, versionId: authenticatedMainRoot.versionId, isInspiration: false }
      : generatedVersion;
  const verifiedOwnerHistoryVersion = Boolean(authenticatedMainRoot);
  const viewSourceImage = eligibleMainViewSource(
    mainVersionForViews,
    designFingerprint,
    restoredViewBaseline,
    authenticatedMainRoot
  );
  const canGenerateMoreViews = Boolean(viewSourceImage);
  const reviewImage = generatedImage || originalFreeImage;
  const reviewingCollectiveDesign = collectiveIntent === 'shop' && Boolean(collectiveReference);
  const collectiveShopReady =
    !reviewingCollectiveDesign || (collectiveIssues.length === 0 && Boolean(generatedImage));
  const choices: Choice[] = pieces.flatMap((piece) =>
    (config[piece.id]?.optionGroups || []).map((group: any, index: number) => ({
      piece,
      group,
      index,
    }))
  );
  const optionCharges = studioOptionCharges(choices, options);
  const optionExtras = optionCharges.reduce((sum, charge) => sum + charge.price, 0);
  const baseServicePrice = Number(
    selectedService?.base_price ?? selectedService?.basePrice ?? selectedService?.price ?? 0
  );
  const hasBaseServicePrice = Number.isFinite(baseServicePrice) && baseServicePrice > 0;
  const estimatedServicePrice = hasBaseServicePrice ? baseServicePrice + optionExtras : null;
  // docs/fiza-ai-approval-purchased-material-lines-v1.md:
  // This is a local indicative product subtotal only. Shankh resolves prices again.
  const estimatedPurchasedMaterials = orderProducts.reduce<number | null>((total, choice) => {
    const variant = selectedSellableVariant(choice.product, choice.variantId);
    const unit = Number(variant?.price ?? variant?.selling_price);

    if (
      total === null ||
      !variant ||
      !materialReadyForReview(choice.product, choice) ||
      !Number.isFinite(unit) ||
      unit <= 0
    ) {
      return null;
    }

    return total + unit * Number(choice.quantity || 1);
  }, 0);
  const estimatedBundleBeforeTax =
    estimatedServicePrice !== null && estimatedPurchasedMaterials !== null
      ? estimatedServicePrice + estimatedPurchasedMaterials
      : null;
  const productCategoryName = (product: CatalogItem) =>
    String(
      product.category_name ||
        product.category?.name ||
        product.category ||
        product.categoryName ||
        'Other'
    );
  const materialSearch = useStudioMaterialSearch(step === 3 ? username : '', productSearch);
  const materialRows = productSearch.trim() ? materialSearch.items : products;
  const categories = Array.from(new Set([...products, ...materialRows].map(productCategoryName))).sort();
  const filteredProducts = materialRows.filter(
    (product) =>
      (productCategory === 'all' || productCategoryName(product) === productCategory) &&
      (!productSearch.trim() ||
        nameOf(product).toLowerCase().includes(productSearch.trim().toLowerCase()))
  );
  const focusedProduct =
    chosenMaterials[focusedProductId || '']?.product ||
    materialRows.find((item) => String(item.id) === focusedProductId) ||
    products.find((item) => String(item.id) === focusedProductId) ||
    null;
  const focusedChoice = focusedProductId ? chosenMaterials[focusedProductId] : null;
  const skipEmptyMaterials = emptyProductCatalog && selectedProducts.length === 0;

  const goToStep = (next: BusinessStudioStep) => {
    setStep(skipEmptyMaterials && next === 3 ? (step === 4 ? 2 : 4) : next);
    window.requestAnimationFrame(
      () =>
        studioScrollRef.current?.scrollTo({
          top: 0,
          behavior: 'smooth',
        })
    );
  };

  const resetDesign = () => {
    setStep(1);
    setPieceInstructions({});
    setSelectedService(null);
    setConfig({});
    setOptions({});
    setChosenMaterials({});
    setPrompt('');
    setPieceImages({});
    setVisualMode('generic');
    setVisualMeasurements({});
    setUseVisualMeasurements(false);
    setGeneratedVersion(null);
    setVersions([]);
    setRestoredViewBaseline(null);
    setCollectiveIntent(null);
    setCollectiveReference(null);
    setCollectiveIssues([]);
    setOrderItem(null);
    setOrderMaterialChoice(null);
    setExpandedOrderItem(false);
    setPurchaseMaterialDrafts([]);
    setFocusedProductId(null);
    setProductSearch('');
    setProductCategory('all');
  };

  const loadCatalog = useCallback(async (handle: string, page: number, reset: boolean) => {
    setBusy('catalog');
    setError('');
    try {
      const response = await getPublicCommerce(
        commerceApiPaths.customerCatalog(handle, page, 24, 'COLLECTIVE')
      );
      const entries = normalizeCommerceCatalogResponse(response.data) as CatalogItem[];

      if (reset && page === 1) {
        const productPage = (response.data?.data || response.data)?.products;
        setEmptyProductCatalog(
          productPage?.totalElements === 0 && !entries.some((item) => item.type === 'product')
        );
      }
      const pages = Math.max(
        Number(response.data?.products?.totalPages || 1),
        Number(response.data?.services?.totalPages || 1)
      );
      setServices((current) => {
        const all = reset ? [] : current;

        return Array.from(
          new Map(
            [...all, ...entries.filter((x) => x.type === 'service')].map(
              (x) => [String(x.id), x] as const
            )
          ).values()
        );
      });
      setProducts((current) => {
        const all = reset ? [] : current;

        return Array.from(
          new Map(
            [...all, ...entries.filter((x) => x.type === 'product')].map(
              (x) => [String(x.id), x] as const
            )
          ).values()
        );
      });
      setCatalogPage(page);
      setHasMore(page < pages);
    } catch (reason: any) {
      setError(reason?.message || 'Could not load the public Darzee catalog');
    } finally {
      setBusy('');
    }
  }, []);

  // A reopened saved creation loads only its service details, not a full
  // catalog. Fetch the rest lazily if the customer actually opens Materials.
  useEffect(() => {
    if (step !== 3 || !username || catalogLoadedForRef.current === username) {
      return;
    }
    catalogLoadedForRef.current = username;
    void loadCatalog(username, 1, true);
  }, [step, username, loadCatalog]);

  const findBusiness = async (
    raw: string,
    creation?: BusinessStudioCreation,
    discoveredService?: DiscoveryService,
    discoveryIdea = '',
    collectiveAction: 'shop' | 'customize' = 'shop'
  ) => {
    const handle = raw.trim();

    if (!/^[a-zA-Z0-9_-]{1,60}$/.test(handle)) {
      setError('Enter the business username from its Darzee Store or Fiza profile.');

      return;
    }
    setError('');
    setNotice('');
    setBusy('business');
    try {
      const response = await api.getRequest(
        `portfolio/fetch-by-username?username=${encodeURIComponent(handle)}`,
        {},
        { silent: true }
      );

      if (!response?.status) {
        throw new Error(response?.message || 'Business not found');
      }
      const profile = response.data || response;
      const resolved = resolveCommerceBusiness(profile, handle);

      if (!resolved.username || !resolved.commerceEnabled) {
        throw new Error('This business has not enabled its public Darzee catalog yet.');
      }
      setBusiness(resolved);
      setBusinessName(
        String(profile?.base_info?.tailor_name || profile?.base_info?.business_name || handle)
      );
      setUsername(resolved.username);
      resetDesign();
      setProducts([]);
      setServices([]);
      setEmptyProductCatalog(false);
      catalogLoadedForRef.current = '';

      if (!creation && !discoveredService) {
        await loadCatalog(resolved.username, 1, true);
      }

      if (creation?.username === resolved.username) {
        await chooseService(
          {
            id: creation.serviceId,
            type: 'service',
            name: creation.serviceName,
          },
          resolved.username,
          creation,
          undefined,
          false,
          collectiveAction
        );
      } else if (discoveredService) {
        // A discovery selection starts a new design with verified public service
        // details. Prior versions stay in history, but aren't auto-selected.
        await chooseService(
          { ...discoveredService, type: 'service' },
          resolved.username,
          undefined,
          undefined,
          true
        );
        setPrompt(discoveryIdea.trim().slice(0, 1200));
      }
    } catch (reason: any) {
      setError(reason?.message || 'Could not open that business');
    } finally {
      setBusy('');
    }
  };

  /** docs/fiza-studio-search-open-ux-qa-v1.md: partial searches never guess a merchant. */
  const searchManualBusiness = async () => {
    const query = usernameInput.trim();

    if (query.length < 2) {
      setBusinessSearchMessage('Enter at least two letters of the business name or username.');

      return;
    }
    setBusinessSearchPending(true);
    try {
      const result = await findPublicStudioBusinesses(query);
      setBusinessMatches(result.businesses);
      setBusinessHasMoreMatches(result.hasMore);
      const chosen = resolveBusinessChoice(query, result.businesses);

      if (chosen) {
        setBusinessSearchMessage('');
        await findBusiness(chosen.userName);
      } else {
        setBusinessSearchMessage(
          result.businesses.length > 0
            ? 'Choose the business from the matches below.'
            : 'No public businesses match this search.'
        );
      }
    } catch {
      setBusinessSearchMessage('Business search is unavailable. Try again.');
    } finally {
      setBusinessSearchPending(false);
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const handle =
      initialCreation?.username ||
      (!initialFreeReference
        ? new URLSearchParams(window.location.search).get('studioBusiness')
        : null);

    if (handle && /^[a-zA-Z0-9_-]{1,60}$/.test(handle)) {
      setUsernameInput(handle);
      void findBusiness(
        handle,
        initialCreation || undefined,
        undefined,
        '',
        initialCreationIntent
      ).finally(() => {
        if (initialCreation) {
          setRestoredCreationKey(
            `${initialCreation.username}:${initialCreation.serviceId}:${initialCreation.imageUrl}`
          );
        }
      });
    }
    // Reopen when a different Collective creation is selected.
    // Deliberately restore only when the selected saved design identity changes.
  }, [
    initialCreation?.username,
    initialCreation?.serviceId,
    initialCreation?.imageUrl,
    initialCreationIntent,
    initialFreeReference?.feedId,
  ]);

  /** Public catalog revalidation; see BUSINESS_AI_STUDIO_V1.md. */
  const chooseService = async (
    item: CatalogItem,
    handle = username,
    creation?: BusinessStudioCreation,
    selectedVersion?: SavedBusinessDesign,
    startFresh = false,
    collectiveAction: 'shop' | 'customize' = 'shop'
  ) => {
    setOpeningServiceId(String(item.id));
    setBusy('service');
    setError('');
    setNotice('');
    try {
      const response = await getPublicCommerce(
        commerceApiPaths.customerServiceDetails(handle, item.id, 'COLLECTIVE')
      );
      const service = normalizeCustomerCommerceDetail(item, response.data, 'service');
      const loaded = await Promise.all(
        (service.pieces || []).map(async (piece: any, i: number) => {
          const id = String(piece?.id || i);
          const [measurements, stitchOptions] = await Promise.allSettled([
            getPublicCommerce(
              commerceApiPaths.customerServiceMeasurements(handle, id, 'COLLECTIVE')
            ),
            getPublicCommerce(
              commerceApiPaths.customerServiceStitchOptions(handle, id, 'COLLECTIVE')
            ),
          ]);

          return {
            id,
            value: normalizePieceConfig(
              measurements.status === 'fulfilled' ? measurements.value : null,
              stitchOptions.status === 'fulfilled' ? stitchOptions.value : null
            ),
            incomplete: measurements.status === 'rejected' || stitchOptions.status === 'rejected',
          };
        })
      );
      const next: Record<string, PieceConfig> = {};
      loaded.forEach((piece) => {
        next[piece.id] = piece.value;
      });
      resetDesign();
      setSelectedService(service);
      setConfig(next);

      if (creation && creation.serviceId === Number(service.backendId || item.id)) {
        setCollectiveIntent(creation.ownerVersionId ? null : collectiveAction);
        setCollectiveReference(creation);
      }
      // Independent from cart lines. Restore only to this verified user's
      // session and the exact merchant/service; revalidate available products.
      const serviceId = Number(service.backendId || item.id);
      setVersions(readBusinessDesignVersions(handle, serviceId));
      const saved =
        selectedVersion ||
        (creation
          ? readBusinessDesignVersions(handle, serviceId).find(
              (version) => version.imageUrl === creation.imageUrl
            )
          : startFresh
            ? null
            : readBusinessDesign(handle, serviceId));

      if (saved) {
        setOptions(saved.options);
        setPrompt(saved.prompt);
        setPieceInstructions(saved.pieceInstructions || {});
        // Products may live on later catalog pages. Revalidate saved references
        // against the existing PUBLIC product-details API instead of silently
        // dropping their selection (which would hide the prior AI design).
        const restored = await Promise.all(
          saved.materials.slice(0, 20).map(async (entry) => {
            if (!/^[1-9]\d*$/.test(entry.id)) {
              return null;
            }
            try {
              const response = await getPublicCommerce(
                commerceApiPaths.customerProductDetails(handle, entry.id, 'COLLECTIVE')
              );
              const summary = products.find((candidate) => String(candidate.id) === entry.id) || {
                id: Number(entry.id),
                type: 'product',
              };
              const product = normalizeCustomerCommerceDetail(
                summary,
                response.data,
                'product'
              ) as CatalogItem;

              return { entry, product };
            } catch {
              return null; // No longer publicly available; don't restore it.
            }
          })
        );
        const revalidated: Record<string, StudioMaterialSelection> = {};
        const found: CatalogItem[] = [];
        restored.forEach((result) => {
          if (!result) {
            return;
          }
          const restoredChoice = normalizeMaterialChoice(result.entry);
          revalidated[result.entry.id] = {
            ...restoredChoice,
            product: result.product,
          };
          found.push(result.product);
        });

        if (found.length) {
          setProducts((current) =>
            Array.from(
              new Map(
                [...current, ...found].map((product) => [String(product.id), product] as const)
              ).values()
            )
          );
        }
        setChosenMaterials(revalidated);

        if (creation) {
          const currentGroups = (service.pieces || []).flatMap((piece: any, index: number) => {
            const pieceId = String(piece?.id || index);

            return (next[pieceId]?.optionGroups || []).map((group: any, groupIndex: number) => ({
              pieceId,
              group,
              groupIndex,
            }));
          });
          const checked = revalidateCollectiveOptions(creation.publicOptions, currentGroups);
          setCollectiveIssues([
            ...(checked.unavailable.length
              ? ['Some original service options are no longer available.']
              : []),
            ...collectiveMaterialReviewStatus(
              creation.materials.length,
              Object.keys(revalidated).length,
              Object.values(revalidated).filter(
                (choice) =>
                  choice.mode === 'order' && !materialReadyForReview(choice.product, choice)
              ).length
            ),
          ]);
        }
        setPieceImages(
          Object.fromEntries(
            (saved.pieceReferences || []).map((ref) => [
              ref.pieceId,
              [
                {
                  short_lived_url: ref.imageUrl,
                  reference_id: ref.imageUrl,
                },
              ],
            ])
          )
        );
        setGeneratedVersion({
          imageUrl: saved.imageUrl,
          fingerprint: businessDesignFingerprint(
            saved.options,
            saved.materials,
            saved.prompt,
            saved.pieceReferences || [],
            saved.pieceInstructions || {}
          ),
          versionId: saved.versionId || creation?.ownerVersionId,
          collective:
            creation?.ownerVersionId &&
            creation.ownerVersionId === (saved.versionId || creation.ownerVersionId)
              ? creation.ownerCollective
              : saved.collective,
          isRestoredForViews: Boolean(saved.versionId),
        });

        if (saved.materials.length !== Object.keys(revalidated).length) {
          setNotice(
            'Some previous material products are no longer in the public catalog. Review your selections and regenerate.'
          );
        }
      }

      if (creation && creation.serviceId === serviceId) {
        // A public Collective recipe contains only fixed options.
        // Revalidate all IDs and keep track of anything that cannot be
        // reproduced: silently substituting merchant options is unsafe.
        const currentGroups = (service.pieces || []).flatMap((piece: any, index: number) => {
          const pieceId = String(piece?.id || index);

          return (next[pieceId]?.optionGroups || []).map((group: any, groupIndex: number) => ({
            pieceId,
            group,
            groupIndex,
          }));
        });
        const checked = revalidateCollectiveOptions(creation.publicOptions, currentGroups);
        setCollectiveIssues(
          checked.unavailable.length
            ? ['Some original service options are no longer available.']
            : []
        );
      }

      if (!saved && creation && creation.serviceId === serviceId) {
        // Re-open the creator's public fixed-choice recipe, never their
        // private customer measurements or free-text instructions.
        const currentGroups = (service.pieces || []).flatMap((piece: any, index: number) => {
          const pieceId = String(piece?.id || index);

          return (next[pieceId]?.optionGroups || []).map((group: any, groupIndex) => ({
            pieceId,
            group,
            groupIndex,
          }));
        });
        const checked = revalidateCollectiveOptions(creation.publicOptions, currentGroups);
        const safeOptions = checked.options;
        setOptions(safeOptions);
        const restored = await Promise.all(
          creation.materials.slice(0, 20).map(async (recipe) => {
            try {
              const details = await getPublicCommerce(
                commerceApiPaths.customerProductDetails(handle, recipe.productId, 'COLLECTIVE')
              );
              const summary = products.find(
                (candidate) => Number(candidate.id) === recipe.productId
              ) || {
                id: recipe.productId,
                type: 'product',
              };

              return {
                recipe,
                product: normalizeCustomerCommerceDetail(
                  summary,
                  details.data,
                  'product'
                ) as CatalogItem,
              };
            } catch {
              return null; // Removed, private or no longer accessible.
            }
          })
        );
        const restoredChoices: Record<string, StudioMaterialSelection> = {};
        const restoredProducts: CatalogItem[] = [];
        const validPieceIds = new Set(
          (service.pieces || []).map((piece: any, index: number) => String(piece?.id || index))
        );
        restored.forEach((result) => {
          if (!result) {
            return;
          }
          const { recipe, product } = result;
          const validPieces = recipe.pieceIds.filter((id) => validPieceIds.has(id));
          restoredChoices[String(recipe.productId)] = {
            ...normalizeMaterialChoice({
              id: String(recipe.productId),
              mode: recipe.mode,
              pieceId: validPieces.length === 1 ? validPieces[0] : null,
              pieceIds: validPieces,
              variantId: recipe.variantId,
              quantity: recipe.quantity,
            }),
            product,
          };
          restoredProducts.push(product);
        });

        if (restoredProducts.length) {
          setProducts((current) =>
            Array.from(
              new Map(
                [...current, ...restoredProducts].map(
                  (product) => [String(product.id), product] as const
                )
              ).values()
            )
          );
        }
        setChosenMaterials(restoredChoices);
        const unavailablePurchased = Object.values(restoredChoices).filter(
          (choice) => choice.mode === 'order' && !materialReadyForReview(choice.product, choice)
        ).length;
        setCollectiveIssues([
          ...(checked.unavailable.length
            ? ['Some original service options are no longer available.']
            : []),
          ...collectiveMaterialReviewStatus(
            creation.materials.length,
            Object.keys(restoredChoices).length,
            unavailablePurchased
          ),
        ]);
        const restoredChoicesForFingerprint = Object.values(restoredChoices).map((choice) =>
          normalizeMaterialChoice(choice)
        );
        setGeneratedVersion({
          imageUrl: creation.imageUrl,
          fingerprint: businessDesignFingerprint(safeOptions, restoredChoicesForFingerprint, ''),
          versionId: creation.ownerVersionId,
          collective: creation.ownerVersionId ? creation.ownerCollective : undefined,
          isInspiration: !canRestoreFromAuthenticatedHistory(creation),
          // The authenticated Version History owner can reopen the original
          // main version across tabs. Public Collective recipes cannot.
          isRestoredForViews: canRestoreFromAuthenticatedHistory(creation),
        });
        setNotice(
          creation.materials.length > Object.keys(restoredChoices).length
            ? 'Some saved materials are no longer public. This image is inspiration only; review the current design before purchasing.'
            : 'Saved Fiza design reopened with current public catalogue details. Earlier free-text instructions may be unavailable outside the original browser tab. Merchant approval and inventory are not verified.'
        );
      }

      if (loaded.some((piece) => piece.incomplete)) {
        setNotice(
          'Some piece options are unavailable. You can still design with the available settings.'
        );
      }
      goToStep(creation ? (collectiveAction === 'customize' ? 2 : 5) : saved ? 5 : 2);
    } catch (reason: any) {
      setError(reason?.message || 'Unable to load this service');
    } finally {
      setOpeningServiceId('');
      setBusy('');
    }
  };

  const setMaterial = async (product: CatalogItem, mode: 'reference' | 'order') => {
    const key = String(product.id);
    setVariantLoading((current) => ({ ...current, [key]: true }));
    try {
      const response = await getPublicCommerce(
        commerceApiPaths.customerProductDetails(username, key, 'COLLECTIVE')
      );
      const details = normalizeCustomerCommerceDetail(
        product,
        response.data,
        'product'
      ) as CatalogItem;
      setProducts((current) =>
        current.map((candidate) => (String(candidate.id) === key ? details : candidate))
      );
      setChosenMaterials((current) => {
        const previous = current[key];
        const preferred = previous?.variantId;
        const variants = sellableVariants(details);

        return {
          ...current,
          [key]: {
            ...normalizeMaterialChoice({
              id: key,
              mode,
              pieceId: previous?.pieceId || (pieces.length === 1 ? pieces[0].id : null),
              pieceIds: previous ? materialPieceIds(previous) : pieces.length === 1 ? [pieces[0].id] : [],
              variantId: variants.some((v) => Number(v.id) === preferred)
                ? preferred
                : variants.length === 1
                  ? Number(variants[0].id)
                  : null,
              quantity: previous?.quantity || 1,
            }),
            product: details,
          },
        };
      });
    } catch (reason: any) {
      if (mode === 'reference') {
        // A catalog photo remains useful as inspiration if detailed availability
        // is unavailable; it cannot be promoted to a purchased product.
        setChosenMaterials((current) => {
          const previous = current[key];

          return {
            ...current,
            [key]: {
              ...normalizeMaterialChoice({
                id: key,
                mode,
                pieceId: previous?.pieceId || null,
                pieceIds: previous?.pieceIds || [],
              }),
              product,
            },
          };
        });
      } else {
        setError(reason?.message || 'Could not load verified product variants.');
      }
    } finally {
      setVariantLoading((current) => ({ ...current, [key]: false }));
    }
  };

  const toggleMaterialPiece = (productId: string, pieceId: string) => {
    setChosenMaterials((current) => {
      const existing = current[productId];

      if (!existing) {
        return current;
      }
      const selected = materialPieceIds(existing);
      const next = selected.includes(pieceId)
        ? selected.filter((id) => id !== pieceId)
        : [...selected, pieceId];

      return {
        ...current,
        [productId]: {
          ...existing,
          pieceIds: next,
          pieceId: next.length === 1 ? next[0] : null,
        },
      };
    });
  };

  const configurationDescriptions = () =>
    choices.flatMap(({ piece, group, index }) => {
      const key = `${piece.id}:${groupId(group, index)}`;
      const selected = options[key];

      if (
        selected === null ||
        selected === undefined ||
        selected === '' ||
        (Array.isArray(selected) && !selected.length) ||
        selected === 0
      ) {
        return [];
      }
      const values = valuesOf(group);
      const labels = (Array.isArray(selected) ? selected : [selected]).map((value) => {
        const found = values.find(
          (entry: any, idx: number) => valueId(entry, idx) === String(value)
        );

        return found ? valueName(found, values.indexOf(found)) : String(value);
      });

      return [
        `${piece.name} — ${String(
          group?.key || group?.name || group?.label || 'Option'
        )}: ${labels.join(', ')}`,
      ];
    });

  // docs/fiza-ai-approval-purchased-material-lines-v1.md:
  // Only forward real merchant catalog IDs and immutable value references.
  // Free-text / legacy Options stay label-only for merchant review.
  const configurationOptionHints = () => {
    let selectionIndex = 0;

    return choices.flatMap(({ piece, group, index }) => {
      const chosen = options[`${piece.id}:${groupId(group, index)}`];

      if (
        chosen === null ||
        chosen === undefined ||
        chosen === '' ||
        (Array.isArray(chosen) && !chosen.length) ||
        chosen === 0
      ) {
        return [];
      }
      selectionIndex += 1;
      const pieceId = Number(piece.id);
      const optionId = Number(group?.id);
      const refs = (Array.isArray(chosen) ? chosen : [chosen]).map((value) => {
        const found = valuesOf(group).find(
          (entry: any, i: number) => valueId(entry, i) === String(value)
        );

        return found?.ref_id ?? found?.refId ?? null;
      });

      if (
        !Number.isSafeInteger(pieceId) ||
        pieceId <= 0 ||
        !Number.isSafeInteger(optionId) ||
        optionId <= 0 ||
        refs.length === 0 ||
        refs.some((ref) => typeof ref !== 'string' || !ref.trim() || ref.length > 128)
      ) {
        return [];
      }

      return [
        {
          selectionKey: 'Selection ' + selectionIndex,
          pieceId,
          optionId,
          valueRefs: refs as string[],
        },
      ];
    });
  };

  const buildDesign = (): BusinessDesign | null => {
    if (!selectedService || !business) {
      return null;
    }

    return {
      username,
      boutiqueId: business.boutiqueId,
      serviceId: Number(selectedService.backendId || selectedService.id),
      serviceName: selectedService.name,
      serviceCategory: String(
        selectedService.category_name ||
          selectedService.categoryName ||
          selectedService.category?.name ||
          (typeof selectedService.category === 'string' ? selectedService.category : '')
      ).slice(0, 120),
      selectedOptions: { ...options },
      optionDescriptions: configurationDescriptions(),
      referenceProducts: referenceProducts.map((choice) => ({
        id: Number(choice.product.id),
        name: nameOf(choice.product),
        imageUrl: studioVariantPhoto(
          selectedSellableVariant(choice.product, choice.variantId),
          photoOf(choice.product)
        ),
        pieceId: choice.pieceId,
        pieceIds: materialPieceIds(choice),
        pieceNames: materialPieceIds(choice).map(
          (id) => pieces.find((piece) => piece.id === id)?.name || id
        ),
        variantId: choice.variantId,
        variantLabel: choice.variantId
          ? variantDescription(selectedSellableVariant(choice.product, choice.variantId))
          : '',
        quantity: choice.quantity,
      })),
      orderProducts: orderProducts.map((choice) => ({
        id: Number(choice.product.id),
        name: nameOf(choice.product),
        imageUrl: studioVariantPhoto(
          selectedSellableVariant(choice.product, choice.variantId),
          photoOf(choice.product)
        ),
        pieceId: choice.pieceId,
        pieceIds: materialPieceIds(choice),
        pieceNames: materialPieceIds(choice).map(
          (id) => pieces.find((piece) => piece.id === id)?.name || id
        ),
        variantId: choice.variantId,
        variantLabel: choice.variantId
          ? variantDescription(selectedSellableVariant(choice.product, choice.variantId))
          : '',
        quantity: choice.quantity,
      })),
      pieceReferences,
      visualMode,
      useVisualMeasurements,
      visualMeasurements: useVisualMeasurements
        ? pieces.flatMap((piece) =>
            (config[piece.id]?.measurements || []).flatMap((measurement: any, index: number) => {
              const id = String(measurement?.id || measurement?.name || index);
              const value = visualMeasurements[`${piece.id}:${id}`] || '';

              return value.trim()
                ? [
                    {
                      piece: piece.name,
                      label: String(measurement?.name || measurement?.label || 'Dimension'),
                      value,
                      unit: String(measurement?.unit || ''),
                    },
                  ]
                : [];
            })
          )
        : [],
      originalFreeImageUrl: originalFreeImage || undefined,
      pieceNames: pieces.map((piece) => piece.name),
      // Exclude free-form text and counters from public Collective metadata.
      publicOptions: Object.fromEntries(
        choices.flatMap<[string, string | string[]]>(({ piece, group, index }) => {
          const type = groupType(group);

          if (type !== 'single' && type !== 'multi') {
            return [];
          }
          const key = `${piece.id}:${groupId(group, index)}`;
          const allowed = valuesOf(group).map(valueId);
          const selection = options[key];

          if (typeof selection === 'string' && allowed.includes(selection)) {
            return [[key, selection]];
          }

          if (Array.isArray(selection)) {
            const matching = selection.filter((value) => allowed.includes(value));

            return matching.length ? [[key, matching]] : [];
          }

          return [];
        })
      ),
      publicOptionLabels: choices
        .flatMap(({ piece, group, index }) => {
          if (!['single', 'multi'].includes(groupType(group))) {
            return [];
          }
          const key = `${piece.id}:${groupId(group, index)}`;
          const picked = options[key];
          const values = valuesOf(group);

          return (Array.isArray(picked) ? picked : [picked])
            .filter((value) => typeof value === 'string')
            .flatMap((value) => {
              const entry = values.find(
                (candidate: any, entryIndex: number) => valueId(candidate, entryIndex) === value
              );

              return entry
                ? [
                    `${piece.name}: ${String(
                      group?.name || group?.label || group?.key || 'Option'
                    )} — ${valueName(entry, values.indexOf(entry))}`,
                  ]
                : [];
            });
        })
        .slice(0, 30),
      instructions: [
        ...pieces.flatMap((piece) =>
          pieceInstructions[piece.id]?.trim()
            ? [`Instructions for ${piece.name}: ${pieceInstructions[piece.id].trim()}`]
            : []
        ),
        prompt.trim(),
      ]
        .filter(Boolean)
        .join('\n'),
      pieceInstructions: { ...pieceInstructions },
    };
  };

  /** STUDIO_RESULT_MULTIVIEW_QA.md — independent paid main creations, no cart write. */
  const generate = async () => {
    const draft = buildDesign();

    if (!draft || busy) {
      return;
    }

    if (orderProducts.some((choice) => !materialReadyForReview(choice.product, choice))) {
      setError(
        'Choose available variants and quantities for products included in the order before generating.'
      );

      return;
    }

    if (
      mainImageCount < 1 ||
      mainImageCount > 4 ||
      generationCredits < mainImageCount * generatingCost
    ) {
      setError('Not enough Fiza Coins for the requested number of designs.');

      return;
    }
    const submittedFingerprint = designFingerprint;
    const submittedMaterials = materialChoices;
    const submittedOptions = { ...options };
    const submittedPrompt = prompt;
    const submittedPieceInstructions = { ...pieceInstructions };
    setBusy('generate');
    setError('');
    setNotice('');
    let completed = 0;
    let savedToSession = true;
    try {
      for (let index = 0; index < mainImageCount; index++) {
        try {
          const output = await onGenerate(draft);

          if (!output?.imageUrl) {
            throw new Error('Fiza did not return an image.');
          }
          // Each image is its own main Design Version; variations of angles
          // are later attached to the selected main version separately.
          setGeneratedVersion({
            imageUrl: output.imageUrl,
            fingerprint: submittedFingerprint,
            versionId: output.versionId,
            collective: false,
          });
          const stored = saveBusinessDesign({
            username: draft.username,
            serviceId: draft.serviceId,
            options: submittedOptions,
            materials: submittedMaterials,
            prompt: submittedPrompt,
            fingerprint: submittedFingerprint,
            pieceInstructions: submittedPieceInstructions,
            imageUrl: output.imageUrl,
            versionId: output.versionId,
            collective: false,
            pieceReferences: draft.pieceReferences?.map(({ pieceId, imageUrl }) => ({
              pieceId,
              imageUrl,
            })),
          });
          savedToSession = savedToSession && stored;
          completed++;
        } catch (reason: any) {
          setError(
            `Generated ${completed} of ${mainImageCount} designs. ${
              reason?.message || 'Fiza could not generate the next design.'
            } Check your Fiza Coin balance before retrying.`
          );
          break;
        }
      }

      if (completed > 0) {
        if (savedToSession) {
          setVersions(readBusinessDesignVersions(draft.username, draft.serviceId));
        }
        goToStep(5);
        setNotice(`${completed} main design ${completed === 1 ? 'version' : 'versions'} created.
          ${
            savedToSession
              ? 'Choose any previous main version from Version History.'
              : 'Session history is unavailable; keep this Studio open to retain the preview.'
          }`);
      }
    } finally {
      setBusy('');
    }
  };

  /** STUDIO_RESULT_MULTIVIEW_QA.md — independent sequential backend-billed edits. */
  const generateExtraViews = async (request: ViewRequest, count: number): Promise<boolean> => {
    const parentId = mainVersionForViews?.versionId;

    if (
      viewBusy ||
      !parentId ||
      mainVersionForViews?.isInspiration ||
      !canGenerateMoreViews ||
      count < 1 ||
      count > 4 ||
      generationCredits < count * generatingCost
    ) {
      return false;
    }
    // Authenticated Version History includes the main image's original
    // generation metadata, so a current merchant catalogue is NOT required
    // to reconstruct a different image prompt just to make another angle.
    const historyGenerationData = verifiedOwnerHistoryVersion
      ? collectiveReference?.ownerOriginalImageData
      : null;
    const draft = historyGenerationData ? null : buildDesign();

    if (!historyGenerationData && !draft) {
      setViewBatchFeedback(
        'The original generation details are unavailable. Reopen the saved main version.'
      );

      return false;
    }
    setViewBusy(request.key);
    setViewProgress({ key: request.key, label: request.label, completed: 0, total: count });
    setViewBatchFeedback('');
    setError('');
    let completed = 0;
    try {
      const body = historyGenerationData || buildBusinessStudioImageRequest(draft!, {}).data;
      for (let index = 0; index < count; index++) {
        try {
          // Each view references the ORIGINAL main design, never a prior angle.
          await onGenerateView(parentId, body, viewSourceImage, request);
          completed++;
          setViewProgress({ key: request.key, label: request.label, completed, total: count });
          setExtraViews(readStudioExtraViews(parentId));
          setViewHistories(readStudioViewGroups(parentId));
        } catch (reason: any) {
          setViewBatchFeedback(
            `Saved ${completed} of ${count} views. ${
              reason?.message || 'Generation failed.'
            } Check your Fiza Coin balance before trying again.`
          );
          setNotice(`${completed} generated images are available in the gallery.`);

          return false;
        }
      }
      setNotice(`${completed} ${request.label} views generated. Select your preferred version.`);

      return true;
    } catch (reason: any) {
      setViewBatchFeedback(
        `Saved ${completed} of ${count} views. ${
          reason?.message || 'Generation failed.'
        } Check your Fiza Coin balance before retrying.`
      );

      return false;
    } finally {
      setViewBusy('');
      setViewProgress(null);
    }
  };

  const openCustomerAiApproval = () => {
    setApprovalActionError('');
    setAiApprovalDraft(null);

    if (!FIZA_AI_APPROVAL_ENABLED || !username || !selectedService || !merchant.customerSafe) {
      setApprovalActionError('This business is not yet available for AI design approval.');

      return;
    }
    const serviceId = Number(selectedService.backendId || selectedService.id);
    const rootId = Number(mainVersionForViews?.versionId);

    if (
      !Number.isSafeInteger(rootId) ||
      rootId <= 0 ||
      !Number.isSafeInteger(serviceId) ||
      serviceId <= 0 ||
      mainVersionForViews?.isInspiration ||
      (!generatedImage && !verifiedOwnerHistoryVersion)
    ) {
      setApprovalActionError(
        'Generate and save a Fiza design with this business, or restore a saved original from Version History.'
      );

      return;
    }
    const selectedImages = selectedPublicViewIds(rootId);

    if (selectedImages.length > 4) {
      setApprovalActionError(
        'The approval checkout supports your original image and up to four views. Reduce your selected views before requesting approval.'
      );

      return;
    }

    let materialRecords: StudioApprovalDraft['materials'];

    try {
      materialRecords = Object.values(chosenMaterials).map(studioApprovalMaterial);
    } catch (reason: any) {
      console.warn('FIZA_STUDIO_APPROVAL_MATERIAL_VALIDATION_FAILED');
      setApprovalActionError(reason?.message || 'Review your selected materials.');

      return;
    }

    const descriptions = configurationDescriptions();
    const requestedOptions = Object.fromEntries(
      descriptions.map((label, index) => ['Selection ' + (index + 1), String(label)])
    );
    const design: StudioApprovalDraft = {
      serviceId,
      imageVersionId: rootId,
      selectedImageVersionIds: selectedImages,
      materials: materialRecords,
      options: requestedOptions,
      optionHints: configurationOptionHints(),
      instructions: studioOrderOptions.notes,
      serviceName: selectedService.name,
    };
    setAiApprovalDraft(design);
    setAiApprovalOpen(true);
  };

  const reviewServiceWithMaterials = () => {
    if (!merchant.customerSafe || !selectedService || !collectiveShopReady) {
      return;
    }
    const ready = buildReadyMaterialCartDrafts(orderProducts, merchant, currency);

    if (ready.error) {
      setError(ready.error);

      return;
    }
    // Review alone must never mutate the permanent cart. The service
    // configurator commits the service + material bundle only on Add to cart.
    setPurchaseMaterialDrafts(ready.drafts);
    setOrderItem('service');
    setExpandedOrderItem(false);
  };

  // STUDIO_RESULT_MULTIVIEW_QA.md: use saved Fiza share page, never an S3 URL.
  const shareCreation = () => {
    const versionId = generatedVersion?.versionId;

    if (!versionId || generatedVersion?.isInspiration) {
      setError('Only your saved Fiza design can have a public preview link.');

      return;
    }
    onShareCreation(
      versionId,
      selectedService?.name || 'AI design',
      selectedPublicViewIds(versionId)
    );
  };

  const toggleCollective = async () => {
    if (
      !selectedService ||
      !generatedVersion?.versionId ||
      generatedVersion.isInspiration ||
      publishing
    ) {
      return;
    }
    setPublishing(true);
    setError('');
    const collective = !generatedVersion.collective;

    // FIZA_PDP_CONTEXT_AI_FINAL_QA.md: current version JSON may retain
    // personal generation context; do not publish freshly personalized images.
    if (
      collective &&
      generatedImage &&
      (visualMode === 'my-photo' ||
        (useVisualMeasurements &&
          Object.values(visualMeasurements).some((value) => String(value).trim())))
    ) {
      setPublishing(false);
      setError(
        'This design includes a profile photo or dimensions that may appear in saved image history. Regenerate without personal context before sharing to Collective.'
      );

      return;
    }

    if (collective && !generatedImage && !verifiedOwnerHistoryVersion) {
      setPublishing(false);
      setError(
        'This design has changed since generation. Restore the saved version or generate the updated design before publishing.'
      );

      return;
    }

    // The current Fiza version API embeds generation instructions in image
    // metadata; do not imply that free text is private once shared in Collective.
    if (
      collective &&
      (verifiedOwnerHistoryVersion ||
        prompt.trim() ||
        Object.values(pieceInstructions).some((value) => value.trim()))
    ) {
      const agreed = window.confirm(
        'Fiza Collective may expose the original generation instructions. ' +
          'Do not publish if they contain personal details. Share this version?'
      );

      if (!agreed) {
        setPublishing(false);

        return;
      }
    }
    try {
      if (collective) {
        await saveStudioPublicGallery(generatedVersion.versionId);
      }
      const endpoint = collective
        ? 'fiza/collective/mark_as_collective'
        : 'fiza/collective/remove_from_collective';
      const response = await api.putRequest(
        `${endpoint}?imageVersionId=${generatedVersion.versionId}`,
        {},
        false,
        { Accept: '*/*' }
      );

      if (!response?.status) {
        throw new Error(response?.message || 'Could not update Collective.');
      }
      setGeneratedVersion((current) => (current ? { ...current, collective } : current));
      const serviceId = Number(selectedService.backendId || selectedService.id);
      updateBusinessDesignPublication(username, serviceId, generatedVersion.versionId, collective);
      setVersions(readBusinessDesignVersions(username, serviceId));
      setNotice(
        collective
          ? 'Design submitted to Collective. Check the public feed to confirm visibility.'
          : 'Design removed from Collective.'
      );
      onCreationPublicationChanged?.(generatedVersion.versionId, collective);
      onCollectiveUpdated?.();
    } catch (reason: any) {
      setError(reason?.message || 'Unable to publish this design.');
    } finally {
      setPublishing(false);
    }
  };

  const openOrderProduct = async (choice: StudioMaterialSelection) => {
    if (!materialReadyForReview(choice.product, choice)) {
      setError(
        'This selected variant is no longer confirmed available. Recheck it before adding to cart.'
      );

      return;
    }
    setBusy('service');
    setError('');
    try {
      const response = await getPublicCommerce(
        commerceApiPaths.customerProductDetails(username, choice.product.id, 'COLLECTIVE')
      );
      const current: CatalogItem = normalizeCustomerCommerceDetail(
        choice.product,
        response.data,
        'product'
      );

      if (!materialReadyForReview(current, choice)) {
        setError('Variant availability has changed. Please update the selection in Studio.');
        setChosenMaterials((currentMaterials) => ({
          ...currentMaterials,
          [String(choice.product.id)]: {
            ...currentMaterials[String(choice.product.id)],
            product: current,
          },
        }));

        return;
      }
      setOrderMaterialChoice(choice);
      setOrderItem({ ...current, currency });
      setExpandedOrderItem(false);
    } catch (reason: any) {
      setError(reason?.message || 'Cannot open this product');
    } finally {
      setBusy('');
    }
  };

  const savedAiDesignRequiresApproval =
    FIZA_AI_APPROVAL_ENABLED &&
    Boolean(mainVersionForViews?.versionId) &&
    !mainVersionForViews?.isInspiration &&
    (Boolean(generatedImage) || verifiedOwnerHistoryVersion);

  // docs/fiza-approval-compact-ux-v1.md: the current saved image and service
  // identify the approval. Read only owner-scoped backend history, never infer
  // a request from an image URL, display name or browser-generated price.
  const approvalImageId = Number(mainVersionForViews?.versionId || 0);
  const approvalServiceId = Number(selectedService?.backendId || selectedService?.id || 0);

  useEffect(() => {
    onApprovalBusinessChange?.(username ? { username, name: businessName || username } : null);
  }, [username, businessName, onApprovalBusinessChange]);

  useEffect(() => {
    setActiveAiApproval(null);
    setApprovalLookupFailed(false);

    if (!savedAiDesignRequiresApproval || !username || !approvalImageId || !approvalServiceId) {
      setApprovalLookupPending(false);

      return;
    }

    let cancelled = false;
    const refresh = async () => {
      const ownerAtStart = readFizaCheckoutOwner();
      setApprovalLookupPending(true);

      try {
        const page = await listAiApprovals(username, 0);

        if (!cancelled && ownerAtStart === readFizaCheckoutOwner()) {
          setActiveAiApproval(
            matchingStudioApproval(page.content || [], approvalImageId, approvalServiceId)
          );
          setApprovalLookupFailed(false);
        }
      } catch {
        if (!cancelled) {
          // docs/fiza-approval-compact-ux-v1.md: diagnostics contain no customer data.
          console.warn(
            '[Fiza approval] Request-status lookup failed; duplicate submission stays gated.'
          );
          // Do not offer another submission when we cannot verify existing requests.
          setActiveAiApproval(null);
          setApprovalLookupFailed(true);
        }
      } finally {
        if (!cancelled) {
          setApprovalLookupPending(false);
        }
      }
    };

    const handleAuthChange = () => {
      setActiveAiApproval(null);
      setApprovalLookupFailed(true);
      void refresh();
    };

    void refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('fiza:auth-changed', handleAuthChange);
    window.addEventListener('storage', handleAuthChange);

    return () => {
      cancelled = true;
      window.removeEventListener('focus', refresh);
      window.removeEventListener('fiza:auth-changed', handleAuthChange);
      window.removeEventListener('storage', handleAuthChange);
    };
  }, [
    savedAiDesignRequiresApproval,
    username,
    approvalImageId,
    approvalServiceId,
    approvalRefresh,
  ]);

  const activeQuote = activeAiApproval ? reviewedMerchantQuote(activeAiApproval) : null;
  const submittedQuote = activeAiApproval ? submittedCustomerQuote(activeAiApproval) : null;
  const acceptedQuote = Boolean(
    activeAiApproval?.customerAcceptedAt &&
      activeAiApproval.acceptedProposalRevision === activeAiApproval.proposalRevision
  );
  const studioApprovalPrice =
    activeQuote?.total != null && activeQuote.currency
      ? merchantMoney(activeQuote.total, activeQuote.currency)
      : submittedQuote?.total != null && submittedQuote.currency
        ? merchantMoney(submittedQuote.total, submittedQuote.currency)
        : estimatedBundleBeforeTax !== null && currency
          ? merchantMoney(estimatedBundleBeforeTax, currency)
          : 'Price needs confirmation';
  const studioApprovalAction = approvalLookupPending
    ? 'Checking request status…'
    : approvalLookupFailed
      ? 'Check approval requests'
      : activeAiApproval?.status === 'CHECKED_OUT'
        ? 'View order'
        : activeAiApproval?.status === 'CANCELLED'
          ? 'Request again'
          : activeAiApproval?.status === 'REJECTED'
            ? 'View decision'
            : activeAiApproval?.status === 'APPROVED'
              ? acceptedQuote
                ? 'Continue to checkout'
                : activeAiApproval.proposalRevision > 1
                  ? 'Review updated quotation'
                  : 'Review quotation'
              : activeAiApproval?.status === 'PENDING'
                ? 'Awaiting business review'
                : 'Request business approval';

  const studioOrderOptions = {
    options,
    measurements: { choices: {} as Record<string, 'later'>, values: {} },
    notes: [
      'Created using Fiza Business AI Studio (design reference; verify feasibility with the business).',
      prompt.trim(),
      ...pieces.map((piece) =>
        pieceInstructions[piece.id]?.trim()
          ? `${piece.name}: ${pieceInstructions[piece.id].trim()}`
          : ''
      ),
      referenceProducts.length
        ? `Reference product IDs: ${referenceProducts
            .map((m) => `${m.product.id} (${nameOf(m.product)})`)
            .join(', ')}`
        : '',
      originalFreeImage && !generatedImage
        ? 'Customer selected a Create Freely visualization as a visual reference only; merchant must confirm feasibility. The image is not uploaded to the Darzee order.'
        : generatedImage
          ? generatedVersion?.isInspiration
            ? 'Customer chose a Collective inspiration image; business must confirm feasibility. This reference is not attached to the Darzee order.'
            : 'Customer selected a saved Fiza design; attach its finalized views to this service order.'
          : '',
    ]
      .filter(Boolean)
      .join(' | '),
  };

  if (reopeningSavedCreation) {
    // Preserve the viewer instead of flashing the entire merchant catalog
    // during async restoration of service, options and saved image metadata.
    return (
      <main
        data-fiza-business-studio="true"
        data-fiza-studio-result="true"
        className="grid min-h-[calc(100dvh-140px)] place-items-center bg-[#F8F9FB] px-5 pb-[calc(6rem+env(safe-area-inset-bottom))]"
      >
        <div className="w-full max-w-xl space-y-4" aria-live="polite">
          <div className="aspect-[4/5] max-h-[55dvh] animate-pulse rounded-3xl bg-[#EEE7F0]" />
          <div className="h-5 w-2/3 animate-pulse rounded-lg bg-[#E7DFE9]" />
          <p className="text-center text-sm font-semibold text-[#766978]">
            Opening your saved Fiza design…
          </p>
        </div>
      </main>
    );
  }

  return (
    <main
      ref={studioScrollRef}
      data-fiza-business-studio="true"
      data-fiza-studio-result={step === 5 ? 'true' : 'false'}
      className={`${step === 5 ? 'h-[calc(100dvh-70px)]' : 'h-[calc(100dvh-120px)]'}
        min-w-0 w-full max-w-full flex-1 overflow-x-hidden overflow-y-auto
        overscroll-contain bg-[#F8F9FB] pb-[calc(94px+env(safe-area-inset-bottom))]
        md:h-[calc(100dvh-85px)]`}
    >
      {/* docs/fiza-studio-header-cart-position-qa-v1.md:
          Studio must not reposition the global header cart; its flex layout owns it. */}
      <div
        className={`mx-auto flex min-h-full w-full min-w-0 flex-col px-4 pt-5 pb-[calc(5rem+env(safe-area-inset-bottom))] md:px-6 ${
          step === 5
            ? 'max-w-[1540px]'
            : step === 1 && !initialCreation
              ? 'max-w-[1380px]'
              : 'max-w-5xl'
        }`}
      >
        {step === 5 && (
          <div className="-mx-4 -mt-5 mb-5 flex items-center justify-between border-b border-[#E9E0EA] bg-white px-4 py-3 md:hidden">
            <button
              type="button"
              onClick={onOpenVersionHistory}
              aria-label="Open version history"
              className="grid h-10 w-10 place-items-center rounded-xl border border-[#E8DDEB] text-[#5F3055]"
            >
              <FaHistory />
            </button>
            <span className="flex items-center gap-2 text-base font-extrabold text-[#241A29]">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-[#5F3055] text-white">
                <FaMagic size={15} />
              </span>
              Fiza AI
            </span>
            <span
              aria-label={`${generationCredits} Fiza Coins`}
              className="flex items-center gap-1.5 rounded-full border border-[#F0E3A6] bg-[#FFF7CD] px-3 py-2 text-xs font-extrabold text-[#7A6600]"
            >
              <FaCoins /> {generationCredits}
            </span>
          </div>
        )}
        {step !== 5 &&
          (step !== 1 ||
            Boolean(initialCreation) ||
            Boolean(initialFreeReference) ||
            Boolean(business)) && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#A16D91]">
                  Fiza · Business AI Studio
                </p>
                <h1 className="mt-1 text-2xl font-extrabold text-[#271C2D]">
                  Create with a real business
                </h1>
                <p className="mt-1 text-sm text-[#877B8A]">
                  Choose their service, imagine it with AI, then order through Darzee.
                </p>
              </div>
              <button
                onClick={onCreateFreely}
                type="button"
                className="rounded-2xl border border-[#DDD2E0] bg-white px-4 py-2.5 text-sm font-bold text-[#5F3055]"
              >
                <FaMagic className="mr-2 inline" /> Create freely
              </button>
            </div>
          )}
        {step === 1 && !initialCreation && !initialFreeReference && !business && (
          <StudioDiscoveryInspiration
            onChoose={(choice) => setInspirationChoice({ ...choice })}
            onCreateFreely={onCreateFreely}
            selectedId={inspirationChoice?.id}
          />
        )}
        {initialFreeReference && step !== 5 && (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-[#E5DBE8] bg-[#F8F3F8] p-3">
            <img
              loading="lazy"
              decoding="async"
              src={initialFreeReference.imageUrl}
              alt="Original freely created design"
              className="h-20 w-16 shrink-0 rounded-xl object-contain"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#8B718D]">Your original design reference</p>
              <p className="truncate text-sm font-extrabold">{initialFreeReference.title}</p>
              <p className="mt-1 text-xs text-[#7A6C7D]">
                Use it with a real Darzee service. No new Fiza generation is required.
              </p>
            </div>
          </div>
        )}
        <nav
          aria-label="Business Studio progress"
          className={`${
            step === 5 ? 'hidden' : 'mt-3'
          } rounded-2xl border border-[#EAE0EA] bg-white px-3 py-2.5`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-[#5F3055]">Step {step} of 5</p>
            <p className="text-xs font-bold text-[#6F6271]">{STEP_TITLES[step - 1]}</p>
          </div>
          <div className="mt-2 flex gap-1.5" aria-hidden="true">
            {STEP_TITLES.map((title, index) => (
              <div
                key={title}
                className={`h-1.5 flex-1 rounded-full ${
                  step >= index + 1 ? 'bg-[#5F3055]' : 'bg-[#EAE2EB]'
                }`}
              />
            ))}
          </div>
          {selectedService && (
            <p className="mt-2 text-xs text-[#8C7C8F]">
              {businessName} · {selectedService.name}
            </p>
          )}
        </nav>
        {step !== 5 && error && (
          <p
            role="alert"
            className="mt-4 rounded-2xl border border-[#F1D6DE] bg-[#FFF6F7] p-3 text-sm text-[#94445A]"
          >
            {error}
          </p>
        )}
        {step !== 5 && notice && (
          <p role="status" className="mt-4 rounded-2xl bg-[#F2F0FF] p-3 text-sm text-[#554AB0]">
            {notice}
          </p>
        )}

        {step === 1 && initialCreation && !selectedService && (
          <div className="mt-5 flex min-h-[52dvh] flex-col items-center justify-center gap-3 rounded-[26px] border border-[#EAE1EB] bg-white p-8 text-center">
            <span className="h-9 w-9 animate-spin rounded-full border-4 border-[#EADFEA] border-t-[#5F3055]" />
            <p className="font-bold text-[#322337]">Opening your saved design…</p>
            <p className="max-w-xs text-xs leading-5 text-[#85758A]">
              Checking the original business and service. The catalog will not briefly replace your
              saved creation.
            </p>
            {error && (
              <div role="alert" className="mt-3 text-xs text-[#975063]">
                {error}
                <button
                  type="button"
                  onClick={() =>
                    void findBusiness(
                      initialCreation.username,
                      initialCreation,
                      undefined,
                      '',
                      initialCreationIntent
                    )
                  }
                  className="ml-2 font-bold underline"
                >
                  Retry
                </button>
              </div>
            )}
          </div>
        )}
        {step === 1 && !initialCreation && (
          <div className={business ? 'hidden' : ''}>
            <BusinessDiscovery
              busy={Boolean(busy)}
              initialFreeReference={initialFreeReference}
              inspirationChoice={inspirationChoice}
              onEditInspiration={() => setInspirationChoice(null)}
              onChooseBusiness={(handle) => {
                setUsernameInput(handle);
                void findBusiness(handle);
              }}
              onChooseService={(handle, service, idea) => {
                setUsernameInput(handle);
                void findBusiness(handle, undefined, service, idea);
              }}
            />
            <section
              className="mt-4 rounded-[22px] border border-[#EBE2EB] bg-white p-4"
              aria-label="Find a business directly"
            >
              <h3 className="text-sm font-bold text-[#5F3055]">
                Already know a business? Search by name or Darzee Store username
              </h3>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  void searchManualBusiness();
                }}
                className="mt-3 flex gap-2"
              >
                <input
                  value={usernameInput}
                  onChange={(event) => setUsernameInput(event.target.value)}
                  placeholder="Business name or @username"
                  aria-label="Search business name or username"
                  autoComplete="off"
                  className="min-w-0 flex-1 rounded-xl border border-[#E4DDE5] px-3 py-3 text-sm"
                />
                <button
                  type="submit"
                  disabled={Boolean(busy) || businessSearchPending}
                  className="rounded-xl bg-[#5F3055] px-4 py-3 text-xs font-bold text-white disabled:opacity-40"
                >
                  <FaSearch className="mr-1 inline" /> Search
                </button>
              </form>
              <p className="mt-2 text-[11px] text-[#887D8D]">
                Partial names work. Choose the correct public business below; we never guess its ID.
              </p>
              <div aria-live="polite" className="mt-2">
                {businessSearchPending && (
                  <p className="text-xs text-[#857589]">Searching businesses…</p>
                )}
                {businessSearchMessage && !businessSearchPending && (
                  <p className="text-xs text-[#766A7B]">{businessSearchMessage}</p>
                )}
                {businessMatches.length > 0 && (
                  <div
                    className="max-h-72 space-y-2 overflow-y-auto"
                    aria-label="Matching businesses"
                  >
                    {businessMatches.map((candidate) => (
                      <button
                        type="button"
                        key={candidate.userName}
                        disabled={Boolean(busy)}
                        onClick={() => {
                          setUsernameInput(candidate.userName);
                          setBusinessSearchMessage('');
                          void findBusiness(candidate.userName);
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#E7DDEA] bg-[#FCFAFC] px-3 py-2.5 text-left text-xs hover:border-[#AA89A8] disabled:opacity-50"
                      >
                        <span className="min-w-0">
                          <strong className="block truncate text-[#37273B]">
                            {candidate.tailorName}
                          </strong>
                          <span className="block truncate text-[#817487]">
                            @{candidate.userName}
                            {candidate.city ? ` · ${candidate.city}` : ''}
                          </span>
                        </span>
                        <span className="shrink-0 font-bold text-[#5F3055]">Open services</span>
                      </button>
                    ))}
                    {businessHasMoreMatches && (
                      <p className="text-[11px] text-[#857589]">
                        Showing the first 12 results. Enter more letters to narrow your search.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {step === 1 && business && (
          <section className="mt-4 rounded-[26px] border border-[#EEE4EE] bg-white p-4 md:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold">Choose a service</h2>
                <p className="mt-1 text-xs text-[#766979]">
                  {businessName} · @{username}
                </p>
              </div>
              {!collectiveReference && (
                <button
                  type="button"
                  onClick={() => {
                    setBusiness(null);
                    setUsername('');
                    setBusinessName('');
                    setServices([]);
                    setProducts([]);
                    setEmptyProductCatalog(false);
                    resetDesign();
                  }}
                  className="shrink-0 rounded-xl border border-[#E0D5E3] px-3 py-2 text-xs font-bold text-[#5F3055]"
                >
                  Change business
                </button>
              )}
            </div>
            <p className="mb-3 text-xs text-[#877B8A]">
              Actual services configured by this Darzee business
            </p>
            {busy === 'catalog' && <p className="text-sm text-[#756978]">Loading catalog…</p>}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {services.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() => void chooseService(item)}
                  className={`overflow-hidden rounded-2xl border text-left ${
                    Number(selectedService?.backendId || selectedService?.id) === Number(item.id)
                      ? 'border-[#5F3055] ring-2 ring-[#5F3055]/15'
                      : 'border-[#E8E0EA]'
                  }`}
                >
                  <div className="grid aspect-[4/3] place-items-center bg-[#F7F4F8]">
                    {photoOf(item) ? (
                      <img
                        src={photoOf(item)}
                        alt=""
                        className="h-full w-full object-contain"
                        loading="lazy"
                      />
                    ) : (
                      <FaShoppingBag className="text-[#A5A0AA]" />
                    )}
                  </div>
                  <div className="p-2.5">
                    <strong className="block text-sm text-[#35263A]">{nameOf(item)}</strong>
                    <small className="text-[11px] text-[#887D8B]">
                      {catalogPriceLabel({ ...item, price: item.price }, currency)}
                    </small>
                    {openingServiceId === String(item.id) && (
                      <span className="mt-1 block text-[11px] font-bold text-[#5F3055]">
                        Opening options…
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
            {!services.length && busy !== 'catalog' && (
              <p className="text-sm text-[#807484]">No public services found for this business.</p>
            )}
            {hasMore && (
              <button
                type="button"
                disabled={Boolean(busy)}
                onClick={() => void loadCatalog(username, catalogPage + 1, false)}
                className="mt-3 rounded-xl border border-[#E2D8E5] px-4 py-2.5 text-xs font-bold text-[#5F3055]"
              >
                Load more services and products
              </button>
            )}
          </section>
        )}

        {step === 2 && selectedService && (
          <section
            className="mt-4 rounded-[26px] border border-[#EEE4EE] bg-white p-4 md:p-6"
            aria-label="Selected service customization"
          >
            <h2 className="text-base font-extrabold">3. Customize {selectedService.name}</h2>
            <p className="mt-1 text-xs text-[#827988]">
              Only this business&apos;s real options. All selections are optional.
            </p>
            {pieces.map((piece) => (
              <div key={piece.id} className="mt-4 rounded-2xl border border-[#EAE3EB] p-3">
                <div className="flex items-center gap-2">
                  {piece.imageUrl && (
                    <img
                      loading="lazy"
                      decoding="async"
                      src={piece.imageUrl}
                      alt=""
                      className="h-11 w-11 rounded-lg object-contain"
                    />
                  )}
                  <strong className="text-sm">{piece.name}</strong>
                </div>
                {(config[piece.id]?.optionGroups || []).map((group: any, i: number) => {
                  const key = `${piece.id}:${groupId(group, i)}`;
                  const type = groupType(group);
                  const vals = valuesOf(group);
                  const selection = options[key];

                  return (
                    <div key={key} className="mt-3 border-t border-[#F0ECF1] pt-3">
                      <label className="block text-sm font-semibold">
                        {String(group?.key || group?.name || group?.label || `Option ${i + 1}`)}
                        {(type === 'text' || type === 'counter') &&
                          studioOptionUnitPrice(group) !== 0 && (
                            <span className="ml-2 text-xs font-medium text-[#5F3055]">
                              {studioOptionUnitPrice(group) > 0 ? '+' : '−'}
                              {merchantMoney(Math.abs(studioOptionUnitPrice(group)), currency)}
                              {type === 'counter' ? ' each' : ''}
                            </span>
                          )}
                      </label>
                      {type === 'text' ? (
                        <input
                          aria-label="Optional option details"
                          value={String(selection || '')}
                          onChange={(e) =>
                            setOptions((curr) => ({ ...curr, [key]: e.target.value }))
                          }
                          className="mt-2 w-full rounded-xl border border-[#E6DEEA] px-3 py-2.5 text-sm"
                        />
                      ) : type === 'counter' ? (
                        <input
                          type="number"
                          min={0}
                          value={Number(selection || 0)}
                          onChange={(e) =>
                            setOptions((curr) => ({
                              ...curr,
                              [key]: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="mt-2 w-24 rounded-xl border border-[#E6DEEA] px-3 py-2.5 text-sm"
                        />
                      ) : (
                        <div
                          className="fiza-option-strip mt-2 flex gap-2.5 overflow-x-auto overscroll-x-contain px-1 pb-3 pt-1"
                          role="group"
                          aria-label={String(
                            group?.key || group?.name || group?.label || 'Options'
                          )}
                        >
                          {vals.map((value: any, index: number) => {
                            const id = valueId(value, index);
                            const picked = Array.isArray(selection)
                              ? selection.includes(id)
                              : selection === id;
                            const extra = studioOptionValuePrice(value);

                            return (
                              <button
                                type="button"
                                key={id}
                                onClick={() =>
                                  setOptions((curr) => {
                                    const previous = curr[key];
                                    const selectedValues: string[] = Array.isArray(previous)
                                      ? (previous as string[])
                                      : [];

                                    return {
                                      ...curr,
                                      [key]:
                                        type === 'multi'
                                          ? selectedValues.includes(id)
                                            ? selectedValues.filter((x) => x !== id)
                                            : [...selectedValues, id]
                                          : previous === id
                                            ? ''
                                            : id,
                                    };
                                  })
                                }
                                className={`flex min-h-[72px] shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5F3055] ${
                                  picked
                                    ? 'border-[#5F3055] bg-[#F5EEF6] text-[#5F3055]'
                                    : 'border-[#DDD8E2] bg-white hover:border-[#A88BAC]'
                                }`}
                              >
                                {value?.image_url && (
                                  <img
                                    src={value.image_url}
                                    alt=""
                                    loading="lazy"
                                    className="h-14 w-14 shrink-0 rounded-lg bg-[#F8F5FA] object-contain sm:h-16 sm:w-16"
                                  />
                                )}
                                <span className="flex flex-col items-start gap-0.5">
                                  <span>{valueName(value, index)}</span>
                                  <span className="text-[10px] font-medium text-[#726275]">
                                    {extra > 0
                                      ? `+${merchantMoney(extra, currency)}`
                                      : extra < 0
                                        ? `−${merchantMoney(Math.abs(extra), currency)}`
                                        : 'Included'}
                                  </span>
                                </span>
                                {picked && <FaCheckCircle />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
                {!config[piece.id]?.optionGroups?.length && (
                  <p className="mt-2 text-xs text-[#918694]">
                    No selectable options from the public catalog for this piece.
                  </p>
                )}
                <div className="mt-3 border-t border-[#F0ECF1] pt-3">
                  <label
                    htmlFor={`piece-instructions-${piece.id}`}
                    className="block text-xs font-bold text-[#5F3055]"
                  >
                    Instructions for {piece.name}
                  </label>
                  <StudioAutoTextarea
                    id={`piece-instructions-${piece.id}`}
                    value={pieceInstructions[piece.id] || ''}
                    onChange={(value) =>
                      setPieceInstructions((current) => ({
                        ...current,
                        [piece.id]: value,
                      }))
                    }
                    placeholder="Describe how you want the selected products or materials used for this piece…"
                    className="mt-2"
                  />
                  <p className="mt-1 text-[11px] text-[#887E8C]">
                    Sent to Fiza for visualization. Do not include sensitive personal details.
                  </p>
                </div>
                <div className="mt-3 border-t border-[#F0ECF1] pt-3">
                  <p className="text-xs font-bold text-[#5F3055]">
                    Optional reference image for {piece.name}
                  </p>
                  <p className="mt-1 text-[11px] text-[#82788A]">
                    Fiza currently accepts two visual references per design. Upload a style photo
                    for this piece using the existing Fiza image uploader.
                  </p>
                  <div className="mt-2">
                    <BulkImageUploadField
                      type="file"
                      placeholder={`Reference for ${piece.name}`}
                      accept="image/*"
                      maxUpload={1}
                      multiple
                      fileTypeRequired={false}
                      disabled={!pieceImages[piece.id]?.length && pieceReferences.length >= 2}
                      value={pieceImages[piece.id] || []}
                      onChange={(value) =>
                        setPieceImages((current) => ({
                          ...current,
                          [piece.id]: Array.isArray(value) ? value : [value],
                        }))
                      }
                    />
                  </div>
                  {!pieceImages[piece.id]?.length && pieceReferences.length >= 2 && (
                    <p className="mt-1 text-xs text-[#9B624E]">
                      Two visual references already selected. Remove one to upload for this piece.
                    </p>
                  )}
                </div>
              </div>
            ))}
          </section>
        )}

        {step === 3 && selectedService && (
          <section className="mt-4 rounded-[26px] border border-[#EEE4EE] bg-white p-4 md:p-6">
            <h2 className="text-base font-extrabold">Choose materials (optional)</h2>
            <p className="mt-1 text-xs leading-5 text-[#817588]">
              Add materials from this business, or create a design using your own ideas and
              reference photos. Materials are not required.
            </p>
            <div className="mt-3 flex gap-2">
              <input
                type="search"
                value={productSearch}
                onChange={(event) => setProductSearch(event.target.value)}
                placeholder="Search this business's products"
                aria-label="Search catalog products"
                className="min-w-0 flex-1 rounded-xl border border-[#DDD6E1] bg-white p-3 text-sm"
              />
              <select
                aria-label="Filter product category"
                value={productCategory}
                onChange={(event) => setProductCategory(event.target.value)}
                className="max-w-[38%] rounded-xl border border-[#DDD6E1] bg-white px-2 text-xs"
              >
                <option value="all">All categories</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
            {selectedProducts.length > 0 && (
              <div className="mt-4 rounded-2xl border border-[#E9DFEA] bg-[#F9F5FA] p-3">
                <p className="text-xs font-bold text-[#5F3055]">
                  Selected materials · {selectedProducts.length}
                </p>
                <div className="fiza-option-strip mt-2 flex gap-2 overflow-x-auto px-1 pb-3 pt-1">
                  {selectedProducts.map((choice) => (
                    <button
                      type="button"
                      key={choice.id}
                      onClick={() => setFocusedProductId(choice.id)}
                      className="flex max-w-[180px] shrink-0 items-center gap-2 rounded-xl border border-[#E5D8E5] bg-white p-2 text-left"
                    >
                      {photoOf(choice.product) ? (
                        <img
                          loading="lazy"
                          decoding="async"
                          src={photoOf(choice.product)}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-md object-contain"
                        />
                      ) : (
                        <FaImage className="shrink-0 text-[#9B8D9D]" />
                      )}
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-bold">
                          {nameOf(choice.product)}
                        </span>
                        <span className="block text-[10px] text-[#827388]">
                          {choice.mode === 'order' ? 'In order review' : 'Design reference'}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {filteredProducts.map((product) => {
                const choice = chosenMaterials[String(product.id)];

                return (
                  <button
                    type="button"
                    key={product.id}
                    onClick={() => setFocusedProductId(String(product.id))}
                    aria-label={`Configure ${nameOf(product)}`}
                    className={`overflow-hidden rounded-2xl border bg-white text-left shadow-sm transition active:scale-[0.99] ${
                      choice ? 'border-[#5F3055] ring-1 ring-[#5F3055]/20' : 'border-[#E5DFE8]'
                    }`}
                  >
                    <div className="relative grid aspect-[16/11] place-items-center bg-[#F9F7FA]">
                      <FaImage aria-hidden="true" className="text-xl text-[#B0A5B2]" />
                      {photoOf(product) && (
                        <img
                          src={photoOf(product)}
                          alt=""
                          loading="lazy"
                          onError={(event) => {
                            event.currentTarget.style.display = 'none';
                          }}
                          className="absolute inset-0 h-full w-full bg-[#F9F7FA] object-contain"
                        />
                      )}
                      {choice && (
                        <FaCheckCircle
                          aria-label="Selected"
                          className="absolute right-2 top-2 text-lg text-[#5F3055]"
                        />
                      )}
                    </div>
                    <div className="p-2">
                      <strong className="block min-h-[2.3em] line-clamp-2 text-xs leading-4">
                        {nameOf(product)}
                      </strong>
                      <p className="mt-1 text-[11px] text-[#807685]">
                        {catalogPriceLabel({ ...product, price: product.price }, currency)}
                      </p>
                      <span className="mt-1 block text-[11px] font-bold text-[#5F3055]">
                        {choice ? 'Edit selection →' : 'Choose product →'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
            {productSearch.trim() && materialSearch.loading && (
              <p role="status" className="mt-3 text-xs">Searching materials…</p>
            )}
            {productSearch.trim() && materialSearch.error && (
              <p role="alert" className="mt-3 text-xs text-red-700">
                Unable to search materials.{' '}
                <button type="button" onClick={materialSearch.retry} className="underline">
                  Retry
                </button>
              </p>
            )}
            {!materialSearch.loading && !materialSearch.error && (materialRows.length > 0 || Boolean(productSearch.trim())) && filteredProducts.length === 0 && (
              <p className="mt-4 text-sm text-[#827588]">
                No matching materials on the loaded pages.
              </p>
            )}
            {!products.length && !productSearch.trim() && (
              <p className="mt-3 text-xs text-[#817588]">
                {emptyProductCatalog
                  ? 'This business has no materials listed. Continue with your own design.'
                  : 'No materials loaded yet. You can continue without them.'}
              </p>
            )}
            {(productSearch.trim() ? materialSearch.hasMore : hasMore) && (
              <button
                type="button"
                disabled={Boolean(busy) || materialSearch.loading}
                onClick={() => {
                  if (productSearch.trim()) {
                    materialSearch.loadMore();
                  } else {
                    void loadCatalog(username, catalogPage + 1, false);
                  }
                }}
                className="mt-4 w-full rounded-xl border border-[#DDD5DF] px-4 py-3 text-xs font-bold text-[#5F3055] disabled:opacity-40"
              >
                Load more materials
              </button>
            )}
            <p className="mt-3 text-xs text-[#82788A]">
              <strong>Design reference:</strong> free visual inspiration.{' '}
              <strong>Include in order:</strong> choose a real in-stock variant and quantity now,
              then confirm separately during Darzee cart review. Any merchant product can apply to
              several service pieces. Merchant compatibility is not automatically verified.
            </p>
          </section>
        )}

        {step === 4 && selectedService && (
          <section className="mt-4 rounded-[26px] border border-[#EEE4EE] bg-white p-4 md:p-6">
            {busy === 'generate' ? (
              <StudioGenerationLoading itemName={selectedService.name} />
            ) : (
              <>
                <h2 className="text-base font-extrabold">4. Review & generate</h2>
                <div className="mt-3 rounded-xl border border-[#E8E0EA] bg-[#FAF8FA] p-3">
                  <p className="text-sm font-bold">{selectedService.name}</p>
                  <p className="mt-1 text-xs text-[#716776]">
                    {pieces.length} service piece{pieces.length === 1 ? '' : 's'} ·{' '}
                    {selectedProducts.length} selected catalog item
                    {selectedProducts.length === 1 ? '' : 's'}
                  </p>
                  {pieces.map((piece) => (
                    <div key={piece.id} className="mt-2 border-t border-[#EAE2EB] pt-2">
                      <p className="text-xs font-bold">{piece.name}</p>
                      {pieceInstructions[piece.id]?.trim() && (
                        <p className="mt-1 whitespace-pre-wrap text-xs text-[#6D6270]">
                          {pieceInstructions[piece.id]}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-[#837588]">
                        {selectedProducts
                          .filter((choice) => materialPieceIds(choice).includes(piece.id))
                          .map((choice) => nameOf(choice.product))
                          .join(', ') || 'No assigned catalog products'}
                      </p>
                    </div>
                  ))}
                  {selectedProducts.length > 0 && (
                    <div className="mt-3 space-y-2 border-t border-[#EAE2EB] pt-3">
                      <p className="text-xs font-bold">Selected product variants</p>
                      {selectedProducts.map((choice) => {
                        const variant = selectedSellableVariant(choice.product, choice.variantId);
                        const unit = merchantProductUnit(choice.product, variant);
                        const amount = Number(variant?.price ?? variant?.selling_price);
                        const included = choice.mode === 'order';

                        return (
                          <div key={choice.id} className="flex justify-between gap-3 text-xs">
                            <div className="min-w-0">
                              <p className="font-semibold">{nameOf(choice.product)}</p>
                              <p className="text-[#847989]">
                                {variant ? variantDescription(variant) : 'Variant not selected'}
                                {' · '}
                                {included
                                  ? `${choice.quantity || 1} ${unit || 'units'}`
                                  : 'Visual reference'}
                              </p>
                            </div>
                            <p className="shrink-0 font-bold">
                              {included && variant && Number.isFinite(amount)
                                ? merchantMoney(amount * (choice.quantity || 1), currency)
                                : included
                                  ? 'Price pending'
                                  : 'Not charged'}
                            </p>
                          </div>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => goToStep(3)}
                        className="text-xs font-bold text-[#5F3055] underline"
                      >
                        Edit catalog products
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => goToStep(2)}
                    className="mt-3 text-xs font-bold text-[#5F3055] underline"
                  >
                    Edit service and piece instructions
                  </button>
                  <div className="mt-3 border-t border-[#E3D8E4] pt-3">
                    <p className="text-xs font-bold text-[#5F3055]">Selected option pricing</p>
                    {optionCharges.map((charge) => (
                      <div key={charge.key} className="mt-2 flex justify-between gap-2 text-xs">
                        <span>
                          {charge.pieceName} · {charge.label}
                        </span>
                        <span className="shrink-0 font-bold">
                          {charge.price >= 0 ? '+' : '−'}
                          {merchantMoney(Math.abs(charge.price), currency)}
                        </span>
                      </div>
                    ))}
                    {!optionCharges.length && (
                      <p className="mt-2 text-xs text-[#847688]">No priced extras selected.</p>
                    )}
                    <div className="mt-3 flex justify-between gap-2 border-t border-[#E7DEE8] pt-2 text-sm">
                      <span className="font-bold">Estimated service price</span>
                      <strong>
                        {estimatedServicePrice !== null
                          ? merchantMoney(estimatedServicePrice, currency)
                          : 'Price needs confirmation'}
                      </strong>
                    </div>
                    <p className="mt-1 text-[11px] text-[#8E8190]">
                      Estimate only. Product charges, taxes and delivery are separate; Darzee
                      confirms payable amounts at checkout.
                    </p>
                  </div>
                </div>
                <div className="mt-4 rounded-2xl border border-[#E7DDE8] bg-[#FAF7FA] p-3">
                  <p className="text-sm font-extrabold text-[#33263B]">
                    How should Fiza show this creation?
                  </p>
                  <p className="mt-1 text-xs text-[#746978]">
                    The preview follows the item category. A personal photo is never used
                    automatically.
                  </p>
                  <div
                    className="mt-3 flex flex-wrap gap-2"
                    role="group"
                    aria-label="AI image presentation"
                  >
                    {(
                      [
                        { id: 'generic', label: 'Use a generic model' },
                        { id: 'item-only', label: 'Show item only' },
                        ...(studioSubjectIsWearable(
                          selectedService?.category_name || selectedService?.category,
                          selectedService?.name
                        )
                          ? [{ id: 'my-photo', label: 'Use my profile picture' }]
                          : []),
                      ] as Array<{ id: StudioVisualMode; label: string }>
                    ).map((choice) => (
                      <button
                        key={choice.id}
                        type="button"
                        aria-pressed={visualMode === choice.id}
                        onClick={() => setVisualMode(choice.id)}
                        disabled={
                          choice.id === 'my-photo' &&
                          !studioVisualContext({
                            title: String(selectedService?.name || ''),
                            category: String(
                              selectedService?.category_name || selectedService?.category || ''
                            ),
                            mode: 'my-photo',
                            profile: visualProfile,
                          }).photoAvailable
                        }
                        className={`rounded-full border px-3 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40 ${
                          visualMode === choice.id
                            ? 'border-[#5F3055] bg-[#5F3055] text-white'
                            : 'border-[#E1D5E1] bg-white text-[#5F3055]'
                        }`}
                      >
                        {choice.label}
                      </button>
                    ))}
                  </div>
                  {visualMode === 'my-photo' && (
                    <p className="mt-2 text-xs leading-5 text-[#8B4B57]">
                      Your saved profile photo and body details may be stored in the generated
                      version and may be exposed if you share it. Only select this if you consent.
                      {!visualProfile?.profilePicture?.length && ' Add a profile picture first.'}
                    </p>
                  )}
                  {!studioSubjectIsWearable(
                    selectedService?.category_name || selectedService?.category,
                    selectedService?.name
                  ) && (
                    <p className="mt-2 text-xs text-[#706677]">
                      Furniture and other non-wearable creations are shown without a person.
                    </p>
                  )}
                </div>
                {pieces.some((piece) => config[piece.id]?.measurements?.length) && (
                  <details className="mt-3 rounded-2xl border border-[#E7DDE8] bg-white p-3">
                    <summary className="cursor-pointer text-sm font-extrabold text-[#3F3044]">
                      Measurements &amp; dimensions (optional)
                    </summary>
                    <p className="mt-2 text-xs leading-5 text-[#766B7B]">
                      Only fields configured for this service&apos;s pieces are shown. Dimensions are
                      for visual proportions, never labels on the generated image.
                    </p>
                    {pieces.map((piece) => (
                      <div key={piece.id} className="mt-3 border-t border-[#EEE7EE] pt-3">
                        <p className="text-xs font-bold">{piece.name}</p>
                        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                          {(config[piece.id]?.measurements || []).map(
                            (measurement: any, index: number) => {
                              const id = String(measurement?.id || measurement?.name || index);
                              const key = `${piece.id}:${id}`;
  
                              return (
                                <label key={key} className="text-xs text-[#635769]">
                                  {measurement?.name ||
                                    measurement?.label ||
                                    `Dimension ${index + 1}`}
                                  <span className="ml-1 text-[#928694]">
                                    {measurement?.unit || ''}
                                  </span>
                                  <input
                                    value={visualMeasurements[key] || ''}
                                    inputMode="decimal"
                                    onChange={(event) =>
                                      setVisualMeasurements((current) => ({
                                        ...current,
                                        [key]: event.target.value,
                                      }))
                                    }
                                    placeholder="Optional"
                                    className="mt-1 w-full rounded-xl border border-[#DFD3E0] px-3 py-2 text-sm"
                                  />
                                </label>
                              );
                            }
                          )}
                          {!config[piece.id]?.measurements?.length && (
                            <p className="col-span-2 text-xs text-[#8B7D8B]">
                              No public measurement fields configured for this piece.
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                    <label className="mt-3 flex items-start gap-2 text-xs leading-5 text-[#67596B]">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={useVisualMeasurements}
                        onChange={(event) => setUseVisualMeasurements(event.target.checked)}
                      />
                      Include these dimensions in the AI generation request. They may be retained in
                      image history; don&apos;t share sensitive measurements.
                    </label>
                  </details>
                )}
                <label className="mt-3 block text-xs font-bold text-[#6E5E70]">
                  Anything else you want to create?
                </label>
                <StudioAutoTextarea
                  value={prompt}
                  onChange={setPrompt}
                  placeholder="Colors, style, finish, and anything you want the business to know…"
                  className="mt-2"
                />
                {originalFreeImage && (
                  <button
                    type="button"
                    onClick={() => goToStep(5)}
                    className="mt-3 w-full rounded-2xl border border-[#5F3055] bg-[#F8F1F7] px-4 py-3 text-sm font-bold text-[#5F3055]"
                  >
                    Use original design as reference · 0 coins
                  </button>
                )}
                <label
                  htmlFor="studio-main-count"
                  className="mt-3 block text-xs font-bold text-[#6E5E70]"
                >
                  How many main design versions?
                </label>
                <select
                  id="studio-main-count"
                  value={mainImageCount}
                  onChange={(event) => setMainImageCount(Number(event.target.value))}
                  disabled={Boolean(busy)}
                  className="mt-2 w-full rounded-xl border border-[#E4D9E6] bg-white px-3 py-3 text-sm"
                >
                  {[1, 2, 3, 4].map((count) => (
                    <option key={count} value={count}>
                      {count} {count === 1 ? 'version' : 'versions'}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-xs text-[#887B89]">
                  Each main version starts its own independent views. Up to
                  {mainImageCount * generatingCost} Fiza Coins for {mainImageCount}
                  {mainImageCount === 1 ? ' request' : ' sequential requests'}. Uses the existing
                  Fiza generator · {generatingCost} coin per version. Maximum two visual references,
                  prioritizing uploaded piece images over product photos. These are AI previews, not
                  merchant-approved designs or Darzee order attachments. Balance:{' '}
                  {generationCredits} coins.
                </p>

              </>
            )}
          </section>
        )}

        {step === 5 && selectedService && (
          <div className="w-full min-w-0 space-y-4 lg:grid lg:grid-cols-[minmax(190px,225px)_minmax(0,1fr)_minmax(290px,340px)] lg:items-start lg:gap-4 lg:space-y-0 2xl:gap-5">
            <aside
              aria-label="Design history and saved views"
              className="hidden lg:flex lg:sticky lg:top-4 lg:col-start-1 lg:row-start-1 lg:max-h-[calc(100dvh-120px)] lg:min-w-0 lg:flex-col lg:overflow-hidden lg:rounded-[24px] lg:border lg:border-[#E8DDE8] lg:bg-white lg:p-3"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#EEE7EE] pb-3">
                <h3 className="text-sm font-extrabold text-[#3D2C40]">Design history</h3>
                <button
                  type="button"
                  onClick={onOpenVersionHistory}
                  className="rounded-lg border border-[#E6D9E7] px-2 py-1.5 text-[11px] font-bold text-[#5F3055]"
                >
                  View all
                </button>
              </div>
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pt-3">
                {generatedVersion?.imageUrl && (
                  <div className="rounded-xl border border-[#EDE4ED] bg-[#FAF7FA] p-2">
                    <p className="mb-2 text-xs font-extrabold text-[#5F3055]">Main design</p>
                    <img
                      src={generatedVersion.imageUrl}
                      alt={selectedService.name + ' main design'}
                      loading="lazy"
                      className="mx-auto h-36 w-full rounded-lg object-contain"
                    />
                  </div>
                )}
                {viewHistories.map((group) => {
                  const current = extraViews.find((view) => view.viewKey === group.key);

                  return (
                    <div key={group.key}>
                      <p className="mb-2 text-xs font-extrabold text-[#6A536D]">{group.label}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {group.versions.map((version) => (
                          <button
                            key={version.id}
                            type="button"
                            aria-pressed={current?.id === version.id}
                            onClick={() => {
                              const parentId = generatedVersion?.versionId;

                              if (!parentId || generatedVersion?.isInspiration) {
                                return;
                              }
                              selectStudioViewVersion(parentId, group.key, version.id);
                              setExtraViews(readStudioExtraViews(parentId));
                              setViewHistories(readStudioViewGroups(parentId));
                            }}
                            className={`flex items-center gap-1.5 rounded-lg border p-1.5 text-[11px] font-bold ${
                              current?.id === version.id
                                ? 'border-[#5F3055] bg-[#F3E8F3] text-[#5F3055]'
                                : 'border-[#E4D9E6] bg-white text-[#6B5C70]'
                            }`}
                          >
                            <img
                              src={version.imageUrl}
                              alt=""
                              loading="lazy"
                              className="h-10 w-8 rounded-md object-contain"
                            />
                            <span>V{version.ordinal}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {versions.length > 1 && (
                  <div>
                    <p className="mb-2 text-xs font-extrabold text-[#6A536D]">
                      Previous main versions
                    </p>
                    <div className="space-y-2">
                      {versions.map((version) => (
                        <button
                          key={version.versionId || version.savedAt}
                          type="button"
                          onClick={() =>
                            void chooseService(selectedService, username, undefined, version)
                          }
                          className="flex w-full items-center gap-2 rounded-xl border border-[#E9DFE9] p-2 text-left"
                        >
                          <img
                            src={version.imageUrl}
                            alt=""
                            loading="lazy"
                            className="h-16 w-12 rounded-lg object-contain"
                          />
                          <span className="text-[11px] font-bold text-[#64546A]">
                            {new Date(version.savedAt).toLocaleDateString()}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {viewHistories.length === 0 && versions.length <= 1 && (
                  <p className="text-xs leading-5 text-[#8A7B8D]">
                    Generate more views to compare them here.
                  </p>
                )}
              </div>
            </aside>
            <section className="min-w-0 rounded-[26px] border border-[#EEE4EE] bg-white p-2 md:p-4 lg:col-start-2 lg:row-start-1">
              <div className="mb-2 flex items-center justify-between gap-3 px-2">
                <span className="text-[11px] font-bold text-[#88788B]">AI visual reference</span>
                <button
                  type="button"
                  onClick={() => goToStep(4)}
                  className="rounded-xl border border-[#E5D9E6] px-3 py-2 text-xs font-bold text-[#5F3055]"
                >
                  Edit configuration
                </button>
              </div>
              <h2 className="px-2 text-base font-extrabold">
                {reviewingCollectiveDesign ? 'Review this Collective design' : selectedService.name}
              </h2>
              <p className="mt-1 px-2 text-[11px] text-[#857989]">
                {reviewingCollectiveDesign
                  ? 'Original creator’s design · Availability unconfirmed'
                  : originalFreeImage && !generatedImage
                    ? 'Original Create Freely reference · No regeneration required'
                    : 'Your saved Fiza creation'}
              </p>
              {reviewingCollectiveDesign && collectiveIssues.length > 0 && (
                <div
                  role="alert"
                  className="mt-3 rounded-xl border border-[#EDCFC9] bg-[#FFF7F3] p-3 text-xs text-[#955246]"
                >
                  <p className="font-bold">
                    Original design cannot currently be reproduced as selected:
                  </p>
                  {collectiveIssues.map((issue, index) => (
                    <p key={index} className="mt-1">
                      • {issue}
                    </p>
                  ))}
                  <p className="mt-2">
                    Customize the design or ask the merchant to confirm alternatives.
                  </p>
                </div>
              )}
              {(generatedVersion?.imageUrl || originalFreeImage) && (
                <div className="mt-2 rounded-2xl border border-[#E9E0EA] bg-white p-1 md:p-2">
                  <StudioDesignGallery
                    title={selectedService.name}
                    views={[
                      {
                        id: 'main',
                        label: 'Front · full view',
                        imageUrl: generatedVersion?.imageUrl || originalFreeImage,
                      },
                      ...extraViews,
                    ]}
                    viewHistories={viewHistories}
                    desktopCompact
                    generating={viewProgress}
                    focusViewKey={initialHistoryFocus?.viewKey}
                    focusVersionId={initialHistoryFocus?.imageId}
                    onSelectVersion={(viewKey, versionId) => {
                      const parentId = generatedVersion?.versionId;

                      if (!parentId || generatedVersion?.isInspiration) {
                        return;
                      }
                      selectStudioViewVersion(parentId, viewKey, versionId);
                      setExtraViews(readStudioExtraViews(parentId));
                      setViewHistories(readStudioViewGroups(parentId));
                    }}
                  />
                  {viewBatchFeedback && (
                    <p
                      role="alert"
                      className="mt-2 rounded-xl bg-[#FFF6F7] px-3 py-2 text-xs text-[#985166]"
                    >
                      {viewBatchFeedback}
                    </p>
                  )}
                  {viewHistoryError && (
                    <p role="status" className="mt-2 px-1 text-[11px] text-[#816879]">
                      {viewHistoryError}
                    </p>
                  )}
                  <p className="mt-2 px-1 text-[11px] leading-4 text-[#817384]">
                    AI visual reference, not a merchant-approved specification. Swipe to see
                    generated views; the merchant must confirm the design.
                  </p>
                </div>
              )}
            </section>
            <aside
              aria-label="Studio actions and ordering"
              className="min-w-0 space-y-4 rounded-[26px] border border-[#E8DDE8] bg-white p-3 lg:col-start-3 lg:row-start-1 lg:p-4"
            >
              {/* Primary CTA first; merchant checkout checks stay intact. */}
              <section className="rounded-[20px] border border-[#E7D9E7] bg-[#FCF8FC] p-4">
                <h2 className="text-base font-extrabold">Order through Darzee</h2>
                {savedAiDesignRequiresApproval && (
                  <div className="mt-3 rounded-xl border border-[#E7D9E7] bg-white p-3">
                    <p className="text-[11px] font-semibold text-[#776578]">
                      {activeQuote
                        ? 'Business quotation'
                        : submittedQuote
                          ? 'Darzee-calculated request price'
                          : 'Estimated service price'}
                    </p>
                    <p className="mt-1 text-base font-extrabold text-[#39233A]">
                      {studioApprovalPrice}
                    </p>
                    {!activeQuote &&
                      (orderProducts.length > 0 ||
                        (submittedQuote?.materialsSubtotal || 0) > 0) && (
                        <div className="mt-2 space-y-1 text-xs text-[#776578]">
                          <div className="flex justify-between gap-2">
                            <span>Service and Options</span>
                            <span>
                              {submittedQuote?.serviceBaseSubtotal != null
                                ? merchantMoney(
                                    submittedQuote.serviceBaseSubtotal +
                                      (submittedQuote.optionsPrice || 0),
                                    submittedQuote.currency || currency
                                  )
                                : estimatedServicePrice != null
                                  ? merchantMoney(estimatedServicePrice, currency)
                                  : 'Review needed'}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span>Purchased materials</span>
                            <span>
                              {submittedQuote?.materialsSubtotal != null
                                ? merchantMoney(
                                    submittedQuote.materialsSubtotal,
                                    submittedQuote.currency || currency
                                  )
                                : estimatedPurchasedMaterials != null
                                  ? merchantMoney(estimatedPurchasedMaterials, currency)
                                  : 'Price unavailable'}
                            </span>
                          </div>
                          <p className="text-[10px]">
                            The initial total is indicative; product taxes require business
                            confirmation.
                          </p>
                        </div>
                      )}
                    <p className="mt-1 text-[11px] leading-4 text-[#877787]">
                      {activeQuote
                        ? 'Review the business proposal before accepting. No payment yet.'
                        : submittedQuote?.ready
                          ? 'Final terms are confirmed by the business. Delivery may be additional.'
                          : 'Service and purchased fabric estimates included when available. Product taxes, delivery and final terms require business confirmation.'}
                    </p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={
                    savedAiDesignRequiresApproval
                      ? activeAiApproval || approvalLookupFailed
                        ? () => {
                            setApprovalActionError('');
                            setAiApprovalDraft(null);
                            setAiApprovalOpen(true);
                          }
                        : openCustomerAiApproval
                      : reviewServiceWithMaterials
                  }
                  disabled={
                    !merchant.customerSafe ||
                    !selectedService ||
                    !collectiveShopReady ||
                    (savedAiDesignRequiresApproval && approvalLookupPending)
                  }
                  className="mt-3 w-full rounded-2xl bg-[#5F3055] px-4 py-3.5 text-sm font-extrabold text-white disabled:opacity-40"
                >
                  <FaShoppingBag className="mr-2 inline" />
                  {savedAiDesignRequiresApproval
                    ? studioApprovalAction
                    : reviewingCollectiveDesign
                      ? 'Review design with this business'
                      : 'Buy with this business · Review service'}
                </button>
                {savedAiDesignRequiresApproval && approvalActionError && (
                  <p
                    role="alert"
                    className="mt-2 rounded-xl bg-[#FFF6F7] p-3 text-xs text-[#94445A]"
                  >
                    {approvalActionError}
                  </p>
                )}
                {savedAiDesignRequiresApproval && activeAiApproval && (
                  <p className="mt-2 text-[11px] text-[#867A88]">
                    Request #{activeAiApproval.id} · {activeAiApproval.status.replace('_', ' ')}.
                    Select the button to see the latest business decision.
                  </p>
                )}
                {FIZA_AI_APPROVAL_ENABLED && (
                  <p className="mt-2 text-[11px] text-[#867A88]">
                    The business confirms the proposal before checkout. No payment is taken when you
                    submit a design.
                  </p>
                )}
                <p className="mt-1 text-xs text-[#887B89]">
                  {reviewingCollectiveDesign
                    ? 'Review this merchant’s current service with the creator’s fixed public options. Your own measurements and quantity are entered separately; this is not a guaranteed exact-design fulfillment.'
                    : 'Review the real service and your selected options in the existing Fiza shopping sheet. Measurements may be added later.'}
                </p>
                {orderProducts.length > 0 && (
                  <p className="mt-2 rounded-xl bg-[#FFF8E9] p-3 text-xs text-[#866638]">
                    Selected purchase-ready materials are included with the service when you choose
                    Add to cart or Quick checkout. Opening Review Service does not change your saved
                    cart. Both checkout paths keep the service and materials together.
                  </p>
                )}

                {orderProducts.length > 0 && (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs font-bold text-[#635466]">
                      Selected purchased material variants
                    </p>
                    {orderProducts.map((choice) => {
                      const variant = selectedSellableVariant(choice.product, choice.variantId);
                      const ready = materialReadyForReview(choice.product, choice);
                      const inCart = cartItems.some(
                        (line) =>
                          line.merchant.username === merchant.username &&
                          String(line.item.id) ===
                            String(choice.product.backendId || choice.product.id) &&
                          Number((line.configuration as any)?.backendVariantId) ===
                            Number(choice.variantId)
                      );

                      return (
                        <div
                          key={choice.product.id}
                          className="rounded-xl border border-[#E5DAE7] p-3"
                        >
                          <p className="text-sm font-bold">{nameOf(choice.product)}</p>
                          <p className="mt-1 text-xs text-[#766C7A]">
                            {variant ? variantDescription(variant) : 'Variant not selected'}
                            {' · '}Quantity {choice.quantity || 1}
                            {' · '}
                            {materialPieceIds(choice)
                              .map((id) => pieces.find((piece) => piece.id === id)?.name || id)
                              .join(', ') || 'Overall'}
                          </p>
                          <button
                            type="button"
                            disabled={!ready || Boolean(busy) || inCart}
                            onClick={() => void openOrderProduct(choice)}
                            className="mt-2 rounded-lg bg-[#F4EAF2] px-3 py-2 text-xs font-bold text-[#5F3055] disabled:opacity-40"
                          >
                            {inCart
                              ? 'In cart ✓'
                              : ready
                                ? 'Review material separately →'
                                : 'Variant unavailable'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
                <p className="mt-3 text-xs text-[#7B6E7E]">
                  This service order belongs to @{merchant.username}. A design created for a
                  specific business cannot be purchased from another merchant.
                </p>
                {!collectiveShopReady && reviewingCollectiveDesign && (
                  <p className="mt-2 text-xs text-[#965C4B]">
                    Shopping this saved configuration is unavailable until its original choices are
                    verified. Choose Customize this design to create an updated version.
                  </p>
                )}
                {!merchant.customerSafe && (
                  <p className="mt-2 text-xs text-[#986452]">
                    This business is not yet marked safe for public checkout.
                  </p>
                )}
              </section>
              <hr className="border-0 border-t border-[#EEE7EE]" />
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#3D2C40]">Design tools</h3>
                <span className="rounded-full bg-[#F7F0F7] px-2 py-1 text-[10px] font-semibold text-[#725B75]">
                  {selectedService.name}
                </span>
              </div>
              {(generatedVersion?.imageUrl || originalFreeImage) && (
                <div className="space-y-3">
                  <div
                    data-testid="studio-view-tools"
                    className="mt-3 border-t border-[#EEE7EE] pt-3"
                  >
                    <p className="text-xs font-bold text-[#5F3055]">
                      Generate another view · {generatingCost} coin each
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {defaultViewRequests(pieces).map((request) => (
                        <button
                          type="button"
                          key={request.key}
                          disabled={
                            !canGenerateMoreViews ||
                            Boolean(viewBusy) ||
                            publishing ||
                            generationCredits < generatingCost
                          }
                          onClick={() => {
                            setViewBatchFeedback('');
                            setViewRequest(request);
                          }}
                          className="rounded-full border border-[#DFD2E0] bg-white px-3 py-2 text-xs font-bold text-[#5F3055] disabled:opacity-40"
                        >
                          {viewBusy === request.key ? 'Generating…' : `+ ${request.label}`}
                        </button>
                      ))}
                    </div>
                    {!canGenerateMoreViews && (
                      <p role="status" className="mt-2 text-xs text-[#925E43]">
                        This main image is visible, but additional views require its verified saved
                        version. Open your own main design in Version History. Public designs and
                        unsaved edits cannot be generated.
                      </p>
                    )}
                    <p className="mt-2 text-[11px] text-[#837788]">
                      New views use the original main image and remain grouped under the same saved
                      design. Coin cost is confirmed before generation.
                    </p>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={shareCreation}
                      className="min-w-0 flex-1 rounded-xl border border-[#E4D9E5] px-2 py-3 text-xs font-bold text-[#5F3055]"
                    >
                      Share
                    </button>
                    <a
                      href={generatedVersion?.imageUrl || originalFreeImage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-w-0 flex-1 rounded-xl border border-[#E4D9E5] px-2 py-3 text-center text-xs font-bold text-[#5F3055]"
                    >
                      Download / Open
                    </a>
                    <button
                      type="button"
                      onClick={shareCreation}
                      className="min-w-0 flex-1 rounded-xl border border-[#E4D9E5] px-2 py-3 text-center text-xs font-bold text-[#5F3055]"
                    >
                      WhatsApp
                    </button>
                  </div>
                </div>
              )}
              {collectiveReference && (
                <section className="mt-3 rounded-2xl border border-[#E9E0EA] bg-[#FAF7FA] p-3">
                  <h3 className="text-sm font-bold text-[#5F3055]">
                    View service options, materials and design recipe
                  </h3>
                  <div className="mt-3 space-y-2 text-xs">
                    <p className="font-bold text-[#5F3055]">
                      {collectiveReference.serviceName} · @{collectiveReference.username}
                    </p>
                    {collectiveReference.optionLabels.map((label, index) => (
                      <p key={index} className="text-[#67596D]">
                        ✓ {label}
                      </p>
                    ))}
                    {collectiveReference.materials.map((material, index) => (
                      <p key={`${material.productId}:${index}`} className="text-[#67596D]">
                        {material.productName}
                        {material.variantLabel ? ` · ${material.variantLabel}` : ''}
                        {' · '}
                        {material.pieceNames.join(', ') || 'Overall design'}
                        {material.mode === 'order' ? ' · Purchase' : ' · Reference'}
                      </p>
                    ))}
                    <p className="text-[11px] text-[#827787]">
                      Merchant options and current pricing must be verified. Buyer measurements and
                      private instructions are not part of this public recipe.
                    </p>
                  </div>
                </section>
              )}
              {error && (
                <p
                  role="alert"
                  className="mt-3 rounded-xl border border-[#EBC8D3] bg-[#FFF6F7] p-3 text-xs text-[#94445A]"
                >
                  {error}
                </p>
              )}
              {notice && (
                <p
                  role="status"
                  className="mt-3 rounded-xl bg-[#F3EDF7] p-3 text-xs text-[#5F3055]"
                >
                  {notice}
                </p>
              )}
              {generatedVersion?.versionId && !generatedVersion.isInspiration && (
                <div className="mt-4 rounded-2xl border border-[#E9DDE9] bg-[#FBF8FB] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#332437]">Collective</h3>
                      <p className="mt-1 text-xs text-[#807182]">
                        {generatedVersion.collective
                          ? 'This saved design is published to Collective.'
                          : 'This saved design is private to your Fiza history.'}
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-[#5F3055]">
                      {generatedVersion.collective ? 'Published ✓' : 'Not published'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void toggleCollective()}
                    disabled={
                      publishing ||
                      (!generatedVersion.collective &&
                        !generatedImage &&
                        !verifiedOwnerHistoryVersion)
                    }
                    className={`mt-3 w-full rounded-xl px-4 py-3 text-sm font-extrabold disabled:opacity-50 ${
                      generatedVersion.collective
                        ? 'border border-[#DBC9DA] bg-white text-[#5F3055]'
                        : 'bg-[#5F3055] text-white'
                    }`}
                  >
                    {publishing
                      ? 'Updating…'
                      : generatedVersion.collective
                        ? 'Unpublish from Collective'
                        : 'Publish to Collective'}
                  </button>
                  {generatedVersion.collective && (
                    <button
                      type="button"
                      disabled={publishing}
                      onClick={async () => {
                        if (!generatedVersion?.versionId) {
                          return;
                        }
                        setPublishing(true);
                        try {
                          await saveStudioPublicGallery(generatedVersion.versionId);
                          setNotice(
                            'Finalized main design and selected views updated in Collective and shared links.'
                          );
                          onCollectiveUpdated?.();
                        } catch (error: any) {
                          setError(error?.message || 'Unable to update public gallery.');
                        } finally {
                          setPublishing(false);
                        }
                      }}
                      className="mt-2 w-full rounded-xl border border-[#E0D4E1] bg-white px-3 py-3 text-xs font-bold text-[#5F3055] disabled:opacity-50"
                    >
                      Update Collective gallery · Main +{' '}
                      {selectedPublicViewIds(generatedVersion.versionId).length} finalized views
                    </button>
                  )}
                  {!generatedVersion.collective &&
                    !generatedImage &&
                    !verifiedOwnerHistoryVersion && (
                      <p className="mt-2 text-xs text-[#8C6273]">
                        You have edited the design since generation. Restore the saved version to
                        publish its original image.
                      </p>
                    )}
                  <p className="mt-2 text-[11px] text-[#8F8292]">
                    Creation reference #{generatedVersion.versionId}. Unpublishing removes it from
                    the public feed, not your saved versions.
                  </p>
                </div>
              )}
              {collectiveReference && !generatedVersion?.versionId && (
                <p className="mt-3 rounded-xl bg-[#F8F3F8] p-3 text-xs text-[#77677B]">
                  This is another creator&apos;s shared design reference. Publication controls are
                  available only to the creation&apos;s owner.
                </p>
              )}
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCollectiveIntent('customize');
                    goToStep(2);
                  }}
                  className="rounded-xl border border-[#E0D4E1] bg-white px-3 py-3 text-xs font-bold text-[#5F3055]"
                >
                  Edit design
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCollectiveIntent('customize');
                    goToStep(4);
                  }}
                  className="rounded-xl border border-[#E0D4E1] bg-white px-3 py-3 text-xs font-bold text-[#5F3055]"
                >
                  Regenerate · review first
                </button>
              </div>
              {versions.length > 1 && (
                <div className="mt-4 rounded-2xl border border-[#EEE4EE] p-3 lg:hidden">
                  <p className="text-xs font-bold text-[#5F3055]">
                    Previous creations · {versions.length} in this browser tab
                  </p>
                  <div className="mt-2 flex gap-2 overflow-x-auto">
                    {versions.map((version) => (
                      <button
                        type="button"
                        key={version.versionId || version.savedAt}
                        onClick={() =>
                          void chooseService(selectedService, username, undefined, version)
                        }
                        className="shrink-0 rounded-xl border border-[#E8DFE8] p-1.5 text-left"
                      >
                        <img
                          loading="lazy"
                          decoding="async"
                          src={version.imageUrl}
                          alt="Previous design"
                          className="h-20 w-16 rounded-lg object-contain"
                        />
                        <span className="block text-[10px] text-[#6D6270]">
                          {new Date(version.savedAt).toLocaleDateString()}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        )}

        {step < 5 && (step > 1 || Boolean(selectedService)) && (
          <div className="fixed inset-x-0 bottom-0 z-[60] border-t border-[#EAE0EA] bg-white px-3 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:sticky md:mt-5 md:rounded-2xl md:border md:px-5">
            <div className="mx-auto flex max-w-5xl items-center gap-3">
              {step > 1 && (
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() => goToStep((step - 1) as BusinessStudioStep)}
                  className="rounded-xl border border-[#DDD2E0] px-5 py-3 text-sm font-bold text-[#5F3055] disabled:opacity-40"
                >
                  Back
                </button>
              )}
              {step === 1 && !selectedService && (
                <p className="text-xs text-[#8E7E91]">Select a service to continue.</p>
              )}
              {step === 3 && selectedProducts.length > 0 && (
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() => {
                    setChosenMaterials({});
                    goToStep(4);
                  }}
                  className="rounded-xl border border-[#DDD2E0] px-3 py-3 text-xs font-bold text-[#5F3055] disabled:opacity-40"
                >
                  Remove all &amp; skip
                </button>
              )}
              {step < 4 && selectedService && (
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() => goToStep((step + 1) as BusinessStudioStep)}
                  className="min-w-0 flex-1 rounded-xl bg-[#5F3055] px-5 py-3 text-sm font-extrabold text-white disabled:opacity-40"
                >
                  {step === 3 && selectedProducts.length === 0
                    ? 'Continue without materials'
                    : step === 2 && skipEmptyMaterials
                      ? 'Continue · Review & generate'
                      : `Continue · ${STEP_TITLES[step]}`}
                </button>
              )}
              {step === 4 && (
                <button
                  type="button"
                  disabled={
                    Boolean(busy) ||
                    generationCredits < mainImageCount * generatingCost ||
                    orderProducts.some((choice) => !materialReadyForReview(choice.product, choice))
                  }
                  onClick={() => void generate()}
                  className="min-w-0 flex-1 rounded-xl bg-[#5F3055] px-3 py-3 text-sm font-bold text-white disabled:opacity-50"
                >
                  {busy === 'generate'
                    ? 'Generating…'
                    : `Generate ${mainImageCount} ${mainImageCount === 1 ? 'design' : 'designs'} · ${mainImageCount * generatingCost} ${mainImageCount * generatingCost === 1 ? 'coin' : 'coins'}`}
                </button>
              )}
              {step === 4 && (generatedImage || originalFreeImage) && (
                <button
                  type="button"
                  onClick={() => goToStep(5)}
                  className="min-w-0 flex-1 rounded-xl border border-[#D8CCDA] px-3 py-3 text-sm font-bold text-[#5F3055]"
                >
                  {generatedImage ? 'View saved creation' : 'Use original design · 0 coins'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
      {focusedProduct && focusedProductId && (
        <div
          className="fixed inset-0 z-[230] flex items-end justify-center bg-black/50 md:items-center md:p-6"
          role="presentation"
        >
          <button
            type="button"
            aria-label="Close product configuration"
            onClick={() => setFocusedProductId(null)}
            className="absolute inset-0 cursor-default"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-label={`Configure ${nameOf(focusedProduct)}`}
            className="relative z-10 flex max-h-[88dvh] w-full max-w-xl flex-col rounded-t-[26px] bg-white shadow-xl md:rounded-[26px]"
          >
            <header className="flex items-center justify-between border-b border-[#EEE5EE] p-4">
              <div className="min-w-0">
                <h3 className="truncate text-lg font-extrabold text-[#302536]">
                  {nameOf(focusedProduct)}
                </h3>
                <p className="text-xs text-[#867889]">
                  Configure for this design · No cart changes yet
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFocusedProductId(null)}
                aria-label="Close"
                className="rounded-full border border-[#E2D9E3] px-3 py-2 text-sm"
              >
                ✕
              </button>
            </header>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
              <div className="flex gap-3">
                <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-[#F8F5F8]">
                  {studioVariantPhoto(
                    selectedSellableVariant(focusedProduct, focusedChoice?.variantId),
                    photoOf(focusedProduct)
                  ) ? (
                    <img
                      decoding="async"
                      src={studioVariantPhoto(
                        selectedSellableVariant(focusedProduct, focusedChoice?.variantId),
                        photoOf(focusedProduct)
                      )}
                      alt=""
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <FaImage className="text-2xl text-[#AEA4B0]" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold">{nameOf(focusedProduct)}</p>
                  <p className="mt-1 text-xs text-[#776B7A]">
                    {catalogPriceLabel(
                      { ...focusedProduct, price: focusedProduct.price },
                      currency
                    )}
                  </p>
                  {focusedChoice?.variantId && (
                    <p className="mt-2 text-xs text-[#5F3055]">
                      {variantDescription(
                        selectedSellableVariant(focusedChoice.product, focusedChoice.variantId)
                      )}
                    </p>
                  )}
                </div>
              </div>
              <fieldset>
                <legend className="text-sm font-bold">How will you use this product?</legend>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(['reference', 'order'] as const).map((mode) => (
                    <button
                      type="button"
                      key={mode}
                      disabled={Boolean(variantLoading[focusedProductId])}
                      onClick={() => void setMaterial(focusedProduct, mode)}
                      className={`rounded-xl border px-2 py-3 text-xs font-bold ${
                        focusedChoice?.mode === mode
                          ? 'border-[#5F3055] bg-[#F7EEF6] text-[#5F3055]'
                          : 'border-[#E4DCE5] text-[#6F6470]'
                      }`}
                    >
                      {mode === 'reference' ? 'Design reference' : 'Include in order'}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-[#817785]">
                  Reference affects AI appearance only. Include in order adds a separately priced
                  item only after your final cart confirmation.
                </p>
              </fieldset>
              {variantLoading[focusedProductId] && (
                <p role="status" className="text-xs text-[#5F3055]">
                  Loading available merchant variants…
                </p>
              )}
              {focusedChoice && (
                <>
                  <fieldset>
                    <legend className="text-sm font-bold">Apply to</legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {pieces.map((piece) => (
                        <label
                          key={piece.id}
                          className="flex items-center gap-2 rounded-xl border border-[#E5DCE8] px-3 py-2 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={materialPieceIds(focusedChoice).includes(piece.id)}
                            onChange={() => toggleMaterialPiece(focusedProductId, piece.id)}
                          />
                          {piece.name}
                        </label>
                      ))}
                    </div>
                    {materialAttempted &&
                      focusedChoice.mode === 'order' &&
                      pieces.length > 0 &&
                      materialPieceIds(focusedChoice).length === 0 && (
                        <p role="alert" className="mt-2 text-xs font-bold text-red-700">
                          Select at least one piece for this material.
                        </p>
                      )}
                    <p className="mt-2 text-xs text-[#857889]">
                      Use one product for multiple pieces, or several products on the same piece.
                      Describe specific placement in the piece&apos;s instructions.
                    </p>
                  </fieldset>
                  {(() => {
                    const variants = sellableVariants(focusedChoice.product);
                    const variant = selectedSellableVariant(
                      focusedChoice.product,
                      focusedChoice.variantId
                    );
                    const unit = merchantProductUnit(focusedChoice.product, variant);
                    const precision = publicProductPrecision(focusedChoice.product);
                    const step = 10 ** -precision;

                    return (
                      <div className="space-y-3">
                        <div>
                          <div
                            aria-invalid={materialAttempted && focusedChoice.mode === 'order' && !variant}
                            className={materialAttempted && focusedChoice.mode === 'order' && !variant ? 'rounded-xl border border-red-600 p-2' : undefined}
                          >
                            <StudioVariantPicker
                              key={focusedProductId}
                              variants={variants}
                              selectedId={focusedChoice.variantId || null}
                              required={focusedChoice.mode === 'order'}
                              onSelect={(variantId) =>
                                setChosenMaterials((current) => ({
                                  ...current,
                                  [focusedProductId]: {
                                    ...current[focusedProductId],
                                    variantId,
                                    quantity:
                                      current[focusedProductId].variantId === variantId
                                        ? current[focusedProductId].quantity
                                        : 1,
                                  },
                                }))
                              }
                            />
                          </div>
                          {!variants.length && (
                            <p className="mt-2 text-xs text-[#955B4E]">
                              No confirmed in-stock variants. This can be a visual reference, but it
                              cannot be purchased from Studio.
                            </p>
                          )}
                        </div>
                        {variant && (
                          <p className="rounded-xl bg-[#F8F4F9] p-3 text-xs text-[#5F3055]">
                            Selected: {variantDescription(variant)}
                            {' · '}
                            {productUnitPriceLabel(focusedChoice.product, variant, (amount) =>
                              merchantMoney(amount, currency)
                            )}
                            {' · '}
                            {publicVariantStock(variant)} {unit || 'units'} available
                          </p>
                        )}
                        {focusedChoice.mode === 'order' && (
                          <div className="flex items-center justify-between gap-3">
                            <label htmlFor="studio-product-quantity" className="text-sm font-bold">
                              Quantity {unit ? `(${unit})` : ''}
                            </label>
                            <input
                              id="studio-product-quantity"
                              type="number"
                              min={step}
                              max={publicVariantStock(variant) ?? step}
                              step={step}
                              disabled={!variant}
                              value={focusedChoice.quantity || 1}
                              onChange={(event) => {
                                const available = publicVariantStock(variant) ?? 0;
                                const desired = Number(event.target.value);
                                const scaled = desired * 10 ** precision;

                                if (
                                  !event.target.value ||
                                  desired < step ||
                                  desired > available ||
                                  !Number.isSafeInteger(Math.round(scaled)) ||
                                  Math.abs(scaled - Math.round(scaled)) >= 1e-6
                                ) {
                                  return;
                                }
                                setChosenMaterials((current) => ({
                                  ...current,
                                  [focusedProductId]: {
                                    ...current[focusedProductId],
                                    quantity: desired,
                                  },
                                }));
                              }}
                              className="w-24 rounded-xl border border-[#DED4E0] p-2 text-center text-sm"
                            />
                          </div>
                        )}
                        {focusedChoice.mode === 'order' &&
                          !materialReadyForReview(focusedChoice.product, focusedChoice) && (
                            <p role="status" className="text-xs text-[#925146]">
                              Select an available variant to include this product in an order.
                            </p>
                          )}
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
            <footer className="flex gap-3 border-t border-[#EAE2EA] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              {focusedChoice && (
                <button
                  type="button"
                  onClick={() => {
                    setChosenMaterials((current) => {
                      const next = { ...current };
                      delete next[focusedProductId];

                      return next;
                    });
                    setFocusedProductId(null);
                  }}
                  className="rounded-xl border border-[#D9D0DC] px-4 py-3 text-sm font-bold"
                >
                  Remove
                </button>
              )}
              <button
                type="button"
                disabled={!focusedChoice || Boolean(variantLoading[focusedProductId])}
                onClick={() => {
                  if (!focusedChoice) {
                    return;
                  }
                  setMaterialAttempted(true);

                  if (
                    focusedChoice.mode === 'order' &&
                    ((pieces.length > 0 && materialPieceIds(focusedChoice).length === 0) ||
                      !materialReadyForReview(focusedChoice.product, focusedChoice))
                  ) {
                    return;
                  }
                  setFocusedProductId(null);
                }}
                className="flex-1 rounded-xl bg-[#5F3055] px-4 py-3 text-sm font-bold text-white disabled:opacity-40"
              >
                Done
              </button>
            </footer>
          </section>
        </div>
      )}
      {viewRequest && (
        <StudioViewGenerationDialog
          key={viewRequest.key}
          request={viewRequest}
          coinCost={generatingCost}
          coinsAvailable={generationCredits}
          feedback={viewBatchFeedback}
          onClose={() => {
            if (!viewBusy) {
              setViewRequest(null);
              setViewBatchFeedback('');
            }
          }}
          onGenerate={(request, count) => {
            setViewRequest(null);

            return generateExtraViews(request, count);
          }}
        />
      )}
      {FIZA_AI_APPROVAL_ENABLED && aiApprovalOpen && username && (
        <FizaAiApprovalPanel
          username={username}
          draft={aiApprovalDraft}
          initialRequestId={activeAiApproval?.id || undefined}
          businessName={businessName}
          onClose={() => {
            setAiApprovalOpen(false);
            setAiApprovalDraft(null);
            setApprovalRefresh((value) => value + 1);
          }}
        />
      )}
      {orderItem && (
        <FizaCommerceItemSheet
          key={
            orderItem === 'service' ? `service:${selectedService?.id}` : `product:${orderItem.id}`
          }
          item={orderItem === 'service' ? { ...selectedService, currency } : orderItem}
          businessName={businessName}
          previewEnabled={false}
          merchant={merchant}
          presentation="collective"
          expanded={expandedOrderItem}
          onExpand={() => setExpandedOrderItem(true)}
          onCollapse={() => setExpandedOrderItem(false)}
          initialServiceConfiguration={orderItem === 'service' ? studioOrderOptions : undefined}
          aiDesignImageUrl={orderItem === 'service' ? reviewImage : undefined}
          companionMaterialDrafts={orderItem === 'service' ? purchaseMaterialDrafts : undefined}
          aiDesignVersionIds={
            orderItem === 'service' &&
            Boolean(generatedImage) &&
            !generatedVersion?.isInspiration &&
            generatedVersion?.versionId
              ? [
                  generatedVersion.versionId,
                  ...selectedPublicViewIds(generatedVersion.versionId),
                ].slice(0, 5)
              : undefined
          }
          aiDesignIsReference={
            orderItem === 'service' &&
            (Boolean(generatedVersion?.isInspiration) ||
              reviewingCollectiveDesign ||
              Boolean(originalFreeImage && !generatedImage))
          }
          initialProductVariantId={
            orderItem === 'service' ? undefined : orderMaterialChoice?.variantId
          }
          initialProductQuantity={
            orderItem === 'service' ? undefined : orderMaterialChoice?.quantity
          }
          lockProductConfiguration={orderItem !== 'service' && Boolean(orderMaterialChoice)}
          lockServiceOptions={orderItem === 'service' && reviewingCollectiveDesign}
          onClose={() => {
            setOrderItem(null);
            setOrderMaterialChoice(null);
            setPurchaseMaterialDrafts([]);
          }}
        />
      )}
    </main>
  );
}
