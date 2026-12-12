import { commerceEnvironment } from '../api/commerceEnvironment';
import { readFizaCustomerToken } from '../checkout/customerCheckoutApi';
import { readFizaCheckoutOwner } from '../checkout/checkoutOwner';

export const FIZA_AI_APPROVAL_ENABLED = process.env.REACT_APP_FIZA_AI_APPROVAL_ENABLED === 'true';

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'CHECKED_OUT';

export type CustomerAiApproval = {
  id: number;
  serviceId: number;
  status: ApprovalStatus;
  proposalRevision: number;
  createdAt: string;
  originalDesignJson: string;
  approvedProposalJson: string | null;
  approvedTotal: number | null;
  requiredAdvance: number | null;
  currency: string | null;
  decisionReason: string | null;
  acceptedProposalRevision: number | null;
  customerAcceptedAt: string | null;
  approvedProposalSha256: string | null;
};

export type ApprovalPage = {
  content: CustomerAiApproval[];
  totalElements: number;
  totalPages: number;
  number: number;
};

export type MaterialProposal = {
  productId: number | null;
  variantId: number | null;
  pieceIds: string[];
  quantity?: number;
  quantityDecimal?: string;
  mode: 'PURCHASE' | 'REFERENCE' | 'CATALOG' | 'CUSTOMER_SUPPLIED';
};

export type CanonicalApprovalOptionHint = {
  selectionKey: string;
  pieceId: number;
  optionId: number;
  valueRefs: string[];
};

export type StudioApprovalDraft = {
  serviceId: number;
  imageVersionId: number;
  selectedImageVersionIds: number[];
  materials: MaterialProposal[];
  options: Record<string, string>;
  optionHints?: CanonicalApprovalOptionHint[];
  instructions: string;
  serviceName: string;
  fulfillmentPreference?: 'PICKUP' | 'DELIVERY';
  preferredDeliveryAddressId?: number | null;
};

export type ApprovalFulfilment = {
  fulfilmentType: 'pickup' | 'delivery';
  deliveryAddressId: number | null;
  measurementRevisionId: number | null;
};

export type ApprovalPaymentQuote = {
  approvalId: number;
  checkoutSessionId: string;
  status: string;
  provider: 'STRIPE' | 'RAZORPAY';
  amountDueNow: number;
  fullOrderTotal: number;
  balanceLater: number;
  currency: string;
  existing: boolean;
};

export type OrderPlacement = {
  approvalId: number;
  orderId: number; // Internal ID: navigation and recovery only.
  boutiqueOrderId?: number | null;
  status: ApprovalStatus;
  alreadyCreated: boolean;
};

export type MerchantApprovedQuote = {
  sourceServiceId: number;
  subtotal: number;
  tax: number;
  delivery: number;
  discount: number;
  extraPrices?: Array<{ name: string; amount: number }>;
  taxes?: Array<{ name: string; percentage: number; amount: number }>;
  total: number;
  requiredAdvance: number;
  currency: string;
  instructions?: string;
  materialsSubtotal?: number;
  serviceSubtotal?: number;
  purchasedProductTax?: number;
  priceTaxMode?: string;
  materials?: Array<{
    productName?: string;
    variantName?: string;
    mode?: string;
    quantity?: number;
    quantityDecimal?: string;
    quantityPrecision?: number;
    quantityUnit?: string;
    lineSubtotal?: number;
    lineTax?: number;
    lineTotal?: number;
    currency?: string;
    pieceIds?: string[];
    unitPrice?: number;
  }>;
  options?: Record<string, string>;
  fulfillmentAssumption?: 'PICKUP_ONLY';
  fulfillmentType?: 'PICKUP' | 'DELIVERY';
  deliveryAddressId?: number;
  destinationPincode?: string;
  deliveryPayer?: 'CUSTOMER' | 'BUSINESS';
  deliveryMethod?: 'SHIPROCKET';
  deliveryWeightKg?: number;
  courierRate?: number;
  revisionHistory?: Array<{
    revision: number;
    sha256: string;
    quote: { total?: number; currency?: string };
  }>;
  checkoutOptions?: Array<{
    atomic_outfit_id: number;
    single_select?: ApprovedOption[];
    multi_select?: ApprovedOption[];
    input_number?: ApprovedOption[];
    multi_line_text?: ApprovedOption[];
  }>;
};
export type ApprovedOption = {
  origin_id: number;
  label: string;
  values: string[];
  price: number;
  image_urls?: Record<string, { image_url: string; reference_id?: string }>;
};

