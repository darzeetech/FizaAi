import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FaArrowLeft, FaBox, FaSearch, FaStore, FaSyncAlt } from 'react-icons/fa';
import FizaOrderDetailsContent from './FizaOrderDetailsContent';
import FizaOrderReviewSheet from './FizaOrderReviewSheet';
import { REAL_REVIEWS_ENABLED, getMyItemReview, getMyOrderReview } from './customerReviewsApi';
import type { CustomerReview } from './customerReviewsApi';
import { publicBusinessPicture } from './publicBusinessImage';
import { orderFulfilmentLabel, orderSourceLabel, selectVisibleOrders } from './orderPresentation';
import type { OrderListFilter, OrderListSort } from './orderPresentation';
import { loadConsumerOrders } from './api';
import { loadCustomerOrderDetail } from './customerOrderDetail';
import type { CustomerOrderDetail } from './customerOrderDetail';
import type { ConsumerOrderSummary, ConsumerOrdersResponse } from './types';
import {
  fulfillmentFromDetail,
  fulfillmentFromOrder,
  fulfillmentProgress,
} from './orderFulfillment';

type Props = {
  open: boolean;
  onClose: () => void;
};

type ReviewLookup =
  | { status: 'loading' }
  | { status: 'ready'; review: CustomerReview | null }
  | { status: 'error' };

const reviewStars = (review: CustomerReview): string =>
  `${'★'.repeat(Math.max(0, Math.min(5, review.rating)))} ${review.rating}/5`;

// Must stay OFF until backend server-filter PR is deployed to staging.
const SERVER_FILTERS = process.env.REACT_APP_FIZA_ORDER_SERVER_FILTERS === 'true';

const EMPTY: ConsumerOrdersResponse = {
  orders: [],
  page: 0,
  size: 20,
  total_orders: 0,
  has_more: false,
  businesses_count: 0,
};

const formatMoney = (amount?: number | null, currency?: string | null) => {
  const value = Number(amount || 0);
  const code = String(currency || '')
    .trim()
    .toUpperCase();

  if (/^[A-Z]{3}$/.test(code)) {
    try {
      return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: code,
        maximumFractionDigits: 2,
      }).format(value);
    } catch {
      // Fall through to a neutral amount representation.
    }
  }

  return value.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
};

const formatDate = (value?: string | null) => {
  if (!value) {
    return '';
  }
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
};

const businessLabel = (order: ConsumerOrderSummary) =>
  order?.business?.name || order?.business?.username || 'Darzee business';

