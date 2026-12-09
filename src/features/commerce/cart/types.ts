export type FizaCartChannel = 'fiza';

export type FizaCartMerchant = {
  boutiqueId: number | null;
  portfolioId: number | null;
  username: string;
};

export type FizaCartItemRef = {
  id: string | number;
  type: 'product' | 'service' | string;
  name: string;
};

/** docs/fiza-service-image-attachments.md: IDs, not browser preview URLs. */
export type FizaServiceImageSource =
  | { type: 'AI_VERSION'; imageVersionId: number }
  | { type: 'REVIEW_PHOTO'; reviewId: number; mediaId: number };

export type FizaCartDraft = {
  version: 1;
  channel: FizaCartChannel;
  merchant: FizaCartMerchant;
  item: FizaCartItemRef;
  quantity: number;
  /** Merchant-provided precision for measured products; absent means whole units. */
  quantityPrecision?: number;
  configuration: unknown;
  /** Persisted reference identity for service checkout only. */
  serviceImageSources?: FizaServiceImageSource[];
  /** Presentation-only snapshot; backend recalculates all payable amounts. */
  display?: {
    imageUrl: string;
    /** Browser preview; checkout sends an independent verified version ID. */
    aiDesignImageUrl?: string;
    /** Client-only, size-limited customer-uploaded item image preview. Not sent to checkout API. */
    uploadedItemImageUrl?: string;
    /** Original merchant catalog image, used if the AI URL expires. */
    originalItemImageUrl?: string;
    currency: string;
    basePrice: number;
    unitPrice: number;
    optionExtras?: number;
    /** Display-only merchant option surcharges per service unit. Never used for checkout authority. */
    optionPriceDetails?: Array<{ label: string; price: number }>;
    /** Merchant-provided variant unit, e.g. metre, litre, piece. */
    unit?: string;
    previewOnly?: boolean;
    variantLabels?: string[];
  };
  /** Snapshot of the configured atomic pieces, required to create a safe order payload. */
  serviceConfig?: {
    pieces: Array<{
      id: string | number;
      name: string;
      measurements: Array<{ id: string | number; name: string }>;
      optionGroups: any[];
    }>;
  };
};

/**
 * Fiza active cart state must remain independent from:
 * - Darzee storefront order-cart
 * - Darzee merchant/POS create-order draft
 *
 * Completed checkout may create normal Darzee orders and share customer/order
 * history, but active cart state must not be inferred from customer_id alone.
 */