export function approvedOptionRows(quote: MerchantApprovedQuote | null) {
  return (quote?.checkoutOptions || []).flatMap((piece) =>
    [
      ...(piece.single_select || []),
      ...(piece.multi_select || []),
      ...(piece.input_number || []),
      ...(piece.multi_line_text || []),
    ].map((option) => ({ pieceId: piece.atomic_outfit_id, ...option }))
  );
}

const number = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value) ? value : NaN;
const id = (value: unknown): number => {
  const x = Number(value);

  return Number.isSafeInteger(x) && x > 0 ? x : 0;
};
const safeJson = (source: unknown): Record<string, any> | null => {
  if (typeof source !== 'string') {
    return null;
  }
  try {
    const value = JSON.parse(source);

    return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
};

export const previewImage = (url: unknown): string | null => {
  if (typeof url !== 'string') {
    return null;
  }
  try {
    const parsed = new URL(url);

    return parsed.protocol === 'https:' ? parsed.href : null;
  } catch {
    return null;
  }
};

export const originalApprovalDesign = (approval: CustomerAiApproval) =>
  safeJson(approval.originalDesignJson);

/**
 * docs/fiza-approval-compact-ux-v1.md:
 * Match only the original owner-saved image and merchant service from the
 * immutable backend snapshot. Never infer identity from a thumbnail or label.
 */
export function matchingStudioApproval(
  approvals: CustomerAiApproval[],
  rootImageVersionId: number,
  serviceId: number
): CustomerAiApproval | null {
  if (!id(rootImageVersionId) || !id(serviceId)) {
    return null;
  }

  return (
    approvals
      .filter((approval) => {
        if (approval.serviceId !== serviceId) {
          return false;
        }
        const source = originalApprovalDesign(approval);

        return id(source?.rootImageVersionId) === rootImageVersionId;
      })
      .sort((left, right) => right.id - left.id)[0] || null
  );
}

/** docs/fiza-ai-approval-customer-v1.md: saved backend quote, never client pricing. */
export type CustomerSubmittedQuote = {
  ready: boolean;
  needsConfirmation: string[];
  subtotal: number | null;
  tax: number | null;
  total: number | null;
  serviceBaseSubtotal?: number | null;
  materialsSubtotal?: number | null;
  optionsPrice: number;
  currency: string | null;
  fulfillmentAssumption: 'PICKUP_ONLY';
};
export function submittedCustomerQuote(
  approval: CustomerAiApproval
): CustomerSubmittedQuote | null {
  const source = originalApprovalDesign(approval);
  const quote = source?.submittedQuote;

  if (
    !quote ||
    typeof quote.ready !== 'boolean' ||
    !Array.isArray(quote.needsConfirmation) ||
    (quote.total != null && (!Number.isFinite(quote.total) || quote.total < 0)) ||
    (quote.currency != null && !/^[A-Z]{3}$/.test(quote.currency)) ||
    quote.fulfillmentAssumption !== 'PICKUP_ONLY'
  ) {
    return null;
  }

  return quote as CustomerSubmittedQuote;
}

/**
 * docs/fiza-ai-approval-decimal-quote-20261209.md
 * Measured quotes carry server-frozen net, tax and gross amounts. Never
 * reconstruct those amounts from the old integer quantity or a display price.
 * Read-only validation: the backend still owns quote acceptance and payment.
 */
function exactPurchaseLinesReconcile(q: Record<string, any>): boolean {
  const cents = (value: unknown): number | null => {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      return null;
    }

    const minor = Math.round(value * 100);

    return Number.isSafeInteger(minor) && Math.abs(value * 100 - minor) < 0.0001 ? minor : null;
  };
  const rows = q.materials;

  if (
    !Array.isArray(rows) ||
    !rows.length ||
    rows.length > 30 ||
    (q.priceTaxMode !== undefined && q.priceTaxMode !== 'EXCLUSIVE_COMPONENTS_V1')
  ) {
    return false;
  }

  let net = 0;
  let tax = 0;
  const variants = new Set<number>();

  for (const row of rows) {
    if (!row || typeof row !== 'object') {
      return false;
    }

    const measured = row.quantityDecimal != null || row.quantity_decimal != null;

    if (row.mode !== 'PURCHASE') {
      if (measured) {
        return false;
      }

      continue;
    }

    if (
      typeof row.productId !== 'number' ||
      !id(row.productId) ||
      typeof row.variantId !== 'number' ||
      !id(row.variantId) ||
      variants.has(row.variantId) ||
      row.currency !== q.currency ||
      !Number.isFinite(row.unitPrice) ||
      row.unitPrice <= 0
    ) {
      return false;
    }

    variants.add(row.variantId);

    if (measured) {
      const match =
        typeof row.quantityDecimal === 'string'
          ? /^(0|[1-9][0-9]{0,14})(?:\.([0-9]{1,3}))?$/.exec(row.quantityDecimal)
          : null;

      if (
        !match ||
        row.quantity_decimal != null ||
        row.quantity != null ||
        !Number.isInteger(row.quantityPrecision) ||
        row.quantityPrecision < 1 ||
        row.quantityPrecision > 3 ||
        (match[2] || '').length > row.quantityPrecision ||
        !/[1-9]/.test(row.quantityDecimal) ||
        typeof row.quantityUnit !== 'string' ||
        !row.quantityUnit.trim()
      ) {
        return false;
      }
    } else if (
      row.quantityPrecision !== 0 ||
      !Number.isSafeInteger(row.quantity) ||
      row.quantity < 1 ||
      row.quantity > 9999
    ) {
      return false;
    }

    const lineNet = cents(row.lineSubtotal);
    const lineTax = cents(row.lineTax);
    const lineGross = cents(row.lineTotal);

    if (
      lineNet === null ||
      lineTax === null ||
      lineGross === null ||
      lineNet + lineTax !== lineGross ||
      (!measured && cents(row.unitPrice * row.quantity) !== lineNet)
    ) {
      return false;
    }

    net += lineNet;
    tax += lineTax;
  }

  const service = cents(q.serviceSubtotal);
  const quotedTax = cents(q.tax);

  return (
    Number.isSafeInteger(net) &&
    Number.isSafeInteger(tax) &&
    net === cents(q.materialsSubtotal) &&
    tax === cents(q.purchasedProductTax) &&
    quotedTax !== null &&
    quotedTax >= tax &&
    service !== null &&
    service + net === cents(q.subtotal)
  );
}

