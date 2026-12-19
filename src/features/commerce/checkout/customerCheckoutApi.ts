import { exactProductPrecision, validCartQuantity } from '../cart/createFizaCartDraft';
import { commerceEnvironment } from '../api/commerceEnvironment';
import { getValueFromLocalStorage } from '../../../utils/common';
import type { FizaCartDraft } from '../cart/types';

type CheckoutProvider = 'RAZORPAY' | 'STRIPE' | 'PAY_LATER';

export type CustomerCheckoutCapabilities = {
  currency: string;
  payment_mode?: 'TEST' | 'LIVE';
  providers: CheckoutProvider[];
  default_provider?: CheckoutProvider;
  razorpay_connected?: boolean;
  stripe_connected?: boolean;
  pay_later_available?: boolean;
  online_ordering_available?: boolean;
  onlineOrderingAvailable?: boolean;
};

/** docs/fiza-online-order-credit-availability-20261214.md: absent capability is backward compatible. */
export function isOnlineOrderingPaused(capabilities: CustomerCheckoutCapabilities | null): boolean {
  return (
    (capabilities?.online_ordering_available ?? capabilities?.onlineOrderingAvailable) === false
  );
}

export type PreparedCustomerCheckout = {
  checkout_session_id: string;
  status: string;
  provider: CheckoutProvider;
  payment_mode?: 'TEST' | 'LIVE';
  amount: number;
  shipping_charge: number;
  currency: string;
  items_subtotal?: number;
  tax_total?: number;
  items_total?: number;
  line_items?: Array<{
    item_index: number;
    name?: string;
    quantity: number;
    amount_before_tax: number;
    tax_amount: number;
    total: number;
    tax_components?: Array<{ name?: string; rate_percent?: number; amount: number }>;
  }>;
  stripe?: {
    publish_key: string;
    stripe_account_id: string;
    client_secret: string;
    payment_intent_id: string;
  };
  razorpay?: { key_id: string; razorpay_order_id: string };
};

export type CustomerCheckoutRecovery = {
  state:
    | 'COMPLETED'
    | 'REVIEW_QUOTE'
    | 'RESUME_ORIGINAL'
    | 'AUTHORIZATION_PENDING'
    | 'EXPIRED_OR_UNAVAILABLE'
    | 'EXPIRED_VERIFIED_UNPAID'
    | 'CANCELLED'
    | 'CAPTURED_NEEDS_SUPPORT'
    | 'MANUAL_REVIEW';
  checkout_session_id: string;
  prepared?: PreparedCustomerCheckout;
  completed?: CompletedCustomerCheckout;
};

export type CompletedCustomerCheckout = {
  checkout_session_id: string;
  status: string;
  order_id?: number;
  boutique_order_id?: number;
  invoice_no?: string;
  provider?: CheckoutProvider;
  total?: number;
  amount_received?: number;
  balance_due?: number;
  currency?: string;
};

const clean = (value: unknown): string => String(value ?? '').trim();
const positiveId = (value: unknown): number => {
  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0 ? id : 0;
};

/** Do not use the POS merchant token or x-boutique-id in customer checkout. */
export function readFizaCustomerToken(): string {
  try {
    const value = getValueFromLocalStorage('userToken') || getValueFromLocalStorage('token');

    return typeof value === 'string' ? value.trim() : '';
  } catch {
    return '';
  }
}

