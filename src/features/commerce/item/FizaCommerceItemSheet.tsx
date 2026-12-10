import { motion } from 'framer-motion';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';

import { getPublicCommerce } from '../api/publicCommerceRead';
import { catalogItemDescription } from '../catalog/itemDescription';
import BusinessPolicies from '../../../pages/Fizaai/singlePortfolio/BusinessPolicies';
import { merchantMoney, normalizedBusinessCurrency } from '../pricing/businessCurrency';
import { normalizePieceConfig, type PieceConfig } from './normalizePieceConfig';
import FizaPdpGallery from './FizaPdpGallery';
import PublicCommerceReviews from '../reviews/PublicCommerceReviews';
import { isSafeUploadedItemImage, prepareItemImageReference } from './clientImageReference';
import FizaMeasurementReference from './FizaMeasurementReference';
import FizaOptionImage from './FizaOptionImage';
import { commerceApiPaths } from '../api/paths';
import {
  createFizaCartDraft,
  exactVariantSupported,
  publicProductPrecision,
  publicVariantStock,
  validCartQuantity,
} from '../cart/createFizaCartDraft';
import { useFizaCart } from '../cart/FizaCartContext';
import type { FizaCartDraft } from '../cart/types';
import { getPreviewServicePieceConfiguration } from '../preview/previewCommerce';

type MerchantContext = {
  boutiqueId: number | null;
  portfolioId: number | null;
  username: string;
  customerSafe: boolean;
};

type Props = {
  item: any;
  businessName?: string;
  previewEnabled: boolean;
  merchant: MerchantContext;
  onClose: () => void;
  /** Collective reuses this entire commerce configurator as a bottom sheet. */
  presentation?: 'full' | 'collective';
  /** Item details appear above a preserved full-screen reel; the reel stays mounted. */
  aboveSpotlight?: boolean;
  expanded?: boolean;
  onExpand?: () => void;
  onCollapse?: () => void;
  socialActions?: ReactNode;
  /** Seed selections made in Business AI Studio without a new checkout model. */
  aiDesignImageUrl?: string;
  /** Saved image versions selected for actual service order reference. */
  aiDesignVersionIds?: number[];
  /** Confirmed merchant product variants selected to purchase with this Studio service. */
  companionMaterialDrafts?: FizaCartDraft[];
  /** Approved public service review PHOTO; not a video or product review. */
  reviewPhotoReference?: { reviewId: number; mediaId: number; imageUrl: string };
  /** Creation from another user's Collective post is inspiration, not their own design. */
  aiDesignIsReference?: boolean;
  /** Studio seeds an actual merchant variant; shoppers still reconfirm in this sheet. */
  initialProductVariantId?: number | null;
  initialProductQuantity?: number;
  /** Studio-chosen materials stay fixed through final cart review. */
  lockProductConfiguration?: boolean;
  /** Collective fixed-choice options cannot be modified in shopping review. */
  lockServiceOptions?: boolean;
  initialServiceConfiguration?: {
    options?: Record<string, any>;
    measurements?: {
      choices?: Record<string, 'now' | 'later'>;
      values?: Record<string, Record<string, string>>;
    };
    notes?: string;
  };
};

type ServiceEditor = 'options' | 'measurements' | null;

function itemImages(item: any): string[] {
  const source = item?.image_url ?? item?.imageUrl ?? item?.images ?? item?.cover_image_url ?? [];

  if (Array.isArray(source)) {
    return source.map((value) => String(value || '').trim()).filter(Boolean);
  }

  const single = String(source || '').trim();

  return single ? [single] : [];
}

function money(value: number, currency: string) {
  return merchantMoney(value, currency);
}

function groupKey(group: any, index: number) {
  return String(group?.id || group?.key || group?.name || group?.label || index);
}

function groupLabel(group: any, index: number) {
  return String(group?.key || group?.name || group?.label || `Option ${index + 1}`);
}

function pieceGroupKey(pieceId: string, group: any, index: number) {
  return `${pieceId}:${groupKey(group, index)}`;
}

function groupType(group: any) {
  const raw = String(group?.type || group?.inputType || '').toUpperCase();

  if (raw.includes('MULTI_LINE') || raw === 'TEXT') {
    return 'text';
  }

  if (raw.includes('COUNTER') || raw.includes('INPUT_NUMBER')) {
    return 'counter';
  }

  if (raw.includes('MULTI_SELECT')) {
    return 'multi';
  }

  return 'single';
}

function groupValues(group: any) {
  return Array.isArray(group?.values) ? group.values : [];
}