export function reviewedMerchantQuote(approval: CustomerAiApproval): MerchantApprovedQuote | null {
  if (
    !['APPROVED', 'CHECKED_OUT'].includes(approval.status) ||
    !Number.isSafeInteger(approval.proposalRevision) ||
    approval.proposalRevision < 1 ||
    !/^[0-9a-f]{64}$/.test(approval.approvedProposalSha256 || '')
  ) {
    return null;
  }
  const q = safeJson(approval.approvedProposalJson);

  if (
    !q ||
    id(q.sourceServiceId) !== approval.serviceId ||
    number(q.total) !== number(approval.approvedTotal) ||
    number(q.requiredAdvance) !== number(approval.requiredAdvance) ||
    q.currency !== approval.currency ||
    !Number.isFinite(q.subtotal) ||
    !Number.isFinite(q.tax) ||
    !Number.isFinite(q.delivery) ||
    !Number.isFinite(q.discount) ||
    [q.subtotal, q.tax, q.delivery, q.discount, q.total, q.requiredAdvance].some(
      (x) => typeof x !== 'number' || !Number.isFinite(x) || x < 0
    ) ||
    Math.abs(q.subtotal + q.tax + q.delivery - q.discount - q.total) > 0.001 ||
    q.requiredAdvance > q.total ||
    !/^[A-Z]{3}$/.test(q.currency)
  ) {
    return null;
  }

  const hasExactPurchase =
    Array.isArray(q.materials) &&
    q.materials.some((row: any) => row?.quantityDecimal != null || row?.quantity_decimal != null);

  if (hasExactPurchase) {
    if (!exactPurchaseLinesReconcile(q)) {
      return null;
    }
  } else if (q.materialsSubtotal != null || q.serviceSubtotal != null) {
    if (
      typeof q.materialsSubtotal !== 'number' ||
      typeof q.serviceSubtotal !== 'number' ||
      !Number.isFinite(q.materialsSubtotal) ||
      q.materialsSubtotal < 0 ||
      !Number.isFinite(q.serviceSubtotal) ||
      q.serviceSubtotal < 0 ||
      Math.abs(q.materialsSubtotal + q.serviceSubtotal - q.subtotal) > 0.001
    ) {
      return null;
    }
    const purchases = Array.isArray(q.materials)
      ? q.materials.filter((m: any) => m.mode === 'PURCHASE')
      : [];
    const purchaseTotal = purchases.reduce((sum: number, m: any) => {
      if (
        !Number.isFinite(m.unitPrice) ||
        m.unitPrice <= 0 ||
        !Number.isSafeInteger(m.quantity) ||
        m.quantity <= 0
      ) {
        return NaN;
      }

      return sum + m.unitPrice * m.quantity;
    }, 0);

    if (!Number.isFinite(purchaseTotal) || Math.abs(purchaseTotal - q.materialsSubtotal) > 0.001) {
      return null;
    }
  }

  // docs/fiza-ai-approval-purchased-material-lines-v1.md:
  // A signed pickup quote cannot secretly turn into a delivery charge.
  if (q.fulfillmentType === 'PICKUP') {
    if (
      q.delivery !== 0 ||
      q.deliveryAddressId != null ||
      q.courierRate != null ||
      q.deliveryPayer != null
    ) {
      return null;
    }
  } else if (q.fulfillmentType != null) {
    if (
      q.fulfillmentType !== 'DELIVERY' ||
      !id(q.deliveryAddressId) ||
      typeof q.destinationPincode !== 'string' ||
      !/^[0-9]{6}$/.test(q.destinationPincode) ||
      q.deliveryMethod !== 'SHIPROCKET' ||
      !['CUSTOMER', 'BUSINESS'].includes(q.deliveryPayer) ||
      typeof q.deliveryWeightKg !== 'number' ||
      !Number.isFinite(q.deliveryWeightKg) ||
      q.deliveryWeightKg <= 0 ||
      typeof q.courierRate !== 'number' ||
      !Number.isFinite(q.courierRate) ||
      q.courierRate < 0 ||
      Math.abs(q.delivery - (q.deliveryPayer === 'CUSTOMER' ? q.courierRate : 0)) > 0.001
    ) {
      return null;
    }
  }

  return q as MerchantApprovedQuote;
}

