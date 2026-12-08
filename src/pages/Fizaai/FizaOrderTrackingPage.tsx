import React, { useEffect, useMemo, useState } from 'react';
import {
  FaChevronRight,
  FaDownload,
  FaExternalLinkAlt,
  FaEye,
  FaShareAlt,
  FaTimes,
} from 'react-icons/fa';
import QRCode from 'react-qr-code';
import FizaTrackingReviewDemo from './FizaTrackingReviewDemo';
import { isReviewItemDelivered } from './trackingReviewRules';
import { useParams, useSearchParams } from 'react-router-dom';

type AnyRecord = Record<string, any>;

const publicTrackingRequest = async (
  path: string,
  init: RequestInit = {}
): Promise<{ status: boolean; data: any; message: string }> => {
  // docs/fiza-tracking-api-url-20261208.md: join with exactly one slash.
  const baseUrl = (process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');
  const url = /^https?:\/\//i.test(path)
    ? path
    : `${baseUrl}/${path.replace(/^\/+/, '')}`;
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers || {}),
    },
  });

  let data: any = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  return {
    status: response.ok,
    data,
    message: data?.message || response.statusText || '',
  };
};

const firstNumber = (...values: any[]) => {
  for (const value of values) {
    if (value === null || value === undefined || value === '') {
      continue;
    }
    const parsed = Number(value);

    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return 0;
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

const formatMoney = (amount: any, currency: any) => {
  const value = firstNumber(amount);
  const raw = String(currency || '').trim();

  if (/^[A-Z]{3}$/.test(raw.toUpperCase())) {
    try {
      return new Intl.NumberFormat(undefined, {
        style: 'currency',
        currency: raw.toUpperCase(),
        maximumFractionDigits: 2,
      }).format(value);
    } catch {
      // fall through
    }
  }

  const formatted = value.toLocaleString(undefined, {
    maximumFractionDigits: 2,
  });

  if (raw) {
    return /^[^A-Za-z0-9]+$/.test(raw) ? `${raw}${formatted}` : `${raw} ${formatted}`;
  }

  return formatted;
};

const getItemName = (item: AnyRecord, index = 0) =>
  item?.outfit_alias || item?.outfit_type_name || item?.outfit_type || `Item ${index + 1}`;

const getMeasurementGroups = (item: AnyRecord) =>
  item?.measurement_details?.inner_measurement_details || [];

const getOptionGroups = (item: AnyRecord): Array<[string, AnyRecord[]]> => {
  const newState = Array.isArray(item?.new_stitch_options_state)
    ? item.new_stitch_options_state
    : [];

  const newGroups = newState
    .map((piece: AnyRecord, pieceIndex: number) => {
      const groups = [
        ...(Array.isArray(piece?.single_select) ? piece.single_select : []),
        ...(Array.isArray(piece?.multi_select) ? piece.multi_select : []),
        ...(Array.isArray(piece?.input_number) ? piece.input_number : []),
        ...(Array.isArray(piece?.multi_line_text) ? piece.multi_line_text : []),
      ];

      const rows = groups
        .map((option: AnyRecord) => {
          const values = Array.isArray(option?.values) ? option.values.filter(Boolean) : [];
          const imageMap =
            option?.image_urls && typeof option.image_urls === 'object' ? option.image_urls : {};
          const imageEntries = values
            .map((value: string) => ({
              label: value,
              url: imageMap?.[value]?.image_url || imageMap?.[value]?.url || '',
            }))
            .filter((entry: AnyRecord) => entry.url);

          return {
            id: option?.origin_id,
            label: option?.label,
            value: values.join(', '),
            values,
            imageEntries,
          };
        })
        .filter((option: AnyRecord) => option.value);

      const label =
        piece?.atomic_outfit?.name ||
        piece?.atomic_outfit?.outfit_side ||
        `Piece ${pieceIndex + 1}`;

      return [label, rows] as [string, AnyRecord[]];
    })
    .filter(([, rows]) => rows.length > 0);

  if (newGroups.length > 0) {
    return newGroups;
  }

  if (item?.order_item_stitch_options && typeof item.order_item_stitch_options === 'object') {
    return Object.entries(item.order_item_stitch_options).map(([side, rows]) => [
      side,
      (Array.isArray(rows) ? rows : []).map((option: AnyRecord) => ({
        ...option,
        id: option?.order_stitch_option_id,
        imageEntries: [],
      })),
    ]);
  }

  return [];
};

const normalizePieceKey = (value: any) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const getPieceSections = (item: AnyRecord) => {
  const measurements = Array.isArray(getMeasurementGroups(item)) ? getMeasurementGroups(item) : [];
  const options = getOptionGroups(item);
  const newState = Array.isArray(item?.new_stitch_options_state)
    ? item.new_stitch_options_state
    : [];

  const sections: AnyRecord[] = measurements.map((group: AnyRecord, index: number) => {
    const label =
      group?.atomic_outfit_display_name ||
      group?.atomic_outfit_name ||
      group?.outfit_type_heading ||
      `Piece ${index + 1}`;

    return {
      key: group?.atomic_outfit_id
        ? `id:${group.atomic_outfit_id}`
        : `label:${normalizePieceKey(label)}`,
      label,
      measurementGroup: group,
      options: [],
    };
  });

  options.forEach(([label, rows], index) => {
    const state = newState[index];
    const id = state?.atomic_outfit_id;
    const normalizedLabel = normalizePieceKey(label);

    let section = sections.find((candidate: AnyRecord) =>
      id ? candidate.key === `id:${id}` : normalizePieceKey(candidate.label) === normalizedLabel
    );

    if (!section && sections[index] && sections[index].options.length === 0) {
      section = sections[index];
    }

    if (!section) {
      section = {
        key: id ? `id:${id}` : `label:${normalizedLabel || index}`,
        label: label || `Piece ${index + 1}`,
        measurementGroup: null,
        options: [],
      };
      sections.push(section);
    }

    section.options = rows;
  });

  return sections;
};

const getPriceRows = (item: AnyRecord) => {
  if (Array.isArray(item?.price_breakup_summary_list)) {
    return item.price_breakup_summary_list;
  }

  if (Array.isArray(item?.price_breakup)) {
    return item.price_breakup;
  }

  return [];
};

const priceRowAmount = (row: AnyRecord) => {
  const quantity = Number(row?.component_quantity);
  const safeQuantity = Number.isFinite(quantity) && quantity > 0 ? quantity : 1;

  return firstNumber(row?.value) * safeQuantity;
};

const getPriceBuckets = (item: AnyRecord) => {
  const rows = getPriceRows(item);
  const buckets = {
    base: 0,
    options: 0,
    extra: 0,
    discount: 0,
    tax: 0,
  };

  rows.forEach((row: AnyRecord) => {
    const type = String(row?.breakup_type || '').toUpperCase();
    const amount = priceRowAmount(row);

    if (type === 'BASE_PRICE') {
      buckets.base += amount;
    } else if (type === 'OPTIONS') {
      buckets.options += amount;
    } else if (type === 'EXTRA_PRICE') {
      buckets.extra += amount;
    } else if (type === 'DISCOUNT') {
      buckets.discount += Math.abs(amount);
    } else if (type === 'TAX') {
      buckets.tax += amount;
    }
  });

  return {
    ...buckets,
    estimatedTotal: buckets.base + buckets.options + buckets.extra + buckets.tax - buckets.discount,
  };
};

const getItemTotal = (item: AnyRecord) => {
  const explicit = [item?.item_price_including_taxes, item?.item_total, item?.total_amount];

  for (const value of explicit) {
    if (value !== null && value !== undefined && value !== '') {
      const parsed = Number(value);

      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  const buckets = getPriceBuckets(item);

  return getPriceRows(item).length > 0 ? buckets.estimatedTotal : null;
};

const isDelivered = isReviewItemDelivered;

const statusClasses = (status: any) => {
  const normalized = String(status || '').toLowerCase();

  if (normalized === 'delivered') {
    return 'bg-[#EAF8F0] text-[#2E7656]';
  }

  if (normalized === 'completed') {
    return 'bg-[#EAF0FF] text-[#4260B4]';
  }

  if (
    normalized.includes('cutting') ||
    normalized.includes('stitching') ||
    normalized.includes('finishing')
  ) {
    return 'bg-[#F1EEFF] text-[#5B5FEC]';
  }

  return 'bg-[#F3F1F5] text-[#706875]';
};

const getUpiId = (link: any) => {
  const raw = String(link || '');
  const match = raw.match(/[?&]pa=([^&]+)/i);

  if (!match?.[1]) {
    return '';
  }
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
};

const FizaOrderTrackingPage: React.FC = () => {
  const { trackingId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const invoiceOnly = searchParams.get('is_invoice') === 'true';
  const selectedItemParam = searchParams.get('item') || '';
  // QA-only: allow reviewing real tracking-page layouts before an item is delivered.
  // Deliberately unavailable in production builds. Never affects review writes.
  const reviewDemoMode =
    process.env.NODE_ENV === 'development' && searchParams.get('review_demo') === '1';

  const [data, setData] = useState<AnyRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [invoiceLink, setInvoiceLink] = useState('');
  const [loadingInvoice, setLoadingInvoice] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [invoiceDetailItems, setInvoiceDetailItems] = useState<AnyRecord[]>([]);
  const [loadingInvoiceItem, setLoadingInvoiceItem] = useState(false);
  const [zoomImage, setZoomImage] = useState('');
  const [zoomLabel, setZoomLabel] = useState('');
  const [zoomed, setZoomed] = useState(false);
  const [reviewTarget, setReviewTarget] = useState<{ id?: string | number; name: string } | null>(
    null
  );
  const [itemReviewEligibility, setItemReviewEligibility] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    setItemReviewEligibility({});

    if (!trackingId) {
      return;
    }
    void publicTrackingRequest(
      `tracking/track/${encodeURIComponent(trackingId)}/review-eligibility`
    )
      .then((response) => {
        if (cancelled || !response?.status) {
          return;
        }
        const items = response.data?.items;

        if (!Array.isArray(items)) {
          return;
        }
        const mapping: Record<string, boolean> = {};
        items.forEach((item: AnyRecord) => {
          if (item?.item_id != null) {
            mapping[String(item.item_id)] = item.can_review === true;
          }
        });
        setItemReviewEligibility(mapping);
      })
      .catch(() => {
        // Older staging servers lack this endpoint. The order rating stays visible,
        // and invoice-only item review remains disabled until eligibility is known.
      });

    return () => {
      cancelled = true;
    };
  }, [trackingId]);

  useEffect(() => {
    if (!invoiceOnly) {
      setInvoiceDetailItems([]);
      setLoadingInvoiceItem(false);

      return;
    }

    const invoiceSummaryItems = data?.invoice?.order_summary?.order_item_summary_list;

    if (!Array.isArray(invoiceSummaryItems) || invoiceSummaryItems.length === 0) {
      return;
    }

    const needsImageFallback = invoiceSummaryItems.some(
      (item: AnyRecord) => !item?.outfit_type_image_link
    );

    if (!needsImageFallback) {
      setInvoiceDetailItems([]);
      setLoadingInvoiceItem(false);

      return;
    }

    let cancelled = false;

    const loadInvoiceItemImagesFallback = async () => {
      setLoadingInvoiceItem(true);
      try {
        const response = await publicTrackingRequest(
          `tracking/track/${encodeURIComponent(trackingId)}?is_invoice=false`
        );
        const raw = response?.data?.order_item_details_list;

        if (!cancelled) {
          setInvoiceDetailItems(Array.isArray(raw) ? raw : []);
        }
      } finally {
        if (!cancelled) {
          setLoadingInvoiceItem(false);
        }
      }
    };

    void loadInvoiceItemImagesFallback();

    return () => {
      cancelled = true;
    };
  }, [data, invoiceOnly, trackingId]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (!trackingId) {
        setError('Tracking link is incomplete.');
        setLoading(false);

        return;
      }

      setLoading(true);
      setError('');

      try {
        const response = await publicTrackingRequest(
          `tracking/track/${encodeURIComponent(trackingId)}?is_invoice=${invoiceOnly}`
        );

        if (!response?.status || !response?.data?.invoice) {
          throw new Error(response?.message || 'We could not find this order.');
        }

        if (!cancelled) {
          setData(response.data);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err?.message || 'We could not load this order.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, [invoiceOnly, trackingId]);

  const invoice = data?.invoice || {};
  const summary = invoice?.order_summary || {};
  const rawItems = data?.order_item_details_list;
  const items = Array.isArray(rawItems) ? rawItems : [];
  const rawSummaryItems = summary?.order_item_summary_list;
  const summaryItems = Array.isArray(rawSummaryItems) ? rawSummaryItems : [];

  // Invoice-only review preview uses the invoice-safe item list. A future
  // authenticated eligibility endpoint will provide authoritative statuses.
  // Do not request the full tracking/job-sheet payload for review eligibility.
  const reviewableItems = invoiceOnly ? summaryItems : items;

  const total = firstNumber(summary?.total_amount_after_taxes, summary?.total_order_amount);
  const paid = firstNumber(summary?.order_advance_recieved);
  const balance = Math.max(0, firstNumber(summary?.balance_due, total - paid));
  const currency =
    summary?.currency ||
    items?.[0]?.currency ||
    summaryItems?.[0]?.price_breakup?.[0]?.currency ||
    '';

  const allItemsDelivered =
    !invoiceOnly && items.length > 0 && items.every((item: AnyRecord) => isDelivered(item));
  const deliveredCount = !invoiceOnly
    ? items.filter((item: AnyRecord) => isDelivered(item)).length
    : 0;

  const selectedItemSource = invoiceOnly ? summaryItems : items;
  const selectedItem = selectedItemSource.find(
    (item: AnyRecord) => String(item?.id) === selectedItemParam
  );
  const selectedInvoiceSummary = summaryItems.find(
    (item: AnyRecord) => String(item?.id) === selectedItemParam
  );
  const pricingItem = invoiceOnly ? selectedInvoiceSummary || selectedItem : selectedItem;

  const paymentLink =
    balance > 0 ? invoice?.payment_link || invoice?.redirect_payment_link || '' : '';
  const upiId = getUpiId(paymentLink || invoice?.redirect_payment_link);

  const address = useMemo(() => {
    const raw = invoice?.boutique_address;

    if (!raw) {
      return '';
    }

    return [
      raw.addressLine1 || raw.address_line1,
      raw.addressLine2 || raw.address_line2,
      raw.city,
      raw.state,
      raw.postalCode || raw.postal_code,
    ]
      .filter(Boolean)
      .join(', ');
  }, [invoice?.boutique_address]);

  const loadInvoiceLink = async () => {
    if (invoiceLink) {
      return invoiceLink;
    }
    const orderId = summary?.order_id;

    if (!orderId) {
      return '';
    }

    setLoadingInvoice(true);
    try {
      const response = await publicTrackingRequest(
        `tracking/track/${encodeURIComponent(trackingId)}/file/link`,
        {
          method: 'POST',
          body: JSON.stringify({
            entity_type: 'invoice',
            entity_id: orderId,
            copy_type_ordinal: 2,
          }),
        }
      );

      const link = response?.status ? response?.data?.link || '' : '';
      setInvoiceLink(link);

      return link;
    } finally {
      setLoadingInvoice(false);
    }
  };

  const handleDownload = async () => {
    const link = await loadInvoiceLink();

    if (link) {
      window.open(link, '_blank', 'noopener,noreferrer');
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: `Order #${summary?.boutique_order_id || summary?.order_id || ''}`,
      text: invoice?.boutique_name
        ? `Order details from ${invoice.boutique_name}`
        : 'Order details',
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);

        return;
      } catch {
        // user cancelled or native share unavailable; fall through
      }
    }

    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // Clipboard access can be unavailable in some browsers.
    }
  };

  const openItem = (item: AnyRecord) => {
    const id = item?.id;

    if (!id) {
      return;
    }

    const next = new URLSearchParams(searchParams);
    next.set('item', String(id));
    setSearchParams(next);
  };

  const closeItem = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('item');
    setSearchParams(next, { replace: true });
  };

  const openZoom = (src: string, label: string) => {
    if (!src) {
      return;
    }
    setZoomImage(src);
    setZoomLabel(label);
    setZoomed(false);
  };

  const closeZoom = () => {
    setZoomImage('');
    setZoomLabel('');
    setZoomed(false);
  };

  const copyUpiId = async () => {
    if (!upiId) {
      return;
    }
    try {
      await navigator.clipboard.writeText(upiId);
      setCopiedUpi(true);
      window.setTimeout(() => setCopiedUpi(false), 1600);
    } catch {
      // Clipboard access can be unavailable in some browsers.
    }
  };

  if (loading) {
    return (
      <div className="min-h-[100dvh] bg-[#F8F9FB] px-4 py-10">
        <div className="mx-auto max-w-3xl space-y-4">
          <div className="h-14 animate-pulse rounded-2xl bg-white" />
          <div className="h-64 animate-pulse rounded-3xl bg-white" />
          <div className="h-56 animate-pulse rounded-3xl bg-white" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="grid min-h-[100dvh] place-items-center bg-[#F8F9FB] px-6">
        <div className="w-full max-w-sm rounded-3xl border border-[#E9E5EE] bg-white p-7 text-center shadow-sm">
          <img src="/fiza_192.png" alt="Fiza" className="mx-auto h-12 w-12 rounded-2xl" />
          <h1 className="mt-4 text-xl font-extrabold text-[#241F2A]">Order not available</h1>
          <p className="mt-2 text-sm leading-6 text-[#7B7482]">
            {error || 'This tracking link could not be opened.'}
          </p>
          <a
            href="/"
            className="mt-5 inline-flex rounded-2xl bg-[#5F3055] px-5 py-3 text-sm font-extrabold text-white"
          >
            Open Fiza
          </a>
        </div>
      </div>
    );
  }

  const renderPriceChips = (item: AnyRecord) => {
    const buckets = getPriceBuckets(item);
    const chips = [
      ['Base', buckets.base],
      ['Options', buckets.options],
      ['Extra', buckets.extra],
      ['Tax', buckets.tax],
      ['Discount', buckets.discount],
    ].filter(([, value]) => firstNumber(value) > 0);

    if (chips.length === 0) {
      return null;
    }

    return (
      <div className="mt-3 flex flex-wrap gap-1.5">
        {chips.map(([label, value]) => (
          <span
            key={String(label)}
            className="rounded-full bg-[#F7F5F8] px-2.5 py-1 text-[10px] font-bold text-[#746C78]"
          >
            {label}
            {label === 'Discount' ? ' -' : ' '}
            {formatMoney(value, currency)}
          </span>
        ))}
      </div>
    );
  };

  return (
    <main
      className={`h-[100dvh] overflow-x-hidden bg-[#F8F9FB] pb-10 ${
        selectedItem || zoomImage ? 'overflow-y-hidden' : 'overflow-y-auto'
      }`}
      style={{
        touchAction: selectedItem || zoomImage ? 'none' : 'pan-y',
        WebkitOverflowScrolling: 'touch',
      }}
    >
      <header className="sticky top-0 z-20 border-b border-[#EBE7EF] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <img src="/fiza_192.png" alt="Fiza" className="h-10 w-10 rounded-xl" />
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold text-[#241F2A]">
                {invoice?.boutique_name || 'Your order'}
              </div>
              <div className="text-[11px] font-semibold text-[#918A96]">
                {invoiceOnly ? 'Invoice' : 'Order details'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleShare()}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#E6E1EA] bg-white text-[#5F3055]"
            aria-label="Share tracking link"
          >
            <FaShareAlt size={15} />
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-4 px-4 py-5">
        <section className="overflow-hidden rounded-3xl border border-[#E7E1EB] bg-white shadow-[0_10px_30px_rgba(47,36,53,0.05)]">
          <div className="bg-gradient-to-r from-[#5B5FEC] to-[#8C5BEE] px-5 py-5 text-white">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-[0.12em] text-white/75">
                  {invoiceOnly ? 'Invoice' : 'Order'}
                </div>
                <div className="mt-1 text-2xl font-extrabold">
                  #{summary?.boutique_order_id || summary?.order_id || '-'}
                </div>
                {invoice?.customer_name && (
                  <div className="mt-2 text-sm font-semibold text-white/85">
                    {invoice.customer_name}
                  </div>
                )}
              </div>

              {!invoiceOnly && allItemsDelivered && (
                <span className="rounded-full bg-white/20 px-3 py-1.5 text-xs font-extrabold text-white">
                  Completed
                </span>
              )}
            </div>

            {!invoiceOnly && items.length > 0 && (
              <div className="mt-4 rounded-2xl bg-white/12 px-3 py-2 text-xs font-semibold text-white/90">
                {allItemsDelivered
                  ? 'All items have been delivered.'
                  : deliveredCount > 0
                    ? `${deliveredCount} of ${items.length} items delivered · Track each item below`
                    : `${items.length} ${
                        items.length === 1 ? 'item' : 'items'
                      } · Track each item below`}
              </div>
            )}
          </div>

          <div className="space-y-5 p-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#F8F7FB] p-3">
                <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9A929E]">
                  Total
                </div>
                <div className="mt-1 text-lg font-extrabold text-[#241F2A]">
                  {formatMoney(total, currency)}
                </div>
              </div>
              <div className="rounded-2xl bg-[#F8F7FB] p-3">
                <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9A929E]">
                  Balance
                </div>
                <div
                  className={`mt-1 text-lg font-extrabold ${
                    balance > 0 ? 'text-[#A34456]' : 'text-[#38745B]'
                  }`}
                >
                  {balance > 0 ? formatMoney(balance, currency) : 'Paid'}
                </div>
              </div>
            </div>

            <div className="grid gap-3 text-sm sm:grid-cols-2">
              {summary?.invoice_no && (
                <div>
                  <div className="text-xs font-bold text-[#99919E]">Invoice number</div>
                  <div className="mt-1 font-semibold text-[#322B36]">{summary.invoice_no}</div>
                </div>
              )}
              {(invoice?.invoice_date_time || summary?.order_date) && (
                <div>
                  <div className="text-xs font-bold text-[#99919E]">
                    {invoiceOnly ? 'Invoice date' : 'Order date'}
                  </div>
                  <div className="mt-1 font-semibold text-[#322B36]">
                    {formatDate(
                      invoiceOnly
                        ? invoice?.invoice_date_time || summary?.order_date
                        : summary?.order_date || invoice?.recieve_date_time
                    )}
                  </div>
                </div>
              )}
              {invoice?.boutique_contact && (
                <div>
                  <div className="text-xs font-bold text-[#99919E]">Business contact</div>
                  <div className="mt-1 font-semibold text-[#322B36]">
                    {invoice.boutique_contact}
                  </div>
                </div>
              )}
              {address && (
                <div>
                  <div className="text-xs font-bold text-[#99919E]">Business address</div>
                  <div className="mt-1 font-semibold leading-5 text-[#322B36]">{address}</div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void handleDownload()}
                disabled={loadingInvoice}
                className="flex items-center justify-center gap-2 rounded-2xl border border-[#DED8E3] bg-white py-3 text-sm font-extrabold text-[#5F3055] disabled:opacity-60"
              >
                <FaDownload size={13} />
                {loadingInvoice ? 'Preparing…' : 'Invoice PDF'}
              </button>
              <button
                type="button"
                onClick={() => void handleShare()}
                className="flex items-center justify-center gap-2 rounded-2xl border border-[#DED8E3] bg-white py-3 text-sm font-extrabold text-[#5F3055]"
              >
                <FaShareAlt size={13} />
                Share
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-[#E7E1EB] bg-white p-4 shadow-[0_8px_24px_rgba(47,36,53,0.04)]">
          <h2 className="text-lg font-extrabold text-[#241F2A]">Share your experience</h2>
          <p className="mt-1 text-xs text-[#827A89]">
            Review your experience with {invoiceOnly ? 'this business' : 'this order'} on Fiza AI ·
            Preview
          </p>
          {reviewDemoMode && (
            <div
              className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900"
              role="status"
            >
              Local design preview only. Actual delivery statuses are unchanged and no reviews or
              rewards are saved.
            </div>
          )}
          <button
            type="button"
            onClick={() => setReviewTarget({ name: 'Overall order experience' })}
            className="mt-3 w-full rounded-xl bg-[#5F3055] px-3 py-3 text-sm font-extrabold text-white"
          >
            ★ Rate this order
          </button>
          <p className="mt-2 text-xs text-[#827A89]">
            Item reviews appear beside individual items once they are Delivered.
          </p>
        </section>

        {balance > 0 ? (
          <section className="rounded-3xl border border-[#E7E1EB] bg-white p-5 shadow-[0_8px_24px_rgba(47,36,53,0.04)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-extrabold text-[#241F2A]">Payment due</div>
                <div className="mt-1 text-2xl font-extrabold text-[#A34456]">
                  {formatMoney(balance, currency)}
                </div>
              </div>
              <span className="rounded-full bg-[#FFF0F2] px-3 py-1.5 text-[11px] font-extrabold text-[#A34456]">
                Balance due
              </span>
            </div>

            {paymentLink ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-[150px_1fr] sm:items-center">
                <div className="mx-auto rounded-2xl border border-[#EEEAF1] bg-white p-3">
                  <QRCode value={String(paymentLink)} size={124} />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-[#322B36]">Pay via UPI</div>
                  <p className="mt-1 text-xs leading-5 text-[#817A86]">
                    Scan the QR code or open your UPI app on this phone.
                  </p>
                  {upiId && (
                    <button
                      type="button"
                      onClick={() => void copyUpiId()}
                      className="mt-3 rounded-xl bg-[#F7F5F8] px-3 py-2 text-left text-xs font-bold text-[#625A67]"
                    >
                      {copiedUpi ? 'UPI ID copied' : `UPI ID · ${upiId}`}
                    </button>
                  )}
                  <a
                    href={String(paymentLink)}
                    className="mt-3 flex w-full items-center justify-center rounded-2xl bg-[#5F3055] px-4 py-3 text-sm font-extrabold text-white"
                  >
                    Pay {formatMoney(balance, currency)} via UPI
                  </a>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm leading-6 text-[#817A86]">
                A payment link is not available for this invoice. Please contact the business for
                payment.
              </p>
            )}
          </section>
        ) : (
          <section className="rounded-3xl border border-[#DDEFE5] bg-[#F4FBF7] p-5">
            <div className="text-sm font-extrabold text-[#2E7656]">✓ Paid in full</div>
            <p className="mt-1 text-xs font-semibold text-[#5D7F6D]">
              No payment is currently due on this order.
            </p>
          </section>
        )}

        {invoiceOnly ? (
          <section className="space-y-3">
            <div className="px-1">
              <h2 className="text-lg font-extrabold text-[#241F2A]">Items</h2>
              <p className="mt-1 text-xs font-semibold text-[#8E8793]">
                Invoice-level totals are shown here. Open an item for measurements, options and
                other order details.
              </p>
            </div>

            {summaryItems.length === 0 ? (
              <div className="rounded-3xl border border-[#E7E1EB] bg-white p-5 text-sm font-semibold text-[#817A86]">
                No invoice item summary is available for this order.
              </div>
            ) : (
              summaryItems.map((item: AnyRecord, index: number) => {
                const itemTotal = getItemTotal(item);
                const detailedItem = invoiceDetailItems.find(
                  (detail: AnyRecord) => String(detail?.id) === String(item?.id)
                );
                const image = item?.outfit_type_image_link || detailedItem?.outfit_type_image_link;
                const reviewStatusItem = reviewableItems.find(
                  (candidate: AnyRecord) => String(candidate?.id) === String(item?.id)
                );
                const allowItemReview =
                  reviewDemoMode || itemReviewEligibility[String(item?.id)] === true;

                return (
                  <div key={item?.id || index} className="space-y-2">
                    <button
                      type="button"
                      onClick={() => openItem(item)}
                      className="w-full rounded-3xl border border-[#E7E1EB] bg-white p-4 text-left shadow-[0_8px_24px_rgba(47,36,53,0.04)]"
                    >
                      <div className="flex items-center gap-3">
                        {image ? (
                          <img
                            src={image}
                            alt=""
                            className="h-14 w-14 shrink-0 rounded-2xl border border-[#EEEAF1] bg-[#F8F7FB] object-contain"
                          />
                        ) : (
                          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#F8F7FB] text-xs font-extrabold text-[#9A929E]">
                            {loadingInvoiceItem ? '…' : index + 1}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-extrabold text-[#241F2A]">
                            {getItemName(item, index)}
                          </div>
                          <div className="mt-1 text-xs font-semibold text-[#948D99]">
                            Qty {item?.quantity || 1}
                          </div>
                          {renderPriceChips(item)}
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          {itemTotal !== null && (
                            <div className="text-right">
                              <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#A29AA6]">
                                Item total
                              </div>
                              <div className="mt-1 text-sm font-extrabold text-[#322B36]">
                                {formatMoney(itemTotal, currency)}
                              </div>
                            </div>
                          )}
                          <FaChevronRight size={13} className="text-[#9B93A0]" />
                        </div>
                      </div>
                    </button>
                    {allowItemReview && (
                      <button
                        type="button"
                        onClick={() =>
                          setReviewTarget({ id: item?.id, name: getItemName(item, index) })
                        }
                        className="w-full rounded-xl border border-[#D8C5D8] bg-[#FAF6FC] px-4 py-2.5 text-sm font-extrabold text-[#5F3055] hover:bg-[#F4EAF5]"
                      >
                        {reviewDemoMode && !isDelivered(reviewStatusItem)
                          ? '★ Preview item review (demo)'
                          : '★ Review this item · Earn up to 10 Fiza Coins'}
                      </button>
                    )}
                  </div>
                );
              })
            )}

            <div className="rounded-3xl border border-[#E7E1EB] bg-white p-5">
              <div className="space-y-2 text-sm">
                {summary?.items_total_amount !== null &&
                  summary?.items_total_amount !== undefined && (
                    <div className="flex justify-between gap-3 text-[#746D78]">
                      <span>Gross subtotal</span>
                      <span className="font-bold text-[#322B36]">
                        {formatMoney(summary.items_total_amount, currency)}
                      </span>
                    </div>
                  )}
                {firstNumber(summary?.order_discount_amount) > 0 && (
                  <div className="flex justify-between gap-3 text-[#746D78]">
                    <span>Order discount</span>
                    <span className="font-bold text-[#2E7656]">
                      -{formatMoney(summary.order_discount_amount, currency)}
                    </span>
                  </div>
                )}
                {firstNumber(summary?.total_tax_amount, summary?.order_tax_amount) > 0 && (
                  <div className="flex justify-between gap-3 text-[#746D78]">
                    <span>Tax</span>
                    <span className="font-bold text-[#322B36]">
                      {formatMoney(
                        firstNumber(summary?.total_tax_amount, summary?.order_tax_amount),
                        currency
                      )}
                    </span>
                  </div>
                )}
                {firstNumber(summary?.delivery_charges) > 0 && (
                  <div className="flex justify-between gap-3 text-[#746D78]">
                    <span>Delivery</span>
                    <span className="font-bold text-[#322B36]">
                      {formatMoney(summary.delivery_charges, currency)}
                    </span>
                  </div>
                )}
                <div className="mt-3 flex justify-between gap-3 border-t border-[#EEEAF1] pt-3 text-base">
                  <span className="font-extrabold text-[#241F2A]">Grand total</span>
                  <span className="font-extrabold text-[#241F2A]">
                    {formatMoney(total, currency)}
                  </span>
                </div>
                <div className="flex justify-between gap-3 text-sm text-[#746D78]">
                  <span>Paid</span>
                  <span className="font-bold text-[#322B36]">{formatMoney(paid, currency)}</span>
                </div>
                <div className="flex justify-between gap-3 text-sm text-[#746D78]">
                  <span>Balance due</span>
                  <span className="font-extrabold text-[#322B36]">
                    {formatMoney(balance, currency)}
                  </span>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <section className="space-y-3">
            <div className="px-1">
              <h2 className="text-lg font-extrabold text-[#241F2A]">Your items</h2>
              <p className="mt-1 text-xs font-semibold text-[#8E8793]">
                Status is tracked per item. Tap an item for pricing, measurements, options and
                references.
              </p>
            </div>

            {items.length === 0 ? (
              <div className="rounded-3xl border border-[#E7E1EB] bg-white p-5 text-sm font-semibold text-[#817A86]">
                No item details are available for this order.
              </div>
            ) : (
              items.map((item: AnyRecord, index: number) => {
                const itemTotal = getItemTotal(item);
                const image = item?.outfit_type_image_link;
                const allowItemReview =
                  reviewDemoMode ||
                  isDelivered(item) ||
                  itemReviewEligibility[String(item?.id)] === true;

                return (
                  <div key={item?.id || index} className="space-y-2">
                    <button
                      type="button"
                      onClick={() => openItem(item)}
                      className="w-full rounded-3xl border border-[#E7E1EB] bg-white p-4 text-left shadow-[0_8px_24px_rgba(47,36,53,0.04)]"
                    >
                      <div className="flex items-start gap-3">
                        {image ? (
                          <img
                            src={image}
                            alt=""
                            className="h-16 w-16 shrink-0 rounded-2xl border border-[#EEEAF1] bg-[#F8F7FB] object-contain"
                          />
                        ) : (
                          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[#F8F7FB] text-xs font-extrabold text-[#9A929E]">
                            {index + 1}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="truncate text-sm font-extrabold text-[#241F2A]">
                                {getItemName(item, index)}
                              </div>
                              <div className="mt-1 text-xs font-semibold text-[#948D99]">
                                {item?.order_type || ''}
                                {item?.pieces
                                  ? ` · ${item.pieces} ${item.pieces === 1 ? 'piece' : 'pieces'}`
                                  : ''}
                                {item?.item_quantity > 1 ? ` · Qty ${item.item_quantity}` : ''}
                              </div>
                            </div>
                            <FaChevronRight size={13} className="mt-1 shrink-0 text-[#9B93A0]" />
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            {item?.status && (
                              <span
                                className={`rounded-full px-3 py-1.5 text-[11px] font-extrabold ${statusClasses(
                                  item.status
                                )}`}
                              >
                                {item.status}
                              </span>
                            )}
                            {itemTotal !== null && (
                              <span className="text-xs font-extrabold text-[#322B36]">
                                {formatMoney(itemTotal, item?.currency || currency)}
                              </span>
                            )}
                          </div>

                          {(item?.trial_date || item?.delivery_date) && (
                            <div className="mt-3 grid grid-cols-2 gap-2">
                              {item?.trial_date && (
                                <div className="rounded-xl bg-[#F8F7FB] px-3 py-2">
                                  <div className="text-[10px] font-bold text-[#9A929E]">Trial</div>
                                  <div className="mt-0.5 text-xs font-extrabold text-[#4A424E]">
                                    {formatDate(item.trial_date)}
                                  </div>
                                </div>
                              )}
                              {item?.delivery_date && (
                                <div className="rounded-xl bg-[#F8F7FB] px-3 py-2">
                                  <div className="text-[10px] font-bold text-[#9A929E]">
                                    Delivery
                                  </div>
                                  <div className="mt-0.5 text-xs font-extrabold text-[#4A424E]">
                                    {formatDate(item.delivery_date)}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                    {allowItemReview && (
                      <button
                        type="button"
                        onClick={() =>
                          setReviewTarget({ id: item?.id, name: getItemName(item, index) })
                        }
                        className="w-full rounded-xl border border-[#D8C5D8] bg-[#FAF6FC] px-4 py-2.5 text-sm font-extrabold text-[#5F3055] hover:bg-[#F4EAF5]"
                      >
                        {reviewDemoMode && !isDelivered(item)
                          ? '★ Preview item review (demo)'
                          : '★ Review this item · Earn up to 10 Fiza Coins'}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </section>
        )}

        {Array.isArray(invoice?.boutique_terms_and_condition?.conditions) &&
          invoice.boutique_terms_and_condition.conditions.length > 0 && (
            <section className="rounded-3xl border border-[#E7E1EB] bg-white p-5">
              <div className="text-sm font-extrabold text-[#241F2A]">Terms & conditions</div>
              <div className="mt-3 space-y-2 text-xs leading-5 text-[#7C7480]">
                {invoice.boutique_terms_and_condition.conditions.map(
                  (condition: string, index: number) => (
                    <div key={index} className="flex gap-2">
                      <span>•</span>
                      <span>{condition}</span>
                    </div>
                  )
                )}
              </div>
            </section>
          )}

        <section className="rounded-3xl border border-[#E7E1EB] bg-white p-5 text-center">
          <img src="/fiza_192.png" alt="Fiza" className="mx-auto h-11 w-11 rounded-xl" />
          <div className="mt-3 text-base font-extrabold text-[#241F2A]">
            Discover more with Fiza
          </div>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-[#807986]">
            Explore businesses and designs on Fiza. Sign in to bring your eligible orders from
            different Darzee businesses together.
          </p>
          <a
            href="/"
            className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-[#5F3055] px-5 py-3 text-sm font-extrabold text-white"
          >
            Open Fiza
            <FaExternalLinkAlt size={11} />
          </a>
        </section>
      </div>

      {reviewTarget && (
        <FizaTrackingReviewDemo
          trackingId={trackingId}
          orderId={summary?.order_id || ''}
          businessName={invoice?.boutique_name || 'Your business'}
          customerPhone={invoice?.customer_phone_number || ''}
          businessContact={invoice?.boutique_contact || ''}
          businessOrderNumber={summary?.boutique_order_id || summary?.order_id || ''}
          target={reviewTarget}
          localPreview={reviewDemoMode}
          onClose={() => setReviewTarget(null)}
        />
      )}

      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 sm:items-center sm:p-5">
          <button
            type="button"
            aria-label="Close item details"
            onClick={closeItem}
            className="absolute inset-0 cursor-default"
          />

          <section className="relative z-10 max-h-[92dvh] w-full max-w-3xl overflow-y-auto rounded-t-[28px] bg-[#F8F9FB] shadow-2xl sm:rounded-[28px]">
            <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-[#E8E3EB] bg-white px-4 py-4">
              <div className="min-w-0">
                <div className="truncate text-base font-extrabold text-[#241F2A]">
                  {getItemName(selectedItem)}
                </div>
                <div className="mt-0.5 text-xs font-semibold text-[#918A96]">
                  {invoiceOnly ? 'Invoice item breakdown' : 'Item details'} · Order #
                  {summary?.boutique_order_id || summary?.order_id || '-'}
                </div>
              </div>
              <button
                type="button"
                onClick={closeItem}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#F5F2F6] text-[#625A67]"
                aria-label="Close item details"
              >
                <FaTimes size={15} />
              </button>
            </div>

            <div className="space-y-4 p-4 pb-8">
              {!invoiceOnly && (
                <>
                  <section className="rounded-3xl border border-[#E7E1EB] bg-white p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-extrabold text-[#241F2A]">Item status</div>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          {selectedItem?.status && (
                            <span
                              className={`rounded-full px-3 py-1.5 text-xs font-extrabold ${statusClasses(
                                selectedItem.status
                              )}`}
                            >
                              {selectedItem.status}
                            </span>
                          )}
                          {selectedItem?.item_quantity > 1 && (
                            <span className="rounded-full bg-[#F5F3F6] px-3 py-1.5 text-xs font-bold text-[#706875]">
                              Qty {selectedItem.item_quantity}
                            </span>
                          )}
                        </div>
                      </div>
                      {getItemTotal(selectedItem) !== null && (
                        <div className="text-right">
                          <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#A29AA6]">
                            Item total
                          </div>
                          <div className="mt-1 text-lg font-extrabold text-[#241F2A]">
                            {formatMoney(
                              getItemTotal(selectedItem),
                              selectedItem?.currency || currency
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    {(selectedItem?.trial_date || selectedItem?.delivery_date) && (
                      <div className="mt-4 grid grid-cols-2 gap-3">
                        {selectedItem?.trial_date && (
                          <div className="rounded-2xl bg-[#F8F7FB] p-3">
                            <div className="text-[11px] font-bold text-[#9A929E]">Trial date</div>
                            <div className="mt-1 text-sm font-extrabold text-[#322B36]">
                              {formatDate(selectedItem.trial_date)}
                            </div>
                          </div>
                        )}
                        {selectedItem?.delivery_date && (
                          <div className="rounded-2xl bg-[#F8F7FB] p-3">
                            <div className="text-[11px] font-bold text-[#9A929E]">
                              Delivery date
                            </div>
                            <div className="mt-1 text-sm font-extrabold text-[#322B36]">
                              {formatDate(selectedItem.delivery_date)}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                </>
              )}

              {(reviewDemoMode ||
                (!invoiceOnly && isDelivered(selectedItem)) ||
                itemReviewEligibility[String(selectedItem?.id)] === true) && (
                <button
                  type="button"
                  onClick={() => {
                    setReviewTarget({
                      id: selectedItem?.id,
                      name: getItemName(selectedItem),
                    });
                    closeItem();
                  }}
                  className="w-full rounded-2xl bg-[#5F3055] px-4 py-3 text-sm font-extrabold text-white"
                >
                  {reviewDemoMode && !isDelivered(selectedItem)
                    ? '★ Preview item review (demo)'
                    : '★ Review this item · Earn up to 10 Fiza Coins'}
                </button>
              )}
              {pricingItem && getPriceRows(pricingItem).length > 0 && (
                <section className="rounded-3xl border border-[#E7E1EB] bg-white p-5">
                  <div className="text-sm font-extrabold text-[#241F2A]">
                    {invoiceOnly ? 'Invoice item breakdown' : 'Pricing'}
                  </div>
                  <div className="mt-3 space-y-2">
                    {getPriceRows(pricingItem).map((row: AnyRecord, index: number) => {
                      const type = String(row?.breakup_type || '').toUpperCase();
                      const isDiscount = type === 'DISCOUNT';
                      const label =
                        row?.component ||
                        type
                          .toLowerCase()
                          .replace(/_/g, ' ')
                          .replace(/\b\w/g, (char: string) => char.toUpperCase());

                      return (
                        <div
                          key={row?.id || index}
                          className="flex items-start justify-between gap-4 border-b border-[#F1EEF3] py-2 text-sm last:border-0"
                        >
                          <div>
                            <div className="font-semibold text-[#665E6A]">{label || 'Price'}</div>
                            {row?.component_quantity > 1 && (
                              <div className="mt-0.5 text-[10px] font-bold text-[#A099A4]">
                                Qty {row.component_quantity}
                              </div>
                            )}
                          </div>
                          <div
                            className={`shrink-0 font-extrabold ${
                              isDiscount ? 'text-[#2E7656]' : 'text-[#322B36]'
                            }`}
                          >
                            {isDiscount ? '-' : ''}
                            {formatMoney(
                              Math.abs(priceRowAmount(row)),
                              row?.currency ||
                                pricingItem?.currency ||
                                selectedItem?.currency ||
                                currency
                            )}
                          </div>
                        </div>
                      );
                    })}
                    {getItemTotal(pricingItem) !== null && (
                      <div className="mt-2 flex items-center justify-between border-t border-[#E8E3EB] pt-3">
                        <span className="font-extrabold text-[#241F2A]">Item total</span>
                        <span className="text-base font-extrabold text-[#241F2A]">
                          {formatMoney(
                            getItemTotal(pricingItem),
                            pricingItem?.currency || selectedItem?.currency || currency
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {!invoiceOnly && getPieceSections(selectedItem).length > 0 && (
                <section className="rounded-3xl border border-[#E7E1EB] bg-white p-5">
                  <div className="text-sm font-extrabold text-[#241F2A]">Piece details</div>
                  <div className="mt-3 space-y-4">
                    {getPieceSections(selectedItem).map((piece: AnyRecord, pieceIndex: number) => {
                      const group = piece.measurementGroup;
                      const rows = Array.isArray(group?.measurement_details_list)
                        ? group.measurement_details_list
                        : [];
                      const groupImage = group?.outfit_image_link || '';
                      const pieceOptions = Array.isArray(piece.options) ? piece.options : [];

                      return (
                        <div
                          key={piece.key || pieceIndex}
                          className="rounded-2xl border border-[#EEEAF1] bg-[#FBFAFC] p-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="text-sm font-extrabold text-[#3A333E]">
                              {piece.label || `Piece ${pieceIndex + 1}`}
                            </div>

                            {groupImage && (
                              <button
                                type="button"
                                onClick={() =>
                                  openZoom(groupImage, `${piece.label} measurement reference`)
                                }
                                className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#E9E4EC] bg-white"
                                aria-label="View measurement image"
                              >
                                <img
                                  src={groupImage}
                                  alt=""
                                  className="h-full w-full object-contain"
                                />
                                <span className="absolute bottom-1 right-1 grid h-5 w-5 place-items-center rounded-full bg-white/90 text-[#5F3055] shadow">
                                  <FaEye size={9} />
                                </span>
                              </button>
                            )}
                          </div>

                          {rows.length > 0 && (
                            <div className="mt-3">
                              <div className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#8B8290]">
                                Measurements
                              </div>
                              <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                                {rows.map((row: AnyRecord, rowIndex: number) => (
                                  <div
                                    key={row?.name || row?.title || rowIndex}
                                    className="flex items-center justify-between gap-2 border-b border-[#F0ECF2] py-1.5 text-xs"
                                  >
                                    <div className="flex min-w-0 items-center gap-2">
                                      {row?.image_link && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            openZoom(
                                              row.image_link,
                                              row?.title || row?.name || 'Measurement'
                                            )
                                          }
                                          className="h-6 w-6 shrink-0 overflow-hidden rounded-md border border-[#E9E4EC] bg-white"
                                          aria-label="View measurement image"
                                        >
                                          <img
                                            src={row.image_link}
                                            alt=""
                                            className="h-full w-full object-contain"
                                          />
                                        </button>
                                      )}
                                      <span className="truncate font-semibold text-[#756D79]">
                                        {row?.title || row?.name || 'Measurement'}
                                      </span>
                                    </div>
                                    <span className="shrink-0 font-extrabold text-[#2F2832]">
                                      {row?.value ?? '-'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {pieceOptions.length > 0 && (
                            <div className="mt-4 border-t border-[#ECE7EF] pt-3">
                              <div className="mb-2 text-[11px] font-extrabold uppercase tracking-[0.06em] text-[#8B8290]">
                                Options
                              </div>
                              <div className="space-y-3">
                                {pieceOptions.map((option: AnyRecord, optionIndex: number) => {
                                  const images = Array.isArray(option?.imageEntries)
                                    ? option.imageEntries
                                    : [];

                                  return (
                                    <div
                                      key={
                                        option?.id || option?.order_stitch_option_id || optionIndex
                                      }
                                      className="rounded-xl bg-white p-3"
                                    >
                                      <div className="text-xs font-semibold text-[#7B7480]">
                                        {option?.label || 'Option'}
                                      </div>

                                      {images.length > 0 ? (
                                        <>
                                          <div className="mt-2 grid grid-cols-2 gap-2">
                                            {images.map((image: AnyRecord, imageIndex: number) => (
                                              <button
                                                type="button"
                                                key={image?.label || imageIndex}
                                                onClick={() =>
                                                  openZoom(
                                                    image.url,
                                                    `${option?.label || 'Option'} · ${image.label}`
                                                  )
                                                }
                                                className="overflow-hidden rounded-xl border border-[#EEEAF1] bg-[#F8F7FB] text-left"
                                              >
                                                <div className="relative h-28 w-full">
                                                  <img
                                                    src={image.url}
                                                    alt=""
                                                    className="h-full w-full object-contain"
                                                  />
                                                  <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-white/90 text-[#5F3055] shadow">
                                                    <FaEye size={9} />
                                                  </span>
                                                </div>
                                                <div className="px-2.5 py-2 text-xs font-extrabold text-[#322B36]">
                                                  {image.label}
                                                </div>
                                              </button>
                                            ))}
                                          </div>
                                          <div className="mt-2 text-xs font-semibold text-[#7B7480]">
                                            Selected:{' '}
                                            <span className="font-extrabold text-[#322B36]">
                                              {option?.value}
                                            </span>
                                          </div>
                                        </>
                                      ) : (
                                        <div className="mt-1 text-sm font-extrabold text-[#322B36]">
                                          {option?.value}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {!invoiceOnly && selectedItem?.measurement_details?.measurement_image_link && (
                <section className="rounded-3xl border border-[#E7E1EB] bg-white p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-extrabold text-[#241F2A]">
                        Measurement reference
                      </div>
                      <div className="mt-1 text-xs font-semibold text-[#8E8793]">
                        Tap the image to view larger
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openZoom(
                          selectedItem.measurement_details.measurement_image_link,
                          'Measurement reference'
                        )
                      }
                      className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-[#EEEAF1] bg-[#F8F7FB]"
                    >
                      <img
                        src={selectedItem.measurement_details.measurement_image_link}
                        alt=""
                        className="h-full w-full object-contain"
                      />
                      <span className="absolute bottom-1 right-1 grid h-5 w-5 place-items-center rounded-full bg-white/90 text-[#5F3055] shadow">
                        <FaEye size={9} />
                      </span>
                    </button>
                  </div>
                </section>
              )}

              {!invoiceOnly && selectedItem?.special_instructions && (
                <section className="rounded-3xl border border-[#EFE5C6] bg-[#FFF9EE] p-5">
                  <div className="text-sm font-extrabold text-[#6F603F]">Special instructions</div>
                  <div className="mt-2 text-sm leading-6 text-[#4E4636]">
                    {selectedItem.special_instructions}
                  </div>
                </section>
              )}

              {!invoiceOnly &&
                Array.isArray(selectedItem?.cloth_image_file_details) &&
                selectedItem.cloth_image_file_details.length > 0 && (
                  <section className="rounded-3xl border border-[#E7E1EB] bg-white p-5">
                    <div className="mb-3 text-sm font-extrabold text-[#241F2A]">
                      Cloth / reference images
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {selectedItem.cloth_image_file_details.map(
                        (file: AnyRecord, imageIndex: number) => {
                          const src = file?.short_lived_url || file?.url;

                          return src ? (
                            <button
                              type="button"
                              key={file?.reference_id || imageIndex}
                              onClick={() => openZoom(src, 'Cloth / reference image')}
                              className="relative aspect-square w-full overflow-hidden rounded-2xl border border-[#EEEAF1] bg-[#F8F7FB]"
                            >
                              <img src={src} alt="" className="h-full w-full object-cover" />
                              <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-white/90 text-[#5F3055] shadow">
                                <FaEye size={9} />
                              </span>
                            </button>
                          ) : null;
                        }
                      )}
                    </div>
                  </section>
                )}
            </div>
          </section>
        </div>
      )}

      {zoomImage && (
        <div className="fixed inset-0 z-[80] bg-black/90">
          <button
            type="button"
            aria-label="Close image"
            onClick={closeZoom}
            className="absolute inset-0"
          />
          <div className="relative z-10 flex h-full flex-col">
            <div className="flex items-center justify-between gap-3 px-4 py-4 text-white">
              <div className="min-w-0 truncate text-sm font-extrabold">{zoomLabel || 'Image'}</div>
              <button
                type="button"
                onClick={closeZoom}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15"
                aria-label="Close image"
              >
                <FaTimes size={16} />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-auto p-4">
              <button
                type="button"
                onClick={() => setZoomed((value) => !value)}
                className="flex min-h-full min-w-full items-center justify-center"
                aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
              >
                <img
                  src={zoomImage}
                  alt={zoomLabel || ''}
                  className="object-contain transition-[width] duration-200"
                  style={{
                    width: zoomed ? '160vw' : 'auto',
                    maxWidth: zoomed ? 'none' : '100%',
                    maxHeight: zoomed ? 'none' : '82dvh',
                  }}
                />
              </button>
            </div>
            <div className="px-4 pb-5 text-center text-xs font-semibold text-white/70">
              Tap image to {zoomed ? 'zoom out' : 'zoom in'}
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default FizaOrderTrackingPage;