const FizaOrdersPanel: React.FC<Props> = ({ open, onClose }) => {
  const focusOrderId =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('focus_order_id')
      : null;
  const [data, setData] = useState<ConsumerOrdersResponse>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<ConsumerOrderSummary | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<CustomerOrderDetail | null>(null);
  const [reviewTarget, setReviewTarget] = useState<{ itemId: number | null; label: string } | null>(
    null
  );
  const [detailLoading, setDetailLoading] = useState(false);
  const [savedReviews, setSavedReviews] = useState<Record<string, ReviewLookup>>({});
  const [reviewReloadIndex, setReviewReloadIndex] = useState(0);
  const reviewLookupSequence = useRef(0);
  const [detailError, setDetailError] = useState('');
  const focusOpenedRef = useRef(false);
  const detailRequestSeq = useRef(0);
  const refreshedImageOrders = useRef<Set<number>>(new Set());
  const historyRequestSeq = useRef(0);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<OrderListFilter>('all');
  const [filterBusiness, setFilterBusiness] = useState('');
  const [sort, setSort] = useState<OrderListSort>('recent');
  const [businessPictures, setBusinessPictures] = useState<Record<string, string>>({});
  const [knownBusinesses, setKnownBusinesses] = useState<Record<string, string>>({});
  const serverFilters = useMemo(
    () =>
      SERVER_FILTERS
        ? {
            search: search.trim() || undefined,
            business: filterBusiness || undefined,
            status: filterStatus === 'due' ? 'all' : filterStatus,
            due_only: filterStatus === 'due',
          }
        : undefined,
    [search, filterBusiness, filterStatus]
  );
  const fetchedBusinessPictures = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!open) {
      return;
    }
    const names = Array.from(
      new Set(data.orders.map((o) => o.business?.username || '').filter(Boolean))
    )
      .filter((username) => !fetchedBusinessPictures.current.has(username))
      .slice(0, 12);
    names.forEach((name) => fetchedBusinessPictures.current.add(name));
    let cancelled = false;
    void Promise.all(
      names.map(async (name) => {
        const image = await publicBusinessPicture(name);

        return { name, image };
      })
    ).then((results) => {
      if (cancelled) {
        return;
      }
      setBusinessPictures((current) => {
        const next = { ...current };
        results.forEach(({ name, image }) => {
          if (image) {
            next[name] = image;
          }
        });

        return next;
      });
    });

    return () => {
      cancelled = true;
    };
  }, [data.orders, open]);

  const openOrder = useCallback(async (order: ConsumerOrderSummary) => {
    const requestSeq = ++detailRequestSeq.current;
    setSelectedOrder(order);
    setReviewTarget(null);
    setSelectedDetail(null);
    setDetailError('');
    setDetailLoading(true);
    try {
      const username = order.business?.username || '';

      // docs/fiza-consumer-order-detail-route-v1.md:
      // Fiza-only consumer order reads do not require a Storefront username.
      if (!username && order.order_source !== 'FIZA_AI') {
        throw new Error('This business has not connected its public Storefront username yet.');
      }
      const details = await loadCustomerOrderDetail(username, order.order_id, order.order_source);

      if (
        details.order?.order_id != null &&
        String(details.order.order_id) !== String(order.order_id)
      ) {
        throw new Error('The merchant returned a different order. Details were not displayed.');
      }

      if (detailRequestSeq.current === requestSeq) {
        setSelectedDetail(details);
      }
    } catch (err: any) {
      if (detailRequestSeq.current === requestSeq) {
        setDetailError(err?.message || 'Could not load this order.');
      }
    } finally {
      if (detailRequestSeq.current === requestSeq) {
        setDetailLoading(false);
      }
    }
  }, []);

  /**
   * docs/fiza-order-images-recovery-v1.md: once per verified order, refresh
   * expired short-lived URLs without exposing raw private object paths.
   */
  const refreshOrderImages = useCallback(async () => {
    if (!selectedOrder || refreshedImageOrders.current.has(selectedOrder.order_id)) {
      return;
    }
    const order = selectedOrder;
    refreshedImageOrders.current.add(order.order_id);
    const activeRequest = detailRequestSeq.current;
    try {
      const latest = await loadCustomerOrderDetail(
        order.business?.username || '',
        order.order_id,
        order.order_source
      );

      if (activeRequest !== detailRequestSeq.current) {
        return;
      }

      if (
        latest.order?.order_id != null &&
        String(latest.order.order_id) !== String(order.order_id)
      ) {
        return;
      }
      setSelectedDetail(latest);
    } catch {
      // Keep authorized order details visible even when media refresh fails.
      console.debug('FIZA_ORDER_IMAGE_REFRESH_UNAVAILABLE', { orderId: order.order_id });
    }
  }, [selectedOrder]);

  useEffect(() => {
    if (!open || !focusOrderId || focusOpenedRef.current) {
      return;
    }
    const match = data.orders.find((order) => String(order.order_id) === focusOrderId);

    if (!match) {
      return;
    }
    focusOpenedRef.current = true;
    void openOrder(match);
  }, [open, focusOrderId, data.orders, openOrder]);

  const refresh = useCallback(async () => {
    const seq = ++historyRequestSeq.current;
    setLoading(true);
    setError('');
    try {
      const next = await loadConsumerOrders(0, 20, serverFilters);

      if (historyRequestSeq.current !== seq) {
        return;
      }
      setData(next);
      setKnownBusinesses((current) => {
        const known = { ...current };
        for (const order of next.orders) {
          if (order.business?.username) {
            known[order.business.username] = businessLabel(order);
          }
        }

        return known;
      });
    } catch (err: any) {
      if (historyRequestSeq.current === seq) {
        setError(err?.message || 'Could not load your orders');
      }
    } finally {
      if (historyRequestSeq.current === seq) {
        setLoading(false);
      }
    }
  }, [serverFilters]);

  useEffect(() => {
    if (!open) {
      return;
    }
    // Avoid a network request on every keystroke when the optional
    // server-backed search is enabled. When disabled, this runs once.
    const timer = window.setTimeout(
      () => {
        void refresh();
      },
      SERVER_FILTERS ? 300 : 0
    );

    return () => window.clearTimeout(timer);
  }, [open, refresh]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const afterLogin = () => {
      void refresh();
    };
    window.addEventListener('fiza:auth-changed', afterLogin);
    window.addEventListener('fiza:customer-order-linked', afterLogin);

    return () => {
      window.removeEventListener('fiza:auth-changed', afterLogin);
      window.removeEventListener('fiza:customer-order-linked', afterLogin);
    };
  }, [open, refresh]);

  // Query the authenticated review records only for the order currently opened.
  // Never scan the whole order history or send merchant tokens from the browser.
  useEffect(() => {
    if (!open || !REAL_REVIEWS_ENABLED || !selectedOrder || !selectedDetail) {
      setSavedReviews({});

      return;
    }

    const username = selectedOrder.business?.username;
    const orderId = selectedOrder.order_id;

    if (
      !username ||
      (selectedDetail.order?.order_id != null &&
        String(selectedDetail.order.order_id) !== String(orderId))
    ) {
      return;
    }

    const itemIds = Array.from(
      new Set(
        (selectedDetail.items || [])
          .filter((item) => String(item.status || '').toUpperCase() === 'DELIVERED')
          .map((item) => item.id)
          .filter((id) => Number.isSafeInteger(id) && id > 0)
      )
    );
    const sequence = ++reviewLookupSequence.current;
    const entries: Array<[string, () => Promise<CustomerReview | null>]> = [
      ['order', () => getMyOrderReview(username, orderId)],
      ...itemIds.map((id): [string, () => Promise<CustomerReview | null>] => [
        `item:${id}`,
        () => getMyItemReview(username, orderId, id),
      ]),
    ];

    setSavedReviews(Object.fromEntries(entries.map(([key]) => [key, { status: 'loading' }])));

    // Small batches avoid burst requests on older orders with many delivered items.
    void (async () => {
      const next: Record<string, ReviewLookup> = {};

      for (let i = 0; i < entries.length; i += 4) {
        const batch = entries.slice(i, i + 4);
        const outcomes = await Promise.allSettled(batch.map(([, request]) => request()));

        if (reviewLookupSequence.current !== sequence) {
          return;
        }

        outcomes.forEach((result, index) => {
          next[batch[index][0]] =
            result.status === 'fulfilled'
              ? { status: 'ready', review: result.value }
              : { status: 'error' };
        });
      }

      if (reviewLookupSequence.current === sequence) {
        setSavedReviews(next);
      }
    })();

    return () => {
      reviewLookupSequence.current += 1;
    };
  }, [
    open,
    selectedOrder?.order_id,
    selectedOrder?.business?.username,
    selectedDetail,
    reviewReloadIndex,
  ]);

  useEffect(() => {
    const afterReviewSaved = (event: Event) => {
      const changed = (
        event as CustomEvent<{
          username?: string;
          orderId?: number;
        }>
      ).detail;

      if (
        changed?.username === selectedOrder?.business?.username &&
        changed.orderId === selectedOrder?.order_id
      ) {
        setReviewReloadIndex((index) => index + 1);
      }
    };

    window.addEventListener('fiza:reviews-updated', afterReviewSaved);

    return () => window.removeEventListener('fiza:reviews-updated', afterReviewSaved);
  }, [selectedOrder?.business?.username, selectedOrder?.order_id]);

  const loadMore = useCallback(async () => {
    if (loadingMore || !data.has_more) {
      return;
    }
    const seq = historyRequestSeq.current;

    setLoadingMore(true);
    setError('');
    try {
      const next = await loadConsumerOrders(data.page + 1, data.size || 20, serverFilters);

      if (historyRequestSeq.current !== seq) {
        return;
      }
      setData((current) => {
        const existingIds = new Set(current.orders.map((order) => order.order_id));
        const appended = next.orders.filter((order) => !existingIds.has(order.order_id));

        return {
          ...next,
          orders: [...current.orders, ...appended],
        };
      });
    } catch (err: any) {
      setError(err?.message || 'Could not load more orders');
    } finally {
      setLoadingMore(false);
    }
  }, [data.has_more, data.page, data.size, loadingMore, serverFilters]);

  const subtitle = useMemo(() => {
    if (loading) {
      return 'Loading your Darzee orders…';
    }

    if (!data.total_orders) {
      return 'Orders from businesses you shop with will appear here.';
    }
    const businesses =
      data.businesses_count === 1 ? '1 business' : `${data.businesses_count} businesses`;

    return `${data.total_orders} orders across ${businesses}`;
  }, [data.businesses_count, data.total_orders, loading]);

  const businessOptions = Object.entries(knownBusinesses).sort((a, b) => a[1].localeCompare(b[1]));

  const visibleOrders = selectVisibleOrders(data.orders, {
    text: search,
    status: filterStatus,
    business: filterBusiness,
    sort,
  });

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[150] flex flex-col bg-[#F8F9FB]">
      <div className="flex items-center gap-3 border-b border-[#ECE9F8] bg-white px-4 py-4">
        <button
          type="button"
          onClick={onClose}
          className="grid h-10 w-10 place-items-center rounded-xl border border-[#ECE9F8] text-[#5F5B6F]"
          aria-label="Back to profile"
        >
          <FaArrowLeft size={18} />
        </button>
        <div className="min-w-0 flex-1">
          <div className="text-[17px] font-extrabold text-[#18111C]">My orders</div>
          <div className="truncate text-[11px] font-semibold text-[#8B7F8E]">{subtitle}</div>
        </div>
        <button
          type="button"
          onClick={() => void refresh()}
          disabled={loading}
          className="grid h-10 w-10 place-items-center rounded-xl border border-[#ECE9F8] bg-white text-[#5F5B6F] disabled:opacity-50"
          aria-label="Refresh orders"
        >
          <FaSyncAlt size={14} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] lg:pr-[59%] lg:pl-6">
        {error && (
          <div className="mx-auto mb-4 max-w-md rounded-2xl border border-[#F0D8DE] bg-[#FFF5F7] px-4 py-3 text-sm font-semibold text-[#9A4353]">
            {error}
          </div>
        )}

        {(data.orders.length > 0 ||
          (SERVER_FILTERS && Boolean(search || filterBusiness || filterStatus !== 'all'))) && (
          <section
            aria-label="Filter orders"
            className="mx-auto mb-4 max-w-2xl space-y-3 rounded-2xl border border-[#ECE9F8] bg-white p-3 sm:p-4 lg:max-w-none"
          >
            <label className="flex items-center gap-2 rounded-xl border border-[#E8E1EA] bg-[#FAF9FC] px-3 py-2 focus-within:border-[#5F3055]">
              <FaSearch aria-hidden="true" className="shrink-0 text-[#85758A]" />
              <input
                type="search"
                aria-label="Search businesses or order numbers"
                placeholder="Search business, order number, status"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['all', 'All'],
                  ['active', 'In progress'],
                  ['delivered', 'Delivered'],
                  ['due', 'Payment due'],
                ] as Array<[OrderListFilter, string]>
              ).map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  onClick={() => setFilterStatus(value)}
                  aria-pressed={filterStatus === value}
                  className={`rounded-full border px-3 py-2 text-xs font-bold transition ${
                    filterStatus === value
                      ? 'border-[#5F3055] bg-[#5F3055] text-white'
                      : 'border-[#E8E1EA] bg-white text-[#605566] hover:bg-[#FAF5FB]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="min-w-0">
                <span className="mb-1 block text-[11px] font-semibold text-[#807986]">
                  Business
                </span>
                <select
                  aria-label="Filter by business"
                  value={filterBusiness}
                  onChange={(e) => setFilterBusiness(e.target.value)}
                  className="w-full min-w-0 rounded-xl border border-[#E8E1EA] bg-white px-2 py-2 text-xs font-semibold"
                >
                  <option value="">All businesses</option>
                  {businessOptions.map(([username, name]) => (
                    <option key={username} value={username}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="min-w-0">
                <span className="mb-1 block text-[11px] font-semibold text-[#807986]">Sort by</span>
                <select
                  aria-label="Sort orders"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as OrderListSort)}
                  className="w-full min-w-0 rounded-xl border border-[#E8E1EA] bg-white px-2 py-2 text-xs font-semibold"
                >
                  <option value="recent">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="amount_high">Highest amount</option>
                </select>
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#807986]">
              <span>
                {SERVER_FILTERS ? data.total_orders : visibleOrders.length} matching{' '}
                {SERVER_FILTERS ? 'orders' : 'loaded orders'}
              </span>
              {(search || filterStatus !== 'all' || filterBusiness || sort !== 'recent') && (
                <button
                  type="button"
                  className="font-bold text-[#5F3055]"
                  onClick={() => {
                    setSearch('');
                    setFilterBusiness('');
                    setFilterStatus('all');
                    setSort('recent');
                  }}
                >
                  Clear filters
                </button>
              )}
            </div>
            {data.has_more && (
              <p className="text-[11px] text-[#967E8B]">
                {SERVER_FILTERS
                  ? 'Search and status filters cover your full eligible order history. Sorting applies to the loaded page.'
                  : 'Filters search loaded orders only. Load more below to include older orders.'}
              </p>
            )}
          </section>
        )}

        {loading && data.orders.length === 0 ? (
          <div className="mx-auto max-w-md space-y-3">
            {[0, 1, 2].map((key) => (
              <div
                key={key}
                className="h-32 animate-pulse rounded-3xl border border-[#ECE9F8] bg-white"
              />
            ))}
          </div>
        ) : data.orders.length === 0 && error ? (
          <div className="mx-auto max-w-md rounded-2xl border border-[#F0D8DE] bg-white p-5 text-center">
            <p className="text-sm text-[#807986]">
              Your orders could not be loaded. Please sign in again if your Fiza session expired.
            </p>
            <button
              type="button"
              onClick={() => void refresh()}
              className="mt-3 rounded-xl border border-[#E4D4E3] px-4 py-2 text-sm font-bold text-[#5F3055]"
            >
              Retry loading orders
            </button>
          </div>
        ) : data.orders.length === 0 ? (
          <div className="mx-auto mt-16 max-w-sm text-center">
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-[#ECEBFF] text-[#5B5FEC]">
              <FaBox size={24} />
            </div>
            <div className="text-lg font-extrabold text-[#25223A]">
              {SERVER_FILTERS && (search || filterBusiness || filterStatus !== 'all')
                ? 'No matching orders'
                : 'No orders yet'}
            </div>
            <div className="mt-2 text-sm leading-6 text-[#817C8D]">
              Your eligible Darzee orders from different businesses will appear here after your
              verified identity matches that business&apos;s customer record.
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-2xl space-y-3 lg:max-w-none">
            {visibleOrders.length === 0 && (
              <div className="rounded-2xl border border-[#ECE9F8] bg-white p-6 text-center text-sm text-[#807986]">
                No orders match your filters. Try another business or status.
              </div>
            )}
            {visibleOrders.map((order) => {
              const date = formatDate(order.order_date || order.created_at);
              const pending = Number(order.pending_amount || 0);
              const fulfillment = fulfillmentFromOrder(order);
              const status = fulfillment.label;
              const orderNumber = order.boutique_order_id || order.order_id;
              const progress = fulfillmentProgress(fulfillment);

              return (
                <button
                  type="button"
                  key={order.order_id}
                  onClick={() => void openOrder(order)}
                  aria-label={`View order ${orderNumber} from ${businessLabel(order)}`}
                  className={`w-full cursor-pointer rounded-3xl border bg-white p-4 text-left shadow-[0_8px_28px_rgba(42,34,55,0.05)] focus:outline-none focus:ring-2 focus:ring-[#5F3055] ${
                    focusOrderId === String(order.order_id)
                      ? 'border-[#5F3055] ring-2 ring-[#B78BAB]'
                      : 'border-[#E8E4EC]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl border border-[#E9E3F0] bg-[#F2EEFA] font-extrabold text-[#5F3055]">
                        {businessPictures[order.business?.username || ''] ||
                        order.business?.logo_url ? (
                          <img
                            src={
                              businessPictures[order.business?.username || ''] ||
                              order.business?.logo_url ||
                              ''
                            }
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span aria-hidden="true">
                            {businessLabel(order).trim().charAt(0).toUpperCase() || <FaStore />}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[15px] font-extrabold text-[#25223A]">
                          {businessLabel(order)}
                        </div>
                        <div className="mt-1 text-xs font-semibold text-[#928D9B]">
                          Order #{orderNumber}
                          {date ? ` · ${date}` : ''}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#F0EEFF] px-3 py-1.5 text-[11px] font-extrabold text-[#5B5FEC]">
                      {status}
                    </span>
                  </div>
                  {progress && (
                    <p className="mt-2 text-[11px] font-semibold text-[#84718A]">{progress}</p>
                  )}
                  {(Number(fulfillment.deliveredItems || 0) > 0 ||
                    fulfillment.key === 'DELIVERED') && (
                    <p className="mt-2 rounded-xl bg-[#FBF5FC] px-3 py-2 text-xs font-semibold text-[#633659]">
                      <span aria-hidden="true">✦ </span>
                      Qualifying photo/video item reviews can earn up to 10 Fiza AI Tokens per item.
                    </p>
                  )}

                  <div className="mt-4 flex items-end justify-between gap-3 border-t border-[#F0EDF2] pt-3">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#A19AA5]">
                        Total
                      </div>
                      <div className="mt-1 text-lg font-extrabold text-[#18111C]">
                        {formatMoney(order.total_amount, order.currency)}
                      </div>
                    </div>
                    <div className="text-right">
                      {pending > 0.009 ? (
                        <>
                          <div className="text-[11px] font-semibold text-[#9A4353]">
                            Balance due
                          </div>
                          <div className="mt-1 text-sm font-extrabold text-[#9A4353]">
                            {formatMoney(pending, order.currency)}
                          </div>
                        </>
                      ) : (
                        <div className="text-sm font-extrabold text-[#3F7A5E]">Paid</div>
                      )}
                    </div>
                  </div>

                  {(orderSourceLabel(order) || orderFulfilmentLabel(order)) && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#928D9B]">
                      {orderSourceLabel(order) && (
                        <span className="rounded-full border border-[#E7DEF0] bg-[#FAF6FF] px-2 py-1 text-[#5F3055]">
                          {orderSourceLabel(order)}
                        </span>
                      )}
                      {orderFulfilmentLabel(order) && <span>{orderFulfilmentLabel(order)}</span>}
                    </div>
                  )}
                  <div className="mt-3 border-t border-[#F0EDF2] pt-3 text-right text-xs font-extrabold text-[#5F3055]">
                    View order details →
                  </div>
                </button>
              );
            })}

            {data.has_more && (
              <button
                type="button"
                onClick={() => void loadMore()}
                disabled={loadingMore}
                className="w-full rounded-2xl border border-[#DDD8E7] bg-white py-3 text-sm font-extrabold text-[#5F5B6F] disabled:opacity-50"
              >
                {loadingMore ? 'Loading…' : 'Load more orders'}
              </button>
            )}
          </div>
        )}
      </div>

      {reviewTarget && selectedOrder?.business?.username && (
        <FizaOrderReviewSheet
          username={selectedOrder.business.username}
          orderId={selectedOrder.order_id}
          itemId={reviewTarget.itemId}
          label={reviewTarget.label}
          onClose={() => setReviewTarget(null)}
        />
      )}

      {!selectedOrder && (
        <aside
          aria-label="Select an order"
          className="absolute bottom-0 right-0 top-[73px] hidden w-[58%] flex-col items-center justify-center border-l border-[#ECE9F8] bg-[#FBFAFC] p-8 text-center lg:flex"
        >
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-[#F2ECF5] text-[#5F3055]">
            <FaBox size={26} />
          </div>
          <h3 className="text-lg font-extrabold text-[#302338]">Your orders, all in one place</h3>
          <p className="mt-2 max-w-sm text-sm leading-6 text-[#817789]">
            Select an order to see its pieces, measurements, options, payments and transaction
            history.
          </p>
        </aside>
      )}
      {selectedOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Customer order details"
          className="fixed inset-0 z-[170] flex flex-col bg-[#F8F9FB] lg:absolute lg:bottom-0 lg:right-0 lg:top-[73px] lg:left-auto lg:w-[58%] lg:border-l lg:border-[#ECE9F8] lg:bg-[#FBFAFC]"
        >
          <header className="flex items-center gap-3 border-b border-[#ECE9F8] bg-white px-4 py-4">
            <button
              type="button"
              onClick={() => {
                detailRequestSeq.current += 1;
                setSelectedOrder(null);
                setSelectedDetail(null);
              }}
              aria-label="Back to all orders"
              className="grid h-10 w-10 place-items-center rounded-xl border border-[#ECE9F8]"
            >
              <FaArrowLeft size={18} />
            </button>
            <div className="min-w-0 flex-1">
              <div className="truncate text-base font-extrabold text-[#241F2A]">
                {businessLabel(selectedOrder)}
              </div>
              <div className="text-xs text-[#8B7F8E]">
                Order #{selectedOrder.boutique_order_id || selectedOrder.order_id}
                {orderSourceLabel(selectedOrder) && (
                  <span className="ml-2 font-semibold text-[#5F3055]">
                    · {orderSourceLabel(selectedOrder)}
                  </span>
                )}
              </div>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto px-4 py-5">
            <div className="mx-auto max-w-lg space-y-4 lg:max-w-3xl">
              <div className="rounded-2xl border border-[#ECE9F8] bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-bold text-[#241F2A]">
                    {selectedDetail
                      ? fulfillmentFromDetail(selectedDetail, selectedOrder).label
                      : fulfillmentFromOrder(selectedOrder).label}
                  </span>
                  <span className="text-sm font-extrabold text-[#5F3055]">
                    {formatMoney(selectedOrder.total_amount, selectedOrder.currency)}
                  </span>
                </div>
                <div className="mt-2 text-xs text-[#8B7F8E]">
                  {formatDate(selectedOrder.order_date || selectedOrder.created_at)}
                </div>
                {(() => {
                  const progress = fulfillmentProgress(
                    selectedDetail
                      ? fulfillmentFromDetail(selectedDetail, selectedOrder)
                      : fulfillmentFromOrder(selectedOrder)
                  );

                  return progress ? (
                    <p className="mt-2 text-xs font-semibold text-[#776B7A]">{progress}</p>
                  ) : null;
                })()}
                <div className="mt-3 border-t border-[#F0EDF2] pt-3 text-xs text-[#776B7A]">
                  Paid {formatMoney(selectedOrder.paid_amount, selectedOrder.currency)}
                  {' · '}
                  Balance {formatMoney(selectedOrder.pending_amount, selectedOrder.currency)}
                </div>
              </div>

              {detailLoading && (
                <p className="rounded-2xl bg-white p-5 text-sm text-[#7C7382]">
                  Loading secure Darzee order details…
                </p>
              )}

              {detailError && (
                <div className="rounded-2xl border border-[#F2DDE2] bg-white p-4">
                  <p role="alert" className="text-sm font-semibold text-[#A34456]">
                    {detailError}
                  </p>
                  <p className="mt-2 text-xs text-[#807986]">
                    This order is still listed in your account. Please retry its details in a
                    moment. Fiza only opens orders verified for your customer account.
                  </p>
                  <button
                    type="button"
                    onClick={() => void openOrder(selectedOrder)}
                    className="mt-3 rounded-xl border px-4 py-2 text-sm font-bold text-[#5F3055]"
                  >
                    Retry
                  </button>
                </div>
              )}

              {selectedDetail &&
                !detailLoading &&
                selectedOrder.business?.username &&
                !/draft/i.test(
                  String(selectedOrder.order_status || selectedOrder.status_label || '')
                ) && (
                  <button
                    type="button"
                    onClick={() =>
                      setReviewTarget({
                        itemId: null,
                        label: `Review order #${
                          selectedOrder.boutique_order_id || selectedOrder.order_id
                        }`,
                      })
                    }
                    className="w-full rounded-xl border border-[#D9C5DA] bg-white p-3 text-sm font-bold text-[#5F3055]"
                  >
                    {savedReviews.order?.status === 'loading'
                      ? 'Checking saved order review…'
                      : savedReviews.order?.status === 'ready' && savedReviews.order.review
                        ? `${reviewStars(savedReviews.order.review)} · Edit order review`
                        : savedReviews.order?.status === 'error'
                          ? 'View or edit your order review'
                          : 'Rate and review this order'}
                  </button>
                )}

              {selectedDetail &&
                !detailLoading &&
                (selectedDetail.items || []).some(
                  (item) =>
                    String(item.status || '')
                      .trim()
                      .toUpperCase() === 'DELIVERED'
                ) && (
                  <p className="rounded-xl border border-[#E6D6E7] bg-[#FBF6FC] px-4 py-3 text-xs leading-5 text-[#593052]">
                    <strong>Review your delivered items.</strong> Qualifying photos or videos may
                    earn Fiza AI Coins. Check the Earn Coins tab for your verified remaining
                    rewards.
                  </p>
                )}
              {selectedDetail && !detailLoading && (
                <FizaOrderDetailsContent
                  key={selectedOrder.order_id}
                  order={selectedOrder}
                  detail={selectedDetail}
                  formatMoney={formatMoney}
                  onReviewItem={(itemId, label) => setReviewTarget({ itemId, label })}
                  savedReviews={savedReviews}
                  onImageRefresh={() => void refreshOrderImages()}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FizaOrdersPanel;