export function approvalSubmission(draft: StudioApprovalDraft) {
  const selected = draft.selectedImageVersionIds;

  if (
    !id(draft.serviceId) ||
    !id(draft.imageVersionId) ||
    !Array.isArray(selected) ||
    selected.length > 4 ||
    selected.some((v) => !id(v)) ||
    new Set(selected).size !== selected.length ||
    selected.includes(draft.imageVersionId)
  ) {
    throw new Error(
      'Select one saved Fiza main image and up to four different saved view versions.'
    );
  }

  if (
    draft.materials.length > 30 ||
    draft.instructions.length > 3000 ||
    Object.keys(draft.options).length > 40
  ) {
    throw new Error('Too many materials, Options or instructions for the request.');
  }
  for (const material of draft.materials) {
    const exact = material.quantityDecimal !== undefined;
    const validQuantity = exact
      ? material.mode === 'PURCHASE' &&
        material.quantity === undefined &&
        typeof material.quantityDecimal === 'string' &&
        /^(0|[1-9][0-9]{0,14})(\.[0-9]{1,3})?$/.test(material.quantityDecimal) &&
        /[1-9]/.test(material.quantityDecimal)
      : typeof material.quantity === 'number' &&
        Number.isSafeInteger(material.quantity) &&
        material.quantity >= 1 &&
        material.quantity <= 9999;

    if (
      !validQuantity ||
      !Array.isArray(material.pieceIds) ||
      material.pieceIds.length > 12 ||
      material.pieceIds.some((x) => !/^[a-zA-Z0-9_-]{1,80}$/.test(x)) ||
      (['CATALOG', 'PURCHASE', 'REFERENCE'].includes(material.mode) && !id(material.productId)) ||
      (material.mode === 'PURCHASE' && !id(material.variantId)) ||
      (material.mode === 'CUSTOMER_SUPPLIED' && (material.productId || material.variantId))
    ) {
      throw new Error('Review your merchant materials and variants before requesting approval.');
    }
  }

  if (
    draft.fulfillmentPreference != null &&
    !['PICKUP', 'DELIVERY'].includes(draft.fulfillmentPreference)
  ) {
    throw new Error('Choose Pickup or Delivery before sending.');
  }

  if (
    draft.fulfillmentPreference === 'DELIVERY' &&
    (!id(draft.preferredDeliveryAddressId) || draft.preferredDeliveryAddressId == null)
  ) {
    throw new Error('Choose a saved delivery address before requesting delivery.');
  }

  if (draft.fulfillmentPreference !== 'DELIVERY' && draft.preferredDeliveryAddressId != null) {
    throw new Error('A pickup request cannot include a delivery address.');
  }
  const hints = draft.optionHints || [];

  if (hints.length > 40) {
    throw new Error('Too many selected merchant Option identities.');
  }
  const seenHintKeys = new Set<string>();
  for (const hint of hints) {
    if (
      !Object.prototype.hasOwnProperty.call(draft.options, hint.selectionKey) ||
      seenHintKeys.has(hint.selectionKey) ||
      !id(hint.pieceId) ||
      !id(hint.optionId) ||
      !Array.isArray(hint.valueRefs) ||
      hint.valueRefs.length < 1 ||
      hint.valueRefs.length > 16 ||
      new Set(hint.valueRefs).size !== hint.valueRefs.length ||
      hint.valueRefs.some((ref) => typeof ref !== 'string' || !ref.trim() || ref.length > 128)
    ) {
      throw new Error('One selected merchant Option identity is invalid.');
    }
    seenHintKeys.add(hint.selectionKey);
  }
  for (const [key, value] of Object.entries(draft.options)) {
    if (!/^[a-zA-Z0-9 _.-]{1,120}$/.test(key) || typeof value !== 'string' || value.length > 500) {
      throw new Error('One selected Option cannot be submitted. Review the service Options.');
    }
  }

  return {
    serviceId: draft.serviceId,
    imageVersionId: draft.imageVersionId,
    idempotencyKey: 'fiza-studio-' + draft.imageVersionId + '-' + draft.serviceId,
    selectedImageVersionIds: selected,
    materials: draft.materials,
    options: draft.options,
    ...(hints.length ? { optionHints: hints } : {}),
    instructions: draft.instructions,
    ...(draft.fulfillmentPreference
      ? {
          fulfillmentPreference: draft.fulfillmentPreference,
          ...(draft.preferredDeliveryAddressId != null
            ? { preferredDeliveryAddressId: draft.preferredDeliveryAddressId }
            : {}),
        }
      : {}),
  };
}