function optionValueId(value: any, index: number) {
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

function optionValueLabel(value: any, index: number) {
  return String(
    value?.field_label ??
      value?.fieldLabel ??
      value?.name ??
      value?.label ??
      value?.value ??
      `Choice ${index + 1}`
  );
}

function optionValuePrice(value: any) {
  return Number(value?.price ?? value?.priceDelta ?? 0) || 0;
}

function selectionsFromMerchantVariant(item: any, variantId?: number | null) {
  if (!variantId || !Array.isArray(item?.variants)) {
    return {};
  }
  const variant = item.variants.find((entry: any) => Number(entry?.id) === variantId);

  if (!variant) {
    return {};
  }
  const attrs = variant.variant_attributes || variant.variantAttributes || {};
  const groups = Array.isArray(item?.variantGroups) ? item.variantGroups : [];
  const selected: Record<string, string> = {};
  groups.forEach((group: any, index: number) => {
    const name = String(group?.name || group?.label || group?.key || '').toLowerCase();
    const key = Object.keys(attrs).find((candidate) => candidate.toLowerCase() === name);

    if (!key) {
      return;
    }
    const label = String(attrs[key] ?? '').toLowerCase();
    const values = Array.isArray(group?.values) ? group.values : [];
    const indexValue = values.findIndex(
      (value: any, i: number) => optionValueLabel(value, i).toLowerCase() === label
    );

    if (indexValue >= 0) {
      selected[groupKey(group, index)] = optionValueId(values[indexValue], indexValue);
    }
  });

  return selected;
}

function selectionPresent(group: any, selected: unknown) {
  const type = groupType(group);

  if (type === 'multi') {
    return Array.isArray(selected) && selected.length > 0;
  }

  if (type === 'counter') {
    return selected !== undefined && selected !== null;
  }

  return selected !== undefined && selected !== null && String(selected).trim() !== '';
}

export default function FizaCommerceItemSheet({
  item,
  businessName,
  previewEnabled,
  merchant,
  onClose,
  presentation = 'full',
  aboveSpotlight = false,
  expanded = false,
  onExpand,
  onCollapse,
  socialActions,
  initialServiceConfiguration,
  aiDesignImageUrl,
  aiDesignVersionIds,
  companionMaterialDrafts = [],
  reviewPhotoReference,
  aiDesignIsReference = false,
  initialProductVariantId,
  initialProductQuantity = 1,
  lockProductConfiguration = false,
  lockServiceOptions = false,
}: Props) {
  const { addItem, addStudioBundle, replaceItem, openCart, startQuickCheckout } = useFizaCart();

  const images = useMemo(() => itemImages(item), [item]);
  const primaryImage = images[0] || '';
  const currency = normalizedBusinessCurrency(item?.currency) || '';
  const isProduct = item?.type === 'product';
  const quantityPrecision = isProduct ? publicProductPrecision(item) : 0;
  const quantityStep = 10 ** -quantityPrecision;
  const quantityIdentity = {
    item: { type: item?.type || 'service', id: item?.id, name: item?.name || '' },
    quantityPrecision,
  };
  const reviewCatalogId = Number(item?.backendId ?? item?.id);
  const canShowVerifiedItemReviews =
    !previewEnabled &&
    Boolean(merchant.username) &&
    Number.isSafeInteger(reviewCatalogId) &&
    reviewCatalogId > 0;
  const description = catalogItemDescription(item);
  const originalItemImageUrl =
    primaryImage ||
    (Array.isArray(item?.pieces)
      ? item.pieces.find((piece: any) => piece?.imageUrl || piece?.image_url)?.imageUrl ||
        item.pieces.find((piece: any) => piece?.imageUrl || piece?.image_url)?.image_url ||
        ''
      : '');
  const pieces = useMemo(() => (Array.isArray(item?.pieces) ? item.pieces : []), [item]);

  const [quantity, setQuantity] = useState(() => {
    const initial = Number(initialProductQuantity);

    return validCartQuantity(quantityIdentity, initial) ? initial : 1;
  });
  const [quantityText, setQuantityText] = useState(() => String(quantity));
  const quantityInputValid =
    !quantityPrecision ||
    (/^\d+(?:\.\d+)?$/.test(quantityText) &&
      validCartQuantity(quantityIdentity, Number(quantityText)) &&
      Number(quantityText) === quantity);

  const [productSelections, setProductSelections] = useState<Record<string, string>>(() =>
    selectionsFromMerchantVariant(item, initialProductVariantId)
  );
  const [optionSelections, setOptionSelections] = useState<Record<string, any>>(
    () => initialServiceConfiguration?.options || {}
  );
  // The AI preview is tied to the selected Studio options. If a customer
  // changes these in the checkout sheet, do not present the old design as current.
  const initialOptions = initialServiceConfiguration?.options || {};
  const optionSignature = (values: Record<string, any>) =>
    JSON.stringify(
      Object.keys(values)
        .sort()
        .map((key) => [key, values[key]])
    );
  const aiDesignMatchesOptions =
    optionSignature(optionSelections) === optionSignature(initialOptions);
  const safeAiImageUrl =
    !isProduct &&
    aiDesignMatchesOptions &&
    typeof aiDesignImageUrl === 'string' &&
    /^https:\/\//i.test(aiDesignImageUrl)
      ? aiDesignImageUrl
      : '';

  const [measurementChoices, setMeasurementChoices] = useState<Record<string, 'now' | 'later'>>(
    () => initialServiceConfiguration?.measurements?.choices || {}
  );
  const [measurementValues, setMeasurementValues] = useState<
    Record<string, Record<string, string>>
  >(() => initialServiceConfiguration?.measurements?.values || {});
  const [measurementError, setMeasurementError] = useState('');
  const measurementInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [pieceConfigs, setPieceConfigs] = useState<Record<string, PieceConfig>>(() => {
    if (!previewEnabled || item?.type !== 'service') {
      return {};
    }

    return pieces.reduce((acc: Record<string, PieceConfig>, piece: any, index: number) => {
      const id = String(piece?.id || index);
      acc[id] = getPreviewServicePieceConfiguration(
        id,
        String(piece?.imageUrl || primaryImage || '')
      );

      return acc;
    }, {});
  });
  const [pieceLoading, setPieceLoading] = useState<Record<string, boolean>>({});
  const [pieceErrors, setPieceErrors] = useState<Record<string, string>>({});
  const [pieceRequestStatus, setPieceRequestStatus] = useState<
    Record<
      string,
      {
        measurements: string;
        options: string;
      }
    >
  >({});
  const [activePieceId, setActivePieceId] = useState<string>(String(pieces?.[0]?.id || ''));
  const [serviceEditor, setServiceEditor] = useState<ServiceEditor>(null);
  const [activeMeasurementKey, setActiveMeasurementKey] = useState('');
  const [notes, setNotes] = useState(() => initialServiceConfiguration?.notes || '');
  const [uploadedItemImage, setUploadedItemImage] = useState('');
  const [uploadingItemImage, setUploadingItemImage] = useState(false);
  const [itemImageError, setItemImageError] = useState('');

  async function handleItemImageUpload(file: File | undefined) {
    if (!file) {
      return;
    }
    setUploadingItemImage(true);
    setItemImageError('');
    try {
      const thumbnail = await prepareItemImageReference(file);
      setUploadedItemImage(thumbnail);
    } catch (error: any) {
      setItemImageError(error?.message || 'Unable to prepare that image.');
    } finally {
      setUploadingItemImage(false);
    }
  }
  const [requestedDate, setRequestedDate] = useState('');
  const [addedLineId, setAddedLineId] = useState<string | null>(null);
  const [showAddedToast, setShowAddedToast] = useState(false);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (item?.type !== 'service' || !activePieceId) {
      return;
    }
    const active = pieces.find(
      (piece: any, index: number) => String(piece?.id || index) === activePieceId
    );

    if (active) {
      void ensurePieceConfig(active);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePieceId, item?.type]);

  const variantGroups = useMemo(
    () => (isProduct && Array.isArray(item?.variantGroups) ? item.variantGroups : []),
    [isProduct, item]
  );
  const variantRecords = useMemo(
    () => (isProduct && Array.isArray(item?.variants) ? item.variants : []),
    [isProduct, item]
  );

  const selectedVariant = useMemo(() => {
    if (!isProduct || variantRecords.length === 0) {
      return null;
    }

    if (variantGroups.length === 0) {
      if (initialProductVariantId) {
        return (
          variantRecords.find(
            (variant: any) =>
              Number(variant?.id) === Number(initialProductVariantId) &&
              variant.active !== false &&
              variant.available !== false
          ) || null
        );
      }

      return variantRecords.length === 1 ? variantRecords[0] : null;
    }

    return (
      variantRecords.find((variant: any) => {
        if (variant?.active === false || variant?.available === false) {
          return false;
        }

        const attrs = variant?.variant_attributes || variant?.variantAttributes || {};

        return variantGroups.every((group: any, index: number) => {
          const key = groupKey(group, index);
          const selectedValueKey = productSelections[key];

          if (!selectedValueKey) {
            return false;
          }

          const values = Array.isArray(group?.values) ? group.values : [];
          const selectedValue = values.find(
            (value: any, valueIndex: number) =>
              optionValueId(value, valueIndex) === selectedValueKey
          );

          if (!selectedValue) {
            return false;
          }

          const label = optionValueLabel(
            selectedValue,
            values.indexOf(selectedValue)
          ).toLowerCase();
          const name = String(group?.name || group?.label || group?.key || '').toLowerCase();
          const attrKey = Object.keys(attrs).find((entry) => entry.toLowerCase() === name);

          return attrKey !== undefined && String(attrs[attrKey] ?? '').toLowerCase() === label;
        });
      }) || null
    );
  }, [isProduct, variantGroups, variantRecords, productSelections, initialProductVariantId]);

  const productReady = useMemo(() => {
    if (!isProduct) {
      return true;
    }
    const selectedAll = variantGroups.every((group: any, index: number) =>
      Boolean(productSelections[groupKey(group, index)])
    );

    if (!selectedAll) {
      return false;
    }

    // Every ready-made product checkout must carry a real backend variant ID.
    if (variantRecords.length === 0) {
      return false;
    }

    if (!selectedVariant) {
      return false;
    }

    const stock = publicVariantStock(selectedVariant);

    return (
      quantityInputValid &&
      validCartQuantity(quantityIdentity, quantity) &&
      (!quantityPrecision || exactVariantSupported(selectedVariant)) &&
      (stock === null ? !quantityPrecision : stock >= quantity)
    );
  }, [
    isProduct,
    variantGroups,
    variantRecords.length,
    productSelections,
    selectedVariant,
    quantity,
    quantityPrecision,
    quantityInputValid,
  ]);

  const activePieceIndex = Math.max(
    0,
    pieces.findIndex((piece: any, index: number) => String(piece?.id || index) === activePieceId)
  );
  const activePiece = pieces[activePieceIndex] || pieces[0] || null;
  const activeConfig: PieceConfig | undefined = activePieceId
    ? pieceConfigs[activePieceId]
    : undefined;

  const activeMeasurements: any[] = activeConfig?.measurements ?? [];

  useEffect(() => {
    if (!activePieceId || activeMeasurements.length === 0) {
      setActiveMeasurementKey('');

      return;
    }

    setActiveMeasurementKey(String(activeMeasurements[0]?.id || activeMeasurements[0]?.name || ''));
  }, [activePieceId, activeMeasurements.length]);

  async function ensurePieceConfig(piece: any) {
    const pieceId = String(piece?.id || '');

    if (!pieceId || (pieceConfigs[pieceId] && !pieceErrors[pieceId]) || pieceLoading[pieceId]) {
      return;
    }

    setPieceLoading((current) => ({ ...current, [pieceId]: true }));
    setPieceErrors((current) => ({ ...current, [pieceId]: '' }));
    setPieceRequestStatus((current) => ({
      ...current,
      [pieceId]: { measurements: 'Loading…', options: 'Loading…' },
    }));

    try {
      if (previewEnabled) {
        setPieceConfigs((current) => ({
          ...current,
          [pieceId]: getPreviewServicePieceConfiguration(
            pieceId,
            String(piece?.imageUrl || piece?.image_url || piece?.outfit_link || primaryImage || '')
          ),
        }));

        return;
      }

      if (!merchant.customerSafe || !merchant.username || !/^\d+$/.test(pieceId)) {
        throw new Error('This piece cannot be loaded from the public Darzee catalog.');
      }

      // If one public endpoint fails, preserve the other endpoint's data,
      // but keep checkout disabled and show an explicit Retry action.
      const [measurementsResult, optionsResult] = await Promise.allSettled([
        getPublicCommerce(
          commerceApiPaths.customerServiceMeasurements(merchant.username, pieceId, 'COLLECTIVE')
        ),
        getPublicCommerce(
          commerceApiPaths.customerServiceStitchOptions(merchant.username, pieceId, 'COLLECTIVE')
        ),
      ]);

      const measurements =
        measurementsResult.status === 'fulfilled' ? measurementsResult.value : null;
      const options = optionsResult.status === 'fulfilled' ? optionsResult.value : null;

      const statusFor = (result: PromiseSettledResult<any>) =>
        result.status === 'fulfilled'
          ? '200 OK'
          : String(result.reason?.message || 'Network request failed');
      const measurementsStatus = statusFor(measurementsResult);
      const optionsStatus = statusFor(optionsResult);
      setPieceRequestStatus((current) => ({
        ...current,
        [pieceId]: { measurements: measurementsStatus, options: optionsStatus },
      }));

      setPieceConfigs((current) => ({
        ...current,
        [pieceId]: normalizePieceConfig(measurements, options),
      }));

      if (!measurements || !options) {
        const failedSections = [!measurements ? 'measurements' : '', !options ? 'options' : '']
          .filter(Boolean)
          .join(' and ');
        setPieceErrors((current) => ({
          ...current,
          [pieceId]:
            process.env.NODE_ENV === 'development'
              ? `Unable to load ${failedSections}. Measurements: ${measurementsStatus}; Options: ${optionsStatus}. Retry.`
              : `Unable to load ${failedSections} for this piece. Please retry.`,
        }));
      }
    } catch (error: any) {
      setPieceErrors((current) => ({
        ...current,
        [pieceId]: error?.message || 'Unable to load this piece configuration.',
      }));
    } finally {
      setPieceLoading((current) => ({ ...current, [pieceId]: false }));
    }
  }

  function pieceOptionsReady(piece: any, index: number) {
    const pieceId = String(piece?.id || index);
    const config = pieceConfigs[pieceId];

    if (!config || pieceErrors[pieceId]) {
      return false;
    }

    return (config.optionGroups || []).some((group: any, groupIndex: number) =>
      selectionPresent(group, optionSelections[pieceGroupKey(pieceId, group, groupIndex)])
    );
  }

  // Service options and measurements are optional. No selection is a valid,
  // explicitly pending configuration; a piece's API failure doesn't bar a sale.
  const serviceReady = true;

  const selectedExtras = useMemo(() => {
    if (isProduct) {
      return 0;
    }

    return Object.entries(pieceConfigs).reduce(
      (total: number, [pieceId, config]: [string, PieceConfig]) => {
        return (
          total +
          (config.optionGroups || []).reduce(
            (groupTotal: number, group: any, groupIndex: number) => {
              const key = pieceGroupKey(pieceId, group, groupIndex);
              const selected = optionSelections[key];
              const type = groupType(group);

              if (type === 'counter') {
                const qty = Number(selected ?? 0);

                return groupTotal + qty * Number(group?.unitPrice || 0);
              }

              if (type === 'text') {
                return (
                  groupTotal + (String(selected || '').trim() ? Number(group?.unitPrice || 0) : 0)
                );
              }

              const ids = Array.isArray(selected) ? selected : selected ? [selected] : [];

              return (
                groupTotal +
                ids.reduce((sum: number, id: string) => {
                  const values = groupValues(group);
                  const match = values.find(
                    (value: any, valueIndex: number) =>
                      optionValueId(value, valueIndex) === String(id)
                  );

                  return sum + optionValuePrice(match);
                }, 0)
              );
            },
            0
          )
        );
      },
      0
    );
  }, [isProduct, pieceConfigs, optionSelections]);

  // Read-only per-unit option breakdown for cart presentation. Never forwarded
  // as a client-authoritative checkout amount; Darzee recalculates payable totals.
  const selectedOptionPriceDetails = useMemo(() => {
    if (isProduct) {
      return [];
    }

    return Object.entries(pieceConfigs).flatMap(([pieceId, pieceConfig]) => {
      const piece = pieces.find((entry: any, i: number) => String(entry?.id || i) === pieceId);
      const pieceLabel = String(piece?.name || piece?.label || 'Piece');

      return (pieceConfig.optionGroups || []).flatMap((group: any, i: number) => {
        const key = pieceGroupKey(pieceId, group, i);
        const selected = optionSelections[key];
        const type = groupType(group);
        const groupLabelText = groupLabel(group, i);

        if (type === 'counter' || type === 'text') {
          const count =
            type === 'counter' ? Number(selected || 0) : String(selected || '').trim() ? 1 : 0;
          const amount = count * Number(group?.unitPrice || 0);

          return Number.isFinite(amount) && amount !== 0
            ? [
                {
                  label: `${pieceLabel} · ${groupLabelText}${count > 1 ? ` × ${count}` : ''}`,
                  price: amount,
                },
              ]
            : [];
        }
        const values = groupValues(group);
        const ids = Array.isArray(selected) ? selected : selected ? [selected] : [];

        return ids.flatMap((id: string) => {
          const j = values.findIndex(
            (value: any, index: number) => optionValueId(value, index) === String(id)
          );

          if (j < 0) {
            return [];
          }
          const amount = optionValuePrice(values[j]);

          return amount !== 0 && Number.isFinite(amount)
            ? [
                {
                  label: `${pieceLabel} · ${groupLabelText}: ${optionValueLabel(values[j], j)}`,
                  price: amount,
                },
              ]
            : [];
        });
      });
    });
  }, [isProduct, pieceConfigs, optionSelections, pieces]);

  // Checkout still requires a positive configured base or selected variant price.
  const configuredBase =
    [item?.base_price, item?.basePrice, item?.price]
      .map((value) => Number(value))
      .find((value) => Number.isFinite(value) && value > 0) || 0;
  const baseSellingPrice =
    isProduct && selectedVariant ? Number(selectedVariant?.price ?? 0) : configuredBase;
  const validBasePrice = Number.isFinite(baseSellingPrice) && baseSellingPrice > 0;
  const missingSellingPrice =
    isProduct && variantRecords.length > 0 && !selectedVariant
      ? false // Await variant selection: show disabled buttons.
      : !validBasePrice;
  const unitPrice = isProduct ? baseSellingPrice : baseSellingPrice + selectedExtras;
  const total = unitPrice * quantity;
  // A zero base selling price is not a free item. Paid option extras cannot
  // unlock a service with an unset/zero base price.
  // Previously the visible AI design could silently lose its saved version IDs.
  // Do not allow payment if selected visual references cannot be sent.
  const savedAiRequested =
    !isProduct &&
    !aiDesignIsReference &&
    typeof aiDesignImageUrl === 'string' &&
    /^https:\/\//i.test(aiDesignImageUrl);
  const designAttachmentIssue = savedAiRequested
    ? !aiDesignMatchesOptions
      ? 'These options differ from the saved AI design. Restore them or regenerate before checkout.'
      : !(aiDesignVersionIds || []).some((id) => Number.isSafeInteger(id) && id > 0)
        ? 'Saved AI version unavailable. Reopen this design from Fiza history before checkout.'
        : ''
    : '';
  const readyToPurchase =
    (isProduct ? productReady : serviceReady) &&
    validBasePrice &&
    Boolean(currency) &&
    merchant.customerSafe &&
    Boolean(merchant.boutiqueId) &&
    Boolean(merchant.username) &&
    !designAttachmentIssue;

  function currentConfiguration() {
    if (isProduct) {
      return {
        variants: productSelections,
        backendVariantId: selectedVariant?.id || null,
        sku: selectedVariant?.sku || '',
      };
    }

    return {
      measurements: {
        choices: measurementChoices,
        values: measurementValues,
      },
      options: optionSelections,
      requestedDate,
      notes,
      measurementScale:
        String(
          Object.values(pieceConfigs)
            .flatMap((config) => config?.measurements || [])
            .find((field: any) => Boolean(field?.unit))?.unit || 'in'
        ).toLowerCase() === 'cm'
          ? 'cm'
          : 'inch',
    };
  }

  function buildDraft() {
    // docs/fiza-service-image-attachments.md: never attach inspiration,
    // unselected versions or a design invalidated by changed service options.
    const aiSourceIds =
      !isProduct && !aiDesignIsReference && safeAiImageUrl
        ? Array.from(
            new Set((aiDesignVersionIds || []).filter((id) => Number.isSafeInteger(id) && id > 0))
          ).slice(0, 5)
        : [];
    const serviceImageSources = aiSourceIds.length
      ? aiSourceIds.map((id) => ({ type: 'AI_VERSION' as const, imageVersionId: id }))
      : !isProduct &&
          reviewPhotoReference &&
          Number.isSafeInteger(reviewPhotoReference.reviewId) &&
          Number.isSafeInteger(reviewPhotoReference.mediaId)
        ? [
            {
              type: 'REVIEW_PHOTO' as const,
              reviewId: reviewPhotoReference.reviewId,
              mediaId: reviewPhotoReference.mediaId,
            },
          ]
        : [];

    return createFizaCartDraft({
      boutiqueId: merchant.boutiqueId,
      portfolioId: merchant.portfolioId,
      username: merchant.username,
      item: {
        id: item?.backendId || item?.id,
        type: item?.type,
        name: item?.name || item?.title || 'Shop item',
      },
      quantity,
      quantityPrecision: quantityPrecision || undefined,
      configuration: currentConfiguration(),
      serviceImageSources,
      display: {
        imageUrl: isProduct
          ? selectedVariant?.image_url || selectedVariant?.imageUrl || primaryImage
          : safeAiImageUrl ||
            reviewPhotoReference?.imageUrl ||
            uploadedItemImage ||
            originalItemImageUrl,
        aiDesignImageUrl: isProduct ? undefined : safeAiImageUrl || undefined,
        uploadedItemImageUrl:
          !isProduct && isSafeUploadedItemImage(uploadedItemImage) ? uploadedItemImage : undefined,
        originalItemImageUrl: isProduct
          ? selectedVariant?.image_url || selectedVariant?.imageUrl || primaryImage
          : originalItemImageUrl,
        unitPrice,
        basePrice: baseSellingPrice,
        currency,
        optionExtras: isProduct ? 0 : selectedExtras,
        optionPriceDetails: isProduct ? [] : selectedOptionPriceDetails,
        unit:
          isProduct && typeof selectedVariant?.unit === 'string' ? selectedVariant.unit : undefined,
        previewOnly: previewEnabled,
        variantLabels: isProduct
          ? variantGroups.flatMap((group: any, index: number) => {
              const key = groupKey(group, index);
              const selected = productSelections[key];

              if (!selected) {
                return [];
              }
              const values = groupValues(group);
              const match = values.find(
                (value: any, indexValue: number) => optionValueId(value, indexValue) === selected
              );

              return [
                `${String(group?.name || group?.label || group?.key || 'Variant')}: ${
                  match ? optionValueLabel(match, values.indexOf(match)) : selected
                }`,
              ];
            })
          : [],
      },
      serviceConfig: isProduct
        ? undefined
        : {
            pieces: pieces.map((piece: any, index: number) => {
              const id = String(piece?.id || index);
              const configuration = pieceConfigs[id];

              return {
                id,
                name: String(piece?.name || piece?.label || 'Piece'),
                measurements: (configuration?.measurements || []).map((field: any) => ({
                  id: field?.id ?? field?.name,
                  name: String(field?.name || ''),
                })),
                optionGroups: (configuration?.optionGroups || []).map((group: any) => ({
                  id: group?.id,
                  key: group?.key ?? group?.name ?? group?.label,
                  type: group?.type ?? group?.inputType,
                  values: (group?.values || []).map((value: any, valueIndex: number) => ({
                    id: optionValueId(value, valueIndex),
                    field_label: optionValueLabel(value, valueIndex),
                  })),
                })),
              };
            }),
          },
    });
  }

  function flashAdded() {
    setShowAddedToast(true);

    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setShowAddedToast(false);
    }, 2600);
  }

  function handleAddToCart() {
    if (!readyToPurchase) {
      return;
    }

    const draft = buildDraft();

    if (!isProduct && companionMaterialDrafts.length) {
      setAddedLineId(addStudioBundle(draft, companionMaterialDrafts, addedLineId || undefined));
    } else if (addedLineId) {
      replaceItem(addedLineId, draft);
    } else {
      setAddedLineId(addItem(draft));
    }

    flashAdded();
  }

  function handleQuickCheckout() {
    if (!readyToPurchase || previewEnabled) {
      return;
    }
    startQuickCheckout(buildDraft(), !isProduct ? companionMaterialDrafts : []);
    onClose();
  }

  function changePiece(nextIndex: number) {
    setMeasurementError('');
    const next = pieces[nextIndex];

    if (!next) {
      return;
    }
    const nextId = String(next?.id || nextIndex);
    setActivePieceId(nextId);
    void ensurePieceConfig(next);
  }

  function setOptionChoice(group: any, groupIndex: number, valueId: string) {
    const key = pieceGroupKey(activePieceId, group, groupIndex);
    const type = groupType(group);

    setOptionSelections((current) => {
      if (type !== 'multi') {
        return { ...current, [key]: valueId };
      }

      const existing = Array.isArray(current[key]) ? current[key] : [];

      return {
        ...current,
        [key]: existing.includes(valueId)
          ? existing.filter((id: string) => id !== valueId)
          : [...existing, valueId],
      };
    });
  }

  function updateMeasurement(pieceId: string, key: string, value: string) {
    setMeasurementError('');
    setMeasurementChoices((current) => ({
      ...current,
      [pieceId]: 'now',
    }));
    setMeasurementValues((current) => ({
      ...current,
      [pieceId]: {
        ...(current[pieceId] || {}),
        [key]: value,
      },
    }));
  }

  function measurementCount(pieceId: string, config: PieceConfig | undefined) {
    const values = measurementValues[pieceId] || {};

    return (config?.measurements || []).filter((measurement: any) => {
      const key = String(measurement?.id || measurement?.name);
      const entered = String(values[key] || '').trim();

      return entered !== '' && Number.isFinite(Number(entered)) && Number(entered) > 0;
    }).length;
  }

  const title = String(item?.name || item?.title || 'Shop item');
  const collectiveCompact = presentation === 'collective' && !expanded;

  return (
    <div
      className={`fixed inset-0 ${aboveSpotlight ? 'z-[420]' : 'z-[280]'} ${
        collectiveCompact
          ? 'flex items-end justify-center bg-black/40 md:items-center md:p-6'
          : 'bg-white md:flex md:items-center md:justify-center md:bg-black/45 md:p-6'
      }`}
      data-horizontal-swipe-lock="true"
      onClick={collectiveCompact ? onClose : undefined}
    >
      <motion.section
        initial={presentation === 'collective' ? { y: '100%', opacity: 0.94 } : false}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`relative flex w-full flex-col overflow-hidden bg-white ${
          collectiveCompact
            ? 'h-[82dvh] max-h-[920px] rounded-t-[30px] shadow-2xl md:h-[85dvh] md:max-w-[660px] md:rounded-[30px]'
            : 'h-[100dvh] md:h-[min(92dvh,900px)] md:max-h-[900px] md:max-w-[1080px] md:rounded-[30px] md:shadow-2xl'
        }`}
      >
        <header className="relative z-30 flex shrink-0 items-center justify-between border-b border-[#EEE8EF] bg-white/96 px-4 py-3 backdrop-blur md:px-5 md:py-4">
          {collectiveCompact && (
            <span
              aria-hidden="true"
              className="absolute left-1/2 top-1 h-1 w-10 -translate-x-1/2 rounded-full bg-[#D8D1DA] md:hidden"
            />
          )}
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#8B7F8E]">
              {isProduct ? 'Product' : 'Made-to-order service'}
            </p>
            <h2 className="truncate text-lg font-extrabold text-[#18111C]">{title}</h2>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {presentation === 'collective' && (
              <button
                type="button"
                onClick={expanded ? onCollapse : onExpand}
                className="min-h-10 rounded-full border border-[#E8E2EA] px-3 text-xs font-bold text-[#5F3055]"
                aria-label={expanded ? 'Back to shopping sheet' : 'View full item'}
              >
                {expanded ? 'Back to sheet' : 'Full details ↗'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#F5F2F6] text-xl text-[#4D434F]"
              aria-label="Close item"
            >
              ×
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white pb-28 md:pb-0">
          <div
            className={
              collectiveCompact
                ? ''
                : 'md:grid md:grid-cols-[minmax(0,0.94fr)_minmax(0,1.06fr)] md:items-start'
            }
          >
            <div
              className={
                collectiveCompact
                  ? ''
                  : 'md:sticky md:top-0 md:min-w-0 md:overflow-hidden md:bg-[#F8F6FA]'
              }
            >
              {safeAiImageUrl ? (
                <div className="bg-[#F8F5FA] px-4 pb-3 pt-3">
                  <div className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-[#E8DDEA] bg-white p-3">
                    <span className="self-start rounded-full bg-[#5F3055] px-3 py-1 text-[10px] font-bold text-white">
                      {aiDesignIsReference
                        ? '✦ Collective design reference'
                        : '✦ Your Fiza AI design'}
                    </span>
                    <img
                      src={safeAiImageUrl}
                      alt={`Your AI-designed ${title}`}
                      loading="eager"
                      decoding="async"
                      className="mt-2 max-h-[220px] w-full object-contain"
                    />
                    <p className="mt-2 text-center text-[11px] text-[#766B7C]">
                      {aiDesignIsReference
                        ? 'Inspiration from Collective. Confirm options, materials and result with the business.'
                        : 'Saved design views will accompany the order. The business must confirm feasibility.'}
                    </p>
                  </div>
                  <details className="mx-auto mt-2 max-w-md rounded-xl bg-white px-3 py-2 text-xs text-[#5F3055]">
                    <summary className="cursor-pointer font-bold">
                      See original service photos
                    </summary>
                    <FizaPdpGallery item={item} itemName={title} compact />
                  </details>
                </div>
              ) : !isProduct && uploadedItemImage ? (
                <div className="bg-[#F8F5FA] px-4 pb-3 pt-3">
                  <div className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-[#E8DDEA] bg-white p-3">
                    <span className="self-start rounded-full bg-[#ECE1F1] px-3 py-1 text-[10px] font-bold text-[#5F3055]">
                      Your uploaded item image
                    </span>
                    <img
                      src={uploadedItemImage}
                      alt={`Uploaded reference for ${title}`}
                      decoding="async"
                      className="mt-2 max-h-[220px] w-full object-contain"
                    />
                  </div>
                  <details className="mx-auto mt-2 max-w-md rounded-xl bg-white px-3 py-2 text-xs text-[#5F3055]">
                    <summary className="cursor-pointer font-bold">See merchant item photos</summary>
                    <FizaPdpGallery item={item} itemName={title} compact />
                  </details>
                </div>
              ) : (
                <FizaPdpGallery item={item} itemName={title} compact={collectiveCompact} />
              )}
            </div>

            <div className="min-w-0 space-y-5 px-4 py-5 md:px-6">
              {!isProduct && (
                <section
                  className="rounded-2xl border border-[#E8DEE9] bg-[#FCFAFD] p-3"
                  aria-label="Item reference image"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-extrabold text-[#332339]">
                        Upload an image for this item
                      </p>
                      <p className="mt-1 text-xs text-[#8A7D8D]">
                        Optional. Add your own design, inspiration or item photograph.
                      </p>
                    </div>
                    {uploadedItemImage && (
                      <img
                        src={uploadedItemImage}
                        alt="Your uploaded item reference"
                        loading="lazy"
                        decoding="async"
                        className="h-20 w-20 shrink-0 rounded-xl border border-[#E9E2EC] object-contain"
                      />
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <label className="cursor-pointer rounded-xl border border-[#DCD1DF] bg-white px-4 py-2.5 text-xs font-extrabold text-[#5F3055]">
                      {uploadingItemImage
                        ? 'Preparing image…'
                        : uploadedItemImage
                          ? 'Replace image'
                          : 'Choose image'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={uploadingItemImage}
                        className="sr-only"
                        onChange={(event) => {
                          const file = event.currentTarget.files?.[0];
                          event.currentTarget.value = '';
                          void handleItemImageUpload(file);
                        }}
                      />
                    </label>
                    {uploadedItemImage && (
                      <button
                        type="button"
                        onClick={() => setUploadedItemImage('')}
                        className="text-xs font-bold text-[#805270] underline"
                      >
                        Remove image
                      </button>
                    )}
                  </div>
                  {itemImageError && (
                    <p role="alert" className="mt-2 text-xs text-red-600">
                      {itemImageError}
                    </p>
                  )}
                  <p className="mt-2 text-[11px] leading-4 text-[#847988]">
                    Preview only in this prototype: shown on the item, cart and checkout; not
                    uploaded or attached to the final Darzee order.
                  </p>
                </section>
              )}
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  {!collectiveCompact && (
                    <h1 className="text-2xl font-extrabold text-[#18111C]">{title}</h1>
                  )}
                  <p className="mt-1 text-sm text-[#756B78]">
                    From {businessName || merchant.username || 'this business'}
                  </p>
                </div>
                <strong className="shrink-0 text-lg text-[#25223A]">
                  {validBasePrice ? money(unitPrice, currency) : 'Price unavailable'}
                </strong>
              </div>

              {canShowVerifiedItemReviews && (
                <section
                  aria-label="Verified purchased-item reviews"
                  className="rounded-xl border border-[#EDE5EF] bg-white px-3 py-3"
                >
                  <p className="mb-1 text-xs font-extrabold text-[#35283B]">
                    Verified customer reviews
                  </p>
                  <PublicCommerceReviews
                    username={merchant.username}
                    type={isProduct ? 'product' : 'service'}
                    itemId={reviewCatalogId}
                    allowLocalSampleToggle={false}
                  />
                  <p className="mt-1 text-[11px] text-[#817785]">
                    Reviews from customers who purchased and received this item.
                  </p>
                </section>
              )}

              {description && (
                <section
                  aria-label="Item description"
                  className="rounded-xl bg-[#FAF8FB] px-3 py-3"
                >
                  <h3 className="text-xs font-extrabold text-[#35283B]">Description</h3>
                  <p className="mt-1 whitespace-pre-line break-words text-sm leading-6 text-[#625768]">
                    {description}
                  </p>
                </section>
              )}

              {merchant.customerSafe && merchant.username && (
                <BusinessPolicies key={merchant.username} username={merchant.username} />
              )}

              {socialActions && presentation === 'collective' && (
                <div className="rounded-2xl border border-[#EEE8EF] bg-[#FAF9FB] px-3 py-2">
                  {socialActions}
                </div>
              )}
              {presentation === 'collective' && (
                <p className="text-[11px] text-[#81788A]">
                  Choose any customization here, or open full details for more photos. Taxes and
                  delivery are calculated by Darzee before payment.
                </p>
              )}

              {isProduct ? (
                <div className="space-y-5">
                  {lockProductConfiguration && (
                    <p className="rounded-xl border border-[#E7DCE8] bg-[#FAF7FA] px-3 py-2 text-xs text-[#5F3055]">
                      Fabric variant and quantity were chosen in Business Studio. Return to Studio
                      to change this design before confirming.
                    </p>
                  )}
                  {variantGroups.map((group: any, index: number) => {
                    const key = groupKey(group, index);
                    const values = Array.isArray(group?.values) ? group.values : [];

                    return (
                      <section
                        key={key}
                        className="border-t border-[#EEE8EF] pt-4 first:border-t-0 first:pt-0"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="text-sm font-extrabold text-[#25223A]">
                            {groupLabel(group, index)}
                          </h3>
                          <span className="text-[11px] font-bold text-[#8B7F8E]">Required</span>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {values.map((value: any, valueIndex: number) => {
                            const valueId = optionValueId(value, valueIndex);
                            const selected = productSelections[key] === valueId;
                            const variantImage = String(
                              value?.image_url ||
                                value?.imageUrl ||
                                value?.icon_url ||
                                value?.iconUrl ||
                                ''
                            );

                            return (
                              <button
                                key={valueId}
                                type="button"
                                disabled={lockProductConfiguration}
                                onClick={() =>
                                  setProductSelections((current) => ({
                                    ...current,
                                    [key]: valueId,
                                  }))
                                }
                                aria-pressed={selected}
                                className={`flex min-h-12 min-w-[72px] items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold transition active:scale-[0.98] ${
                                  selected
                                    ? 'border-[#5B5FEC] bg-[#F0EEFF] text-[#4643A7]'
                                    : 'border-[#DDD7E0] bg-white text-[#514853] hover:border-[#BAAFD1]'
                                }`}
                              >
                                {variantImage.startsWith('https://') && (
                                  <img
                                    src={variantImage}
                                    alt=""
                                    loading="lazy"
                                    decoding="async"
                                    className="h-10 w-10 shrink-0 rounded-lg bg-white object-contain"
                                  />
                                )}
                                {optionValueLabel(value, valueIndex)}
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    );
                  })}

                  {quantityPrecision > 0 &&
                    (!quantityInputValid ||
                      (selectedVariant && !exactVariantSupported(selectedVariant))) && (
                      <p
                        role="status"
                        className="rounded-2xl bg-[#FFF7E8] px-3 py-2.5 text-xs font-bold text-[#8B6418]"
                      >
                        {!quantityInputValid
                          ? 'Enter a valid measured quantity.'
                          : 'Measured product checkout is not available for this variant yet.'}
                      </p>
                    )}
                  {!productReady && variantGroups.length > 0 && (
                    <p className="rounded-2xl bg-[#FFF7E8] px-3 py-2.5 text-xs font-bold text-[#8B6418]">
                      Select all required variants to continue.
                    </p>
                  )}

                  <div className="flex items-center justify-between border-t border-[#EEE8EF] pt-4">
                    <span className="text-sm font-extrabold text-[#25223A]">Quantity</span>
                    <div className="flex items-center rounded-full border border-[#DDD7E0]">
                      <button
                        type="button"
                        disabled={lockProductConfiguration || quantity <= quantityStep}
                        onClick={() => {
                          const next = Math.max(
                            quantityStep,
                            Number((quantity - 1).toFixed(quantityPrecision))
                          );
                          setQuantity(next);
                          setQuantityText(String(next));
                        }}
                        className="h-11 w-11 text-lg font-bold text-[#5F3055] disabled:opacity-30"
                        aria-label="Decrease quantity"
                      >
                        −
                      </button>
                      {quantityPrecision ? (
                        <input
                          aria-label="Measured product quantity"
                          inputMode="decimal"
                          type="text"
                          disabled={lockProductConfiguration}
                          value={quantityText}
                          onChange={(event) => {
                            const raw = event.target.value;
                            setQuantityText(raw);

                            if (
                              /^\d+(?:\.\d+)?$/.test(raw) &&
                              validCartQuantity(quantityIdentity, Number(raw))
                            ) {
                              setQuantity(Number(raw));
                            }
                          }}
                          className="w-20 bg-transparent text-center text-sm font-bold text-[#25223A]"
                        />
                      ) : (
                        <strong className="min-w-9 text-center text-sm text-[#25223A]">
                          {quantity}
                        </strong>
                      )}
                      <button
                        type="button"
                        disabled={
                          lockProductConfiguration ||
                          (publicVariantStock(selectedVariant) !== null &&
                            quantity >= Number(publicVariantStock(selectedVariant)))
                        }
                        onClick={() => {
                          const stock = publicVariantStock(selectedVariant);
                          const next = Number(
                            Math.min(quantity + 1, stock ?? quantity + 1).toFixed(quantityPrecision)
                          );
                          setQuantity(next);
                          setQuantityText(String(next));
                        }}
                        className="h-11 w-11 text-lg font-bold text-[#5F3055] disabled:opacity-30"
                        aria-label="Increase quantity"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <section className="rounded-[22px] border border-[#E8E2EA] bg-[#FAF9FD] p-4">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#8B7F8E]">
                      Includes
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {pieces.map((piece: any, index: number) => {
                        const pieceId = String(piece?.id || index);
                        const complete =
                          pieceOptionsReady(piece, index) ||
                          measurementCount(pieceId, pieceConfigs[pieceId]) > 0;
                        const active = activePieceId === pieceId;

                        return (
                          <button
                            key={pieceId}
                            type="button"
                            onClick={() => {
                              setActivePieceId(pieceId);
                              void ensurePieceConfig(piece);
                            }}
                            className={`rounded-full border px-3 py-2 text-xs font-extrabold transition ${
                              active
                                ? 'border-[#5B5FEC] bg-[#F0EEFF] text-[#5B5FEC]'
                                : complete
                                  ? 'border-[#BFE8D1] bg-[#ECFDF3] text-[#16804A]'
                                  : 'border-[#DED7E2] bg-white text-[#5F3055]'
                            }`}
                          >
                            {piece?.label || piece?.name || `Piece ${index + 1}`}
                            {complete ? ' ✓' : ''}
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {activePiece && (
                    <section className="rounded-[22px] border border-[#E8E2EA] bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#8B7F8E]">
                            Piece {activePieceIndex + 1} of {pieces.length}
                          </p>
                          <h3 className="mt-1 text-xl font-extrabold text-[#25223A]">
                            {activePiece?.label || activePiece?.name}
                          </h3>
                        </div>
                        {pieceLoading[activePieceId] && (
                          <span className="text-xs font-bold text-[#8B7F8E]">Loading…</span>
                        )}
                      </div>

                      {pieceErrors[activePieceId] && (
                        <div
                          role="alert"
                          className="mt-3 rounded-xl border border-[#F0D7D7] bg-[#FFF7F7] p-3 text-xs text-[#8A4040]"
                        >
                          {pieceErrors[activePieceId]}
                          <button
                            type="button"
                            onClick={() => void ensurePieceConfig(activePiece)}
                            className="ml-2 font-extrabold underline"
                          >
                            Retry
                          </button>
                        </div>
                      )}

                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            void ensurePieceConfig(activePiece);
                            setServiceEditor('options');
                          }}
                          className="rounded-xl border border-[#DDD7E0] bg-[#FAF9FD] px-3 py-3 text-left active:scale-[0.99] transition"
                        >
                          <span className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#8B7F8E]">
                            Options
                          </span>
                          <strong className="mt-1 block text-sm text-[#25223A]">
                            {pieceOptionsReady(activePiece, activePieceIndex)
                              ? 'Selected ✓'
                              : 'Optional · Choose styles'}
                          </strong>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            void ensurePieceConfig(activePiece);
                            setServiceEditor('measurements');
                          }}
                          className="rounded-xl border border-[#DDD7E0] bg-[#FAF9FD] px-3 py-3 text-left active:scale-[0.99] transition"
                        >
                          <span className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#8B7F8E]">
                            Measurements
                          </span>
                          <strong className="mt-1 block text-sm text-[#25223A]">
                            {measurementChoices[activePieceId] === 'now'
                              ? `${measurementCount(activePieceId, activeConfig)} added`
                              : measurementChoices[activePieceId] === 'later'
                                ? 'Add later'
                                : 'Optional · Add now'}
                          </strong>
                        </button>
                      </div>
                    </section>
                  )}

                  <section className="flex items-center justify-between border-t border-[#EEE8EF] pt-4">
                    <span className="text-sm font-extrabold text-[#25223A]">Quantity</span>
                    <div className="flex items-center rounded-full border border-[#DDD7E0]">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                        className="h-11 w-11 text-lg font-bold text-[#5F3055]"
                      >
                        −
                      </button>
                      <strong className="min-w-9 text-center text-sm text-[#25223A]">
                        {quantity}
                      </strong>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() => setQuantity((current) => current + 1)}
                        className="h-11 w-11 text-lg font-bold text-[#5F3055]"
                      >
                        +
                      </button>
                    </div>
                  </section>

                  <section className="space-y-3 border-t border-[#EEE8EF] pt-4">
                    <label className="block text-xs font-bold text-[#5F5662]">
                      Needed by <span className="font-normal text-[#9A919D]">Optional</span>
                      <input
                        type="date"
                        value={requestedDate}
                        onChange={(event) => setRequestedDate(event.target.value)}
                        className="mt-2 w-full rounded-2xl border border-[#DED7E2] px-3 py-3 text-sm outline-none"
                      />
                    </label>
                    <label className="block text-xs font-bold text-[#5F5662]">
                      Instructions <span className="font-normal text-[#9A919D]">Optional</span>
                      <textarea
                        rows={3}
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                        placeholder="Fit, fabric or other instructions…"
                        className="mt-2 w-full rounded-2xl border border-[#DED7E2] px-3 py-3 text-sm outline-none"
                      />
                    </label>
                  </section>

                  <p className="rounded-2xl bg-[#F8F6FD] px-3 py-2.5 text-xs text-[#756B78]">
                    Options and measurements are optional. Leave them blank to arrange details
                    later.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {!serviceEditor && (
          <div className="absolute inset-x-0 bottom-0 z-30 border-t border-[#E8E2EA] bg-white/96 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur md:relative md:px-5">
            <div className="flex items-center gap-2">
              <div className="mr-auto min-w-0 pl-1">
                <small className="block text-[10px] font-bold text-[#8B7F8E]">
                  {quantity > 1
                    ? `${quantity} × ${
                        unitPrice > 0 ? money(unitPrice, currency) : 'Price unavailable'
                      }`
                    : 'Catalog estimate'}
                </small>
                <strong className="block text-base text-[#25223A]">
                  {validBasePrice ? money(total, currency) : 'Price unavailable'}
                </strong>
                {validBasePrice && (
                  <small className="text-[9px] text-[#887E90]">
                    Tax and delivery confirmed at checkout
                  </small>
                )}
              </div>
              {validBasePrice && !currency && (
                <span className="text-right text-[11px] text-[#9A4D4D]">
                  Business currency unavailable
                </span>
              )}
              {designAttachmentIssue && (
                <p role="alert" className="col-span-2 text-xs font-semibold text-[#A34456]">
                  {designAttachmentIssue}
                </p>
              )}
              {!isProduct && companionMaterialDrafts.length > 0 && (
                <p className="col-span-2 text-xs font-semibold text-[#5F3055]">
                  Your service + {companionMaterialDrafts.length} selected material
                  {companionMaterialDrafts.length === 1 ? '' : 's'} will be added together. Quick
                  checkout includes all of them without changing your saved cart.
                </p>
              )}
              {!missingSellingPrice && (
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={!readyToPurchase}
                  className={`min-h-12 rounded-2xl px-4 text-xs font-extrabold ${
                    readyToPurchase
                      ? 'border border-[#D8D1DA] bg-white text-[#5F3055]'
                      : 'bg-[#ECE8EE] text-[#A199A4]'
                  }`}
                >
                  {addedLineId ? 'Update cart' : 'Add to cart'}
                </button>
              )}
              {!missingSellingPrice && (
                <button
                  type="button"
                  onClick={handleQuickCheckout}
                  disabled={!readyToPurchase || previewEnabled}
                  className={`min-h-12 rounded-2xl px-4 text-xs font-extrabold ${
                    readyToPurchase
                      ? 'bg-[#5B5FEC] text-white shadow-[0_8px_22px_rgba(91,95,236,0.2)]'
                      : 'bg-[#E8E4EC] text-[#A199A4]'
                  }`}
                >
                  Quick checkout
                </button>
              )}
              {missingSellingPrice && (
                <span className="max-w-[52%] text-right text-xs font-semibold text-[#84788A]">
                  Price unavailable · Ordering unavailable
                </span>
              )}
            </div>
          </div>
        )}

        {serviceEditor && activePiece && (
          <div className="absolute inset-0 z-40 flex flex-col bg-white">
            <header className="flex shrink-0 items-center justify-between border-b border-[#EEE8EF] px-4 py-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#8B7F8E]">
                  {serviceEditor === 'options' ? 'Customize' : 'Measurements'}
                </p>
                <h3 className="text-lg font-extrabold text-[#25223A]">
                  {activePiece?.label || activePiece?.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setServiceEditor(null)}
                className="grid h-10 w-10 place-items-center rounded-full bg-[#F5F2F6] text-xl"
                aria-label="Close editor"
              >
                ×
              </button>
            </header>

            <div className="grid shrink-0 grid-cols-[42px_1fr_42px] items-center gap-3 border-b border-[#EEE8EF] px-4 py-2.5">
              <button
                type="button"
                disabled={activePieceIndex === 0}
                onClick={() => changePiece(activePieceIndex - 1)}
                className="grid h-10 w-10 place-items-center rounded-full border border-[#DDD7E0] disabled:opacity-30"
              >
                ‹
              </button>
              <div className="text-center">
                <strong className="block text-sm text-[#25223A]">
                  {activePiece?.label || activePiece?.name}
                </strong>
                <small className="text-[10px] text-[#8B7F8E]">
                  Piece {activePieceIndex + 1} of {pieces.length}
                </small>
              </div>
              <button
                type="button"
                disabled={activePieceIndex >= pieces.length - 1}
                onClick={() => changePiece(activePieceIndex + 1)}
                className="grid h-10 w-10 place-items-center rounded-full border border-[#DDD7E0] disabled:opacity-30"
              >
                ›
              </button>
            </div>

            {process.env.NODE_ENV === 'development' && !previewEnabled && merchant.username && (
              <details className="mx-4 mt-2 rounded-xl border border-dashed border-[#E8E2EA] p-2 text-[11px] text-[#8B7F8E]">
                <summary className="cursor-pointer font-semibold">Catalog data diagnostics</summary>
                <p className="mt-2">Piece ID: {activePieceId}</p>
                <p>
                  Measurements request:{' '}
                  {pieceRequestStatus[activePieceId]?.measurements || 'Not requested'}
                </p>
                <p>
                  Options request: {pieceRequestStatus[activePieceId]?.options || 'Not requested'}
                </p>
                <p>Measurements: {activeConfig?.measurements?.length ?? 'not loaded'}</p>
                <p>
                  Measurement images:{' '}
                  {
                    (activeConfig?.measurements || []).filter((entry: any) =>
                      Boolean(entry?.iconUrl || entry?.imageUrl || entry?.icon_url)
                    ).length
                  }
                </p>
                <p>Option groups: {activeConfig?.optionGroups?.length ?? 'not loaded'}</p>
                <p>
                  Option images:{' '}
                  {(activeConfig?.optionGroups || []).reduce(
                    (count: number, group: any) =>
                      count +
                      (Array.isArray(group?.values)
                        ? group.values.filter((value: any) =>
                            Boolean(value?.imageUrl || value?.image_url)
                          ).length
                        : 0),
                    0
                  )}
                </p>
                {String(process.env.REACT_APP_BASE_API_URL || '').trim() && (
                  <div className="mt-2 flex gap-3 font-bold underline">
                    <a
                      href={`${String(process.env.REACT_APP_BASE_API_URL || '').replace(
                        /\/+$/,
                        ''
                      )}/${commerceApiPaths.customerServiceMeasurements(
                        merchant.username,
                        activePieceId,
                        'COLLECTIVE'
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Raw measurements
                    </a>
                    <a
                      href={`${String(process.env.REACT_APP_BASE_API_URL || '').replace(
                        /\/+$/,
                        ''
                      )}/${commerceApiPaths.customerServiceStitchOptions(
                        merchant.username,
                        activePieceId,
                        'COLLECTIVE'
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Raw options
                    </a>
                  </div>
                )}
              </details>
            )}

            {serviceEditor === 'measurements' ? (
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-24">
                <p className="py-3 text-xs leading-5 text-[#756B78]">
                  Enter the measurements for this piece. Tap a reference thumbnail to enlarge it.
                  Keyboard Next moves to the next field.
                </p>
                {(pieceLoading[activePieceId] || !activeConfig) && !pieceErrors[activePieceId] && (
                  <div
                    role="status"
                    className="mb-3 rounded-xl bg-[#F8F6FA] p-4 text-sm text-[#756B78]"
                  >
                    Loading measurements for {activePiece?.name || 'this piece'}…
                  </div>
                )}
                {pieceErrors[activePieceId] && (
                  <div
                    role="alert"
                    className="mb-3 rounded-xl border border-[#F0D7D7] bg-[#FFF7F7] p-4 text-sm text-[#8A4040]"
                  >
                    {pieceErrors[activePieceId]}
                    <button
                      type="button"
                      onClick={() => void ensurePieceConfig(activePiece)}
                      className="ml-2 font-bold underline"
                    >
                      Retry
                    </button>
                  </div>
                )}
                {measurementError && (
                  <p
                    role="alert"
                    className="mb-3 rounded-xl bg-[#FFF3F3] p-3 text-xs font-bold text-[#983F48]"
                  >
                    {measurementError}
                  </p>
                )}
                {!pieceLoading[activePieceId] &&
                  !pieceErrors[activePieceId] &&
                  activeConfig &&
                  activeConfig.measurements.length === 0 && (
                    <p className="mb-3 rounded-xl bg-[#F8F6FA] px-4 py-4 text-sm text-[#756B78]">
                      The customer-facing catalog returned no measurements for this piece. You can
                      continue to the next piece.
                    </p>
                  )}
                <div className="space-y-2">
                  {(activeConfig?.measurements || []).map((measurement: any, index: number) => {
                    const key = String(measurement?.id || measurement?.name || index);
                    const value = measurementValues[activePieceId]?.[key] || '';
                    const unit = String(measurement?.unit || 'in');

                    const inputKey = `${activePieceId}:${key}`;
                    const imageUrl = String(
                      measurement?.iconUrl || measurement?.imageUrl || measurement?.icon_url || ''
                    ).trim();

                    return (
                      <div
                        key={key}
                        className={`grid min-h-[64px] grid-cols-[minmax(0,1fr)_116px] items-center gap-2 rounded-2xl border px-3 py-2 ${
                          activeMeasurementKey === key
                            ? 'border-[#5B5FEC] bg-[#FAF9FF]'
                            : 'border-[#E5DFE7] bg-white'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <label
                            htmlFor={inputKey}
                            className="min-w-0 flex-1 text-sm font-bold text-[#514853]"
                          >
                            <small className="mr-1 text-[#9A919D]">{index + 1}.</small>
                            {measurement?.name || `Measurement ${index + 1}`}
                          </label>
                          <FizaMeasurementReference
                            url={imageUrl}
                            name={String(measurement?.name || 'Measurement')}
                          />
                        </div>
                        <div className="flex items-center rounded-xl border border-[#DDD7E0] bg-white px-2">
                          <input
                            id={inputKey}
                            ref={(node) => {
                              measurementInputRefs.current[inputKey] = node;
                            }}
                            inputMode="decimal"
                            enterKeyHint={
                              index === (activeConfig?.measurements || []).length - 1
                                ? 'done'
                                : 'next'
                            }
                            value={value}
                            onFocus={() => setActiveMeasurementKey(key)}
                            onKeyDown={(event) => {
                              if (event.key !== 'Enter') {
                                return;
                              }
                              event.preventDefault();
                              const nextMeasurement = (activeConfig?.measurements || [])[index + 1];

                              if (!nextMeasurement) {
                                event.currentTarget.blur();

                                return;
                              }
                              const nextKey = String(
                                nextMeasurement?.id || nextMeasurement?.name || index + 1
                              );
                              const nextInput =
                                measurementInputRefs.current[`${activePieceId}:${nextKey}`];
                              nextInput?.focus();
                              nextInput?.scrollIntoView({ block: 'center', behavior: 'smooth' });
                            }}
                            onChange={(event) =>
                              updateMeasurement(activePieceId, key, event.target.value)
                            }
                            placeholder="—"
                            className="h-11 min-w-0 flex-1 bg-transparent text-right text-lg font-bold outline-none"
                          />
                          <small className="ml-1 text-[10px] font-bold text-[#8B7F8E]">
                            {unit}
                          </small>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMeasurementChoices((current) => ({
                      ...current,
                      [activePieceId]: 'later',
                    }));

                    if (activePieceIndex < pieces.length - 1) {
                      changePiece(activePieceIndex + 1);
                    } else {
                      setServiceEditor(null);
                    }
                  }}
                  className="mt-4 w-full py-3 text-sm font-bold text-[#5F3055] underline underline-offset-4"
                >
                  Add measurements later
                </button>
              </div>
            ) : (
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-24 pt-3">
                {lockServiceOptions && (
                  <p className="mb-3 rounded-xl border border-[#E9DFEA] bg-[#FAF7FA] p-3 text-xs text-[#5F3055]">
                    Original creator-selected options are locked for this design review. To change
                    them, return to Fiza Studio and choose Customize. Your own measurements and
                    service quantity can still be entered.
                  </p>
                )}
                {(pieceLoading[activePieceId] || !activeConfig) && !pieceErrors[activePieceId] && (
                  <div
                    role="status"
                    className="mb-3 rounded-xl bg-[#F8F6FA] p-4 text-sm text-[#756B78]"
                  >
                    Loading available options for {activePiece?.name || 'this piece'}…
                  </div>
                )}
                {pieceErrors[activePieceId] && (
                  <div
                    role="alert"
                    className="mb-3 rounded-xl border border-[#F0D7D7] bg-[#FFF7F7] p-4 text-sm text-[#8A4040]"
                  >
                    {pieceErrors[activePieceId]}
                    <button
                      type="button"
                      onClick={() => void ensurePieceConfig(activePiece)}
                      className="ml-2 font-bold underline"
                    >
                      Retry
                    </button>
                  </div>
                )}
                {!pieceLoading[activePieceId] &&
                  !pieceErrors[activePieceId] &&
                  activeConfig &&
                  activeConfig.optionGroups.length === 0 && (
                    <p className="mb-3 rounded-xl bg-[#F8F6FA] px-4 py-4 text-sm text-[#756B78]">
                      The customer-facing catalog returned no options for this piece.
                    </p>
                  )}
                {(activeConfig?.optionGroups || []).map((group: any, groupIndex: number) => {
                  const key = pieceGroupKey(activePieceId, group, groupIndex);
                  const type = groupType(group);
                  const values = groupValues(group);
                  const selected = optionSelections[key];

                  return (
                    <section
                      key={key}
                      className="border-b border-[#EEE8EF] py-4 first:pt-1 last:border-0"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h4 className="text-base font-extrabold text-[#25223A]">
                            {groupLabel(group, groupIndex)}
                            <span className="ml-2 text-[10px] font-semibold text-[#938997]">
                              Optional
                            </span>
                          </h4>
                          <small className="text-[10px] text-[#8B7F8E]">
                            {type === 'multi'
                              ? 'Choose any'
                              : type === 'counter'
                                ? 'Enter quantity'
                                : type === 'text'
                                  ? 'Add details'
                                  : 'Choose one'}
                          </small>
                        </div>
                        {selectionPresent(group, selected) && (
                          <span className="text-[10px] font-extrabold text-[#16804A]">
                            ✓ Selected
                          </span>
                        )}
                      </div>

                      {type === 'text' ? (
                        <textarea
                          rows={4}
                          value={selected || ''}
                          readOnly={lockServiceOptions}
                          onChange={(event) =>
                            setOptionSelections((current) => ({
                              ...current,
                              [key]: event.target.value,
                            }))
                          }
                          className="mt-3 w-full rounded-2xl border border-[#DDD7E0] px-3 py-3 text-sm outline-none"
                        />
                      ) : type === 'counter' ? (
                        <div className="mt-3 inline-flex items-center rounded-full border border-[#DDD7E0]">
                          <button
                            type="button"
                            disabled={lockServiceOptions}
                            onClick={() =>
                              setOptionSelections((current) => ({
                                ...current,
                                [key]: Math.max(0, Number(current[key] || 0) - 1),
                              }))
                            }
                            className="h-11 w-11 text-lg font-bold"
                          >
                            −
                          </button>
                          <strong className="min-w-10 text-center text-sm">
                            {Number(selected || 0)}
                          </strong>
                          <button
                            type="button"
                            disabled={lockServiceOptions}
                            onClick={() =>
                              setOptionSelections((current) => ({
                                ...current,
                                [key]: Number(current[key] || 0) + 1,
                              }))
                            }
                            className="h-11 w-11 text-lg font-bold"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
                          {values.map((value: any, valueIndex: number) => {
                            const valueId = optionValueId(value, valueIndex);
                            const active =
                              type === 'multi'
                                ? Array.isArray(selected) && selected.includes(valueId)
                                : selected === valueId;
                            const price = optionValuePrice(value);
                            const optionImage = String(
                              value?.image_url || value?.imageUrl || ''
                            ).trim();

                            return (
                              <button
                                key={valueId}
                                type="button"
                                disabled={lockServiceOptions}
                                onClick={() => setOptionChoice(group, groupIndex, valueId)}
                                className={`relative min-h-[68px] min-w-0 rounded-xl border p-2 text-left transition active:scale-[0.985] ${
                                  active
                                    ? 'border-[#5B5FEC] bg-[#F0EEFF]'
                                    : 'border-[#DDD7E0] bg-white'
                                }`}
                              >
                                <FizaOptionImage
                                  url={optionImage}
                                  label={optionValueLabel(value, valueIndex)}
                                />
                                <strong className="block text-sm text-[#25223A]">
                                  {optionValueLabel(value, valueIndex)}
                                </strong>
                                <small className="mt-1 block text-[10px] text-[#8B7F8E]">
                                  {price > 0 ? `+${money(price, currency)}` : 'Included'}
                                </small>
                                {active && (
                                  <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-[#5B5FEC] text-[10px] text-white">
                                    ✓
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            )}

            <footer className="absolute inset-x-0 bottom-0 z-20 flex gap-2 border-t border-[#EEE8EF] bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
              <button
                type="button"
                onClick={() => {
                  if (activePieceIndex > 0) {
                    changePiece(activePieceIndex - 1);
                  } else {
                    setServiceEditor(null);
                  }
                }}
                className="min-h-12 flex-1 rounded-2xl border border-[#DDD7E0] text-sm font-extrabold text-[#5F3055]"
              >
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  // Optional fields are skippable, even when this piece's
                  // configuration request is delayed or unavailable.
                  if (
                    serviceEditor === 'measurements' &&
                    measurementChoices[activePieceId] !== 'later' &&
                    activeConfig
                  ) {
                    // Validate only values actually supplied; blank fields are
                    // pending and must not block Save or checkout.
                    const invalid = activeConfig.measurements.find(
                      (measurement: any, index: number) => {
                        const key = String(measurement?.id || measurement?.name || index);
                        const raw = String(measurementValues[activePieceId]?.[key] || '').trim();

                        return raw && (!Number.isFinite(Number(raw)) || Number(raw) <= 0);
                      }
                    );

                    if (invalid) {
                      setMeasurementError(
                        'Please enter a positive number or leave this measurement blank.'
                      );
                      const invalidKey = String(invalid?.id || invalid?.name);
                      measurementInputRefs.current[`${activePieceId}:${invalidKey}`]?.focus();

                      return;
                    }
                    const values = measurementValues[activePieceId] || {};

                    if (Object.values(values).some((value) => String(value).trim())) {
                      setMeasurementChoices((current) => ({ ...current, [activePieceId]: 'now' }));
                    }
                  }

                  if (activePieceIndex < pieces.length - 1) {
                    changePiece(activePieceIndex + 1);
                  } else {
                    setServiceEditor(null);
                  }
                }}
                className="min-h-12 flex-[1.4] rounded-2xl bg-[#5B5FEC] text-sm font-extrabold text-white"
              >
                {activePieceIndex < pieces.length - 1 ? 'Next piece' : 'Save'}
              </button>
            </footer>
          </div>
        )}
      </motion.section>

      {showAddedToast && (
        <div className="fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom))] left-1/2 z-[320] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl bg-[#25223A] px-4 py-3 text-white shadow-2xl">
          <div>
            <strong className="block text-sm">Added to cart ✓</strong>
            <small className="text-[10px] text-white/70">{title}</small>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowAddedToast(false);
              openCart();
            }}
            className="rounded-xl bg-white/12 px-3 py-2 text-xs font-extrabold"
          >
            View cart
          </button>
        </div>
      )}
    </div>
  );
}