export async function customerCheckoutRequest<T>(
  username: string,
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown } = {}
): Promise<T> {
  const token = readFizaCustomerToken();

  if (!username || !token) {
    throw new Error('Sign in to Fiza and verify your phone before checkout.');
  }
  const base = String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');

  if (!commerceEnvironment(base)) {
    throw new Error('Customer commerce API is not configured for an approved Darzee environment.');
  }

  if (
    !path.startsWith('/checkout/') &&
    path !== '/checkout/capabilities' &&
    path !== '/addresses' &&
    path !== '/account/ensure' &&
    path !== '/account'
  ) {
    throw new Error('Unexpected customer checkout route.');
  }
  const response = await fetch(`${base}/customer/commerce/${encodeURIComponent(username)}${path}`, {
    method: options.method || 'GET',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
  });
  const raw = await response.text();
  let json: any = {};
  try {
    json = raw ? JSON.parse(raw) : {};
  } catch {
    json = {};
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error(
        'Secure checkout for this business is not available yet. Your items are saved and no payment has been taken.'
      );
    }
    throw new Error(
      json?.message || json?.detail || `Customer checkout request failed (HTTP ${response.status})`
    );
  }

  return json as T;
}

function optionKey(group: any, index: number): string {
  return clean(group?.id || group?.key || group?.name || group?.label || index);
}
function optionValueId(value: any, index: number): string {
  return clean(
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
function optionLabel(value: any): string {
  return clean(
    value?.field_label ?? value?.fieldLabel ?? value?.name ?? value?.label ?? value?.value
  );
}

function buildOptions(item: FizaCartDraft): any[] | null {
  const config: any = item.configuration || {};
  const result: any[] = [];
  for (const piece of item.serviceConfig?.pieces || []) {
    const pieceId = positiveId(piece?.id);

    if (!pieceId) {
      throw new Error('Service piece is missing a Darzee ID.');
    }
    const selectionState: Record<string, any[]> = {
      single_select: [],
      multi_select: [],
      input_number: [],
      multi_line_text: [],
    };
    for (const [index, group] of Array.from((piece.optionGroups || []).entries())) {
      const selected = config?.options?.[`${pieceId}:${optionKey(group, index)}`];

      if (selected === undefined || selected === null || selected === '') {
        continue;
      }
      const originId = positiveId(group?.id);

      if (!originId) {
        throw new Error(`Option ${group?.key || ''} lacks a Darzee ID.`);
      }
      const kind = clean(group?.type || group?.inputType).toUpperCase();
      const base = {
        origin_id: originId,
        label: clean(group?.key || group?.name || group?.label),
      };

      if (kind.includes('COUNTER') || kind === 'INPUT_NUMBER') {
        const qty = Number(selected);

        if (!Number.isFinite(qty) || qty <= 0) {
          continue;
        }
        selectionState.input_number.push({
          ...base,
          values: [],
          number_of_selection: Math.floor(qty),
        });
      } else if (kind.includes('MULTI_LINE') || kind === 'TEXT') {
        if (!clean(selected)) {
          continue;
        }
        selectionState.multi_line_text.push({
          ...base,
          values: [clean(selected)],
          number_of_selection: 1,
        });
      } else {
        const ids = Array.isArray(selected) ? selected : [selected];
        const labels = ids
          .map((id) => {
            const found = (group.values || []).find(
              (value: any, i: number) => optionValueId(value, i) === clean(id)
            );

            if (!found) {
              throw new Error(`Selected option no longer exists: ${group?.key || 'option'}.`);
            }

            return optionLabel(found);
          })
          .filter(Boolean);

        if (!labels.length) {
          continue;
        }
        const bucket = kind.includes('MULTI_SELECT') ? 'multi_select' : 'single_select';
        selectionState[bucket].push({
          ...base,
          values: labels,
          number_of_selection: labels.length,
        });
      }
    }

    if (Object.values(selectionState).some((values) => values.length)) {
      result.push({ atomic_outfit_id: pieceId, ...selectionState });
    }
  }

  if (Object.keys((item.configuration as any)?.options || {}).length && !result.length) {
    throw new Error('The service option configuration must be reselected.');
  }

  return result.length ? result : null;
}

function buildMeasurements(item: FizaCartDraft): any | null {
  const config: any = item.configuration || {};
  const pieces: any[] = [];
  for (const piece of item.serviceConfig?.pieces || []) {
    const pieceId = positiveId(piece.id);

    if (!pieceId) {
      throw new Error('Service piece is missing a Darzee ID.');
    }

    if (config?.measurements?.choices?.[String(pieceId)] !== 'now') {
      continue;
    }
    const entered = config?.measurements?.values?.[String(pieceId)] || {};
    const values: Record<string, number> = {};
    for (const measurement of piece.measurements || []) {
      const key = clean(measurement?.id || measurement?.name);
      const raw = entered[key];

      if (raw === undefined || raw === null || clean(raw) === '') {
        continue;
      }
      const num = Number(raw);

      if (!Number.isFinite(num) || num <= 0) {
        throw new Error(`Invalid measurement for ${piece.name || 'piece'}.`);
      }
      values[clean(measurement.name)] = num;
    }

    if (Object.keys(values).length) {
      pieces.push({ atomic_outfit_id: pieceId, measurements: values });
    }
  }
  const rawScale = clean(config?.measurementScale).toLowerCase();
  const scale =
    rawScale === 'cm' || rawScale === 'feet' || rawScale === 'meter' ? rawScale : 'inch';

  return pieces.length ? { scale, pieces } : null;
}

/**
 * This is the ONLY representation sent to Darzee's customer checkout endpoint.
 * Boutique/customer IDs, unit prices, discounts, tax, currency and totals
 * are never trusted from browser cart state.
 */
export function buildCustomerCheckoutItems(items: FizaCartDraft[]): any[] {
  const measured = items.some((item) => exactProductPrecision(item) > 0);

  if (measured && !items.every((item) => exactProductPrecision(item) > 0)) {
    throw new Error('Please check out measured products separately from other items.');
  }

  return items.map((item) => {
    const id = positiveId(item.item.id);

    if (!id || !validCartQuantity(item, item.quantity)) {
      throw new Error(`Invalid Darzee cart item: ${item.item.name}.`);
    }

    if (item.item.type === 'product') {
      const variantId = positiveId((item.configuration as any)?.backendVariantId);

      if (!variantId) {
        throw new Error(`Select a valid variant for ${item.item.name}.`);
      }

      return {
        origin_type: 'PRODUCT',
        readymade_outfit_id: id,
        readymade_variant_id: variantId,
        ...(exactProductPrecision(item)
          ? { quantity_decimal: item.quantity.toFixed(exactProductPrecision(item)) }
          : { quantity: item.quantity }),
      };
    }

    if (item.item.type !== 'service') {
      throw new Error(`Unsupported Darzee item type: ${item.item.type}.`);
    }
    // Services may have no configured piece customizations. Blank measurements
    // and stitch options are valid and must be sent as null, not invented.
    const configuration: any = item.configuration || {};

    return {
      origin_type: 'SERVICE',
      custom_outfit_id: id,
      quantity: item.quantity,
      special_instructions: clean(configuration.notes),
      requested_date: clean(configuration.requestedDate) || null,
      measurement: buildMeasurements(item),
      new_stitch_options_state: buildOptions(item),
      service_image_sources: (item.serviceImageSources || []).map((source) => {
        if (source.type === 'AI_VERSION') {
          const id = positiveId(source.imageVersionId);

          if (!id) {
            throw new Error('Selected AI design has no saved version.');
          }

          return { type: 'AI_VERSION', image_version_id: id };
        }

        if (source.type === 'REVIEW_PHOTO') {
          const reviewId = positiveId(source.reviewId);
          const mediaId = positiveId(source.mediaId);

          if (!reviewId || !mediaId) {
            throw new Error('Selected review photo is unavailable.');
          }

          return { type: 'REVIEW_PHOTO', review_id: reviewId, media_id: mediaId };
        }
        throw new Error('Unknown service image source.');
      }),
    };
  });
}

export function getCheckoutCapabilities(username: string) {
  return customerCheckoutRequest<CustomerCheckoutCapabilities>(username, '/checkout/capabilities');
}

export function loadVerifiedMerchantAccount(username: string) {
  return customerCheckoutRequest<{
    found?: boolean;
    customer?: { customer_name?: string; email?: string };
  }>(username, '/account');
}

export function loadDeliveryAddresses(username: string) {
  return customerCheckoutRequest<any[]>(username, '/addresses');
}

export function createDeliveryAddress(username: string, address: Record<string, unknown>) {
  return customerCheckoutRequest<any>(username, '/addresses', {
    method: 'POST',
    body: address,
  });
}

export function ensureMerchantCustomer(username: string, customer: Record<string, unknown>) {
  return customerCheckoutRequest<any>(username, '/account/ensure', {
    method: 'POST',
    body: customer,
  });
}

type CustomerCheckoutPrepareArgs = {
  username: string;
  idempotencyKey: string;
  provider: CheckoutProvider;
  fulfillment: 'delivery' | 'pickup';
  addressId: number | null;
  customer: { first_name: string; last_name: string; email?: string; gender?: string };
  items: FizaCartDraft[];
};

/** Pure contract builder: the opt-in is visible and testable without network access. */
export function buildCustomerCheckoutPrepareBody(args: CustomerCheckoutPrepareArgs) {
  if (
    args.items.some((item) => exactProductPrecision(item) > 0) &&
    (args.fulfillment !== 'pickup' || args.provider === 'PAY_LATER')
  ) {
    throw new Error('Measured products currently require pickup and online payment.');
  }

  return {
    idempotency_key: args.idempotencyKey,
    payment_provider: args.provider,
    checkout_source: 'FIZA_AI',
    // Old clients omit the flag and preserve their earlier checkout semantics.
    defer_gateway_initialization: true,
    fulfilment_type: args.fulfillment,
    delivery_address_id: args.fulfillment === 'delivery' ? args.addressId : null,
    customer: args.customer,
    items: buildCustomerCheckoutItems(args.items),
  };
}

export function prepareCustomerCheckout(args: CustomerCheckoutPrepareArgs) {
  return customerCheckoutRequest<PreparedCustomerCheckout>(args.username, '/checkout/prepare', {
    method: 'POST',
    body: buildCustomerCheckoutPrepareBody(args),
  });
}

/** Reconciles the original server-owned payment, never creates a new charge. */
export function recoverCustomerCheckout(username: string, sessionId: string) {
  return customerCheckoutRequest<CustomerCheckoutRecovery>(
    username,
    `/checkout/${encodeURIComponent(sessionId)}/recover`,
    { method: 'POST' }
  );
}

/** Explicit user payment action; never called when merely reviewing taxes. */
export function startCustomerCheckoutPayment(username: string, sessionId: string) {
  return customerCheckoutRequest<PreparedCustomerCheckout>(
    username,
    `/checkout/${encodeURIComponent(sessionId)}/start-payment`,
    { method: 'POST' }
  );
}

export function cancelCustomerCheckout(username: string, sessionId: string) {
  return customerCheckoutRequest<CustomerCheckoutRecovery>(
    username,
    `/checkout/${encodeURIComponent(sessionId)}/cancel`,
    { method: 'POST' }
  );
}

export function getCheckoutStatus(username: string, sessionId: string) {
  return customerCheckoutRequest<CompletedCustomerCheckout>(
    username,
    `/checkout/${encodeURIComponent(sessionId)}`
  );
}
export function confirmCustomerCheckout(
  username: string,
  sessionId: string,
  razorpayPaymentId?: string
) {
  return customerCheckoutRequest<CompletedCustomerCheckout>(
    username,
    `/checkout/${encodeURIComponent(sessionId)}/confirm`,
    {
      method: 'POST',
      body: razorpayPaymentId ? { razorpay_payment_id: razorpayPaymentId } : {},
    }
  );
}