/** Authenticated Fiza owner only; no POS token, merchant context, or live API writes. */
async function approvalRequest<T>(
  username: string,
  route: string,
  options: {
    method?: 'GET' | 'POST';
    body?: unknown;
  } = {}
): Promise<T> {
  if (!FIZA_AI_APPROVAL_ENABLED) {
    throw new Error('AI design approvals are not enabled.');
  }
  const owner = readFizaCheckoutOwner();
  const token = readFizaCustomerToken();

  if (!owner || !token) {
    throw new Error('Sign in to Fiza and verify your phone to review designs.');
  }

  if (!/^[a-zA-Z0-9._-]{1,90}$/.test(username)) {
    throw new Error('Invalid merchant handle.');
  }

  if (
    !/^\/design-approvals(?:\/mine|\/[0-9]+(?:\/(?:accept|place-zero-advance-order|prepare-advance|checkout-session|request-again))?)?(?:\?page=[0-9]+&size=[0-9]+)?$/.test(
      route
    )
  ) {
    throw new Error('Unexpected approval endpoint.');
  }
  const base = String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');

  if (!commerceEnvironment(base)) {
    throw new Error('AI approval API is not configured for an approved Darzee environment.');
  }
  const response = await fetch(
    base + '/customer/commerce/' + encodeURIComponent(username) + route,
    {
      method: options.method || 'GET',
      cache: 'no-store',
      credentials: 'omit',
      headers: {
        Accept: 'application/json',
        Authorization: 'Bearer ' + token,
        ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
    }
  );
  const raw = await response.text();
  let json: any = {};
  try {
    json = raw ? JSON.parse(raw) : {};
  } catch {
    /* render status only */
  }

  if (readFizaCheckoutOwner() !== owner) {
    throw new Error('Fiza account changed. Reopen this approval for the signed-in customer.');
  }

  if (!response.ok) {
    throw new Error(
      json?.message ||
        json?.detail ||
        'AI design approval request failed (HTTP ' + response.status + ')'
    );
  }

  return json as T;
}

/** docs/fiza-ai-old-approval-idempotency-qa-v1.md: stable, private proposal serialization. */
export function canonicalApprovalPayload(value: unknown): string {
  if (Array.isArray(value)) {
    return '[' + value.map(canonicalApprovalPayload).join(',') + ']';
  }

  if (value !== null && typeof value === 'object') {
    const object = value as Record<string, unknown>;

    return (
      '{' +
      Object.keys(object)
        .filter((key) => object[key] !== undefined)
        .sort()
        .map((key) => JSON.stringify(key) + ':' + canonicalApprovalPayload(object[key]))
        .join(',') +
      '}'
    );
  }

  return JSON.stringify(value) || 'null';
}

/**
 * docs/fiza-ai-old-approval-idempotency-qa-v1.md:
 * The v2 key covers the complete customer proposal, not only root/service IDs.
 * Never persist or log the original serialized proposal or user identity.
 */
export async function approvalIdempotencyKeyV2(
  request: ReturnType<typeof approvalSubmission>
): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('A secure browser is required to submit this design.');
  }

  const { idempotencyKey: _legacy, ...proposal } = request;
  const bytes = new TextEncoder().encode(canonicalApprovalPayload(proposal));
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  const hash = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0')
  ).join('');

  return 'fiza-studio-v2-' + hash;
}

/** docs/fiza-ai-old-approval-idempotency-qa-v1.md: send v2 keys for new requests. */
export async function submitAiApproval(username: string, draft: StudioApprovalDraft) {
  const request = approvalSubmission(draft);
  const idempotencyKey = await approvalIdempotencyKeyV2(request);

  return approvalRequest<CustomerAiApproval>(username, '/design-approvals', {
    method: 'POST',
    body: { ...request, idempotencyKey },
  });
}

/**
 * docs/fiza-ai-old-approval-idempotency-qa-v1.md:
 * A root image may have requests on older history pages. Scan all bounded
 * owner-scoped pages and choose the newest request; fail closed if incomplete.
 */
export async function findExistingStudioApprovalAcrossPages(
  fetchPage: (page: number) => Promise<ApprovalPage>,
  rootImageVersionId: number,
  serviceId: number,
  firstPage?: ApprovalPage
): Promise<CustomerAiApproval | null> {
  const initial = firstPage || (await fetchPage(0));
  const totalPages = Math.max(1, Number(initial.totalPages) || 1);
  const limit = 20;
  let newest: CustomerAiApproval | null = null;

  for (let index = 0; index < Math.min(limit, totalPages); index += 1) {
    const response = index === 0 ? initial : await fetchPage(index);
    const candidate = matchingStudioApproval(
      Array.isArray(response.content) ? response.content : [],
      rootImageVersionId,
      serviceId
    );

    if (candidate && (!newest || candidate.id > newest.id)) {
      newest = candidate;
    }
  }

  if (totalPages > limit) {
    console.warn('FIZA_APPROVAL_HISTORY_SCAN_LIMIT', { pages: totalPages });
    throw new Error(
      'Your approval history is too large to safely check for duplicates. Please contact support before submitting this saved design again.'
    );
  }

  if (newest) {
    console.info('FIZA_APPROVAL_EXISTING_REQUEST_FOUND');
  }

  return newest;
}
/**
 * docs/fiza-ai-cancelled-customer-resubmit-v1.md
 * Only the cancelled owner-approved design is copied to a NEW PENDING request.
 * The original checkout/quote cannot be reopened through this endpoint.
 */
export function requestAgainCancelledAiApproval(username: string, originalApprovalId: number) {
  if (!id(originalApprovalId)) {
    throw new Error('Invalid cancelled approval request.');
  }

  return approvalRequest<CustomerAiApproval>(
    username,
    '/design-approvals/' + originalApprovalId + '/request-again',
    { method: 'POST' }
  );
}

export function listAiApprovals(username: string, page = 0) {
  return approvalRequest<ApprovalPage>(
    username,
    '/design-approvals/mine?page=' + Math.max(0, page) + '&size=20'
  );
}
export function loadAiApproval(username: string, approvalId: number) {
  if (!id(approvalId)) {
    throw new Error('Invalid approval request.');
  }

  return approvalRequest<CustomerAiApproval>(username, '/design-approvals/' + approvalId);
}
export function acceptAiApproval(username: string, approval: CustomerAiApproval) {
  if (!reviewedMerchantQuote(approval)) {
    throw new Error('Reload the approved proposal before accepting.');
  }

  return approvalRequest<CustomerAiApproval>(
    username,
    '/design-approvals/' + approval.id + '/accept',
    {
      method: 'POST',
      body: {
        proposalRevision: approval.proposalRevision,
        proposalSha256: approval.approvedProposalSha256,
      },
    }
  );
}
export function placeZeroAdvance(
  username: string,
  approvalId: number,
  fulfilment: ApprovalFulfilment
) {
  return approvalRequest<OrderPlacement>(
    username,
    '/design-approvals/' + approvalId + '/place-zero-advance-order',
    { method: 'POST', body: fulfilment }
  );
}
/**
 * docs/fiza-ai-approval-checkout-recovery-v1.md
 * Read-only discovery. Never prepare a new payment on refresh.
 */
export function existingAiApprovalCheckout(username: string, approvalId: number) {
  if (!id(approvalId)) {
    throw new Error('Invalid approval request.');
  }

  return approvalRequest<{ checkoutSessionId: string | null; status: string }>(
    username,
    '/design-approvals/' + approvalId + '/checkout-session'
  );
}

export function prepareAiAdvance(
  username: string,
  approvalId: number,
  fulfilment: ApprovalFulfilment,
  provider: 'STRIPE' | 'RAZORPAY'
) {
  return approvalRequest<ApprovalPaymentQuote>(
    username,
    '/design-approvals/' + approvalId + '/prepare-advance',
    { method: 'POST', body: { fulfilment, provider } }
  );
}

/** docs/fiza-ai-approval-customer-v1.md: price delta on merchant resent quotes. */
export const previousProposalTotal = (quote: MerchantApprovedQuote | null): number | null => {
  const history = quote?.revisionHistory;
  const previous = history?.length ? history[history.length - 1].quote : null;

  return typeof previous?.total === 'number' && Number.isFinite(previous.total)
    ? previous.total
    : null;
};
