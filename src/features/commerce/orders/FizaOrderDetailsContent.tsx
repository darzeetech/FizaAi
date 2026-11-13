import React, { useEffect, useState } from 'react';
import { FaBox, FaImage, FaReceipt } from 'react-icons/fa';
import type { ConsumerOrderSummary } from './types';
import type { CustomerOrderDetail } from './customerOrderDetail';
import FizaOrderImageViewer from './FizaOrderImageViewer';
import { customerItemPieces, customerItemVariants } from './customerPieceDetails';
import { paymentMethodLabel, paymentOriginLabel } from './paymentPresentation';
import { loadExistingOrderManualMethods } from './balancePaymentMethods';
import type { ExistingOrderManualMethods } from './balancePaymentMethods';

type Row = { label: string; value: string; group?: string; image?: string };
type Money = (value?: number | null, currency?: string | null) => string;

const asObject = (value: unknown): Record<string, any> =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {};
const asArray = (value: unknown): any[] => (Array.isArray(value) ? value : []);
const str = (value: unknown): string =>
  value == null || typeof value === 'object' ? '' : String(value).trim();
const first = (...values: unknown[]): string => values.map(str).find(Boolean) || '';
const moneyNum = (value: unknown): number | null =>
  value != null && value !== '' && Number.isFinite(Number(value)) ? Number(value) : null;
const fileUrl = (file: unknown): string => {
  if (typeof file === 'string') {
    return file;
  }
  const data = asObject(file);

  return first(data.short_lived_url, data.url, data.file_url, data.link);
};
const dateText = (value?: string | null) => {
  if (!value) {
    return '';
  }
  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
};

function Rows({ rows }: { rows: Row[] }) {
  if (!rows.length) {
    return <p className="text-xs text-[#857D89]">No additional details saved.</p>;
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {rows.map((row, index) => (
        <div key={index} className="min-w-0 rounded-lg border border-[#EFEBF1] bg-[#FAF9FC] p-2.5">
          <div className="mb-1 text-[11px] font-semibold leading-4 text-[#827588]">{row.label}</div>
          <div className="flex items-center gap-2">
            {row.image && (
              <img
                src={row.image}
                alt=""
                loading="lazy"
                className="h-9 w-9 shrink-0 rounded-md object-cover"
              />
            )}
            <span className="min-w-0 break-words text-xs font-bold leading-5 text-[#33273A]">
              {row.value}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function FizaOrderDetailsContent({
  order,
  detail,
  formatMoney,
  onReviewItem,
  savedReviews,
}: {
  order: ConsumerOrderSummary;
  detail: CustomerOrderDetail;
  formatMoney: Money;
  onReviewItem?: (itemId: number, label: string) => void;
  savedReviews?: Record<
    string,
    { status: 'loading' | 'ready' | 'error'; review?: { rating: number } | null }
  >;
}) {
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [openedImages, setOpenedImages] = useState<{
    images: string[];
    index: number;
    title: string;
  } | null>(null);
  const currency = order.currency;
  const activity = Array.isArray(detail.payment_activity) ? detail.payment_activity : [];
  const pending = Number(order.pending_amount || 0);
  const [manualOptions, setManualOptions] = useState<ExistingOrderManualMethods | null>(null);
  const [manualUnavailable, setManualUnavailable] = useState(false);
  const merchantUsername = order.business?.username || '';

  useEffect(() => {
    let cancelled = false;
    setManualOptions(null);
    setManualUnavailable(false);
    if (pending <= 0.009 || !merchantUsername) return undefined;
    loadExistingOrderManualMethods(merchantUsername, order.order_id)
      .then((result) => {
        if (!cancelled) setManualOptions(result);
      })
      .catch(() => {
        // Read-only enhancement: existing order details remain usable offline.
        if (!cancelled) setManualUnavailable(true);
      });
    return () => {
      cancelled = true;
    };
  }, [merchantUsername, order.order_id, pending]);

  const balanceChanged =
    manualOptions != null &&
    (Math.abs(Number(manualOptions.balance_due) - pending) > 0.009 ||
      (Boolean(currency) && manualOptions.currency !== currency));
  const adjustments = asObject(detail.order?.order_amount_details);
  const itemsSubtotal = moneyNum(adjustments.items_total_amount);
  const discount = moneyNum(adjustments.order_discount_amount);
  const tax = moneyNum(adjustments.order_tax_amount);
  const delivery = moneyNum(adjustments.delivery_charges ?? order.delivery_charge);

  return (
    <div className="space-y-4">
      {detail.item_details_partial && (
        <div
          role="status"
          className="rounded-2xl border border-[#E9DABD] bg-[#FFF9EA] px-4 py-3 text-xs leading-5 text-[#7A6131]"
        >
          Some saved item measurements or options are temporarily unavailable. Your order and
          payment summary remain unchanged. Please retry later for the complete item details.
        </div>
      )}
      <section className="space-y-3">
        <h3 className="text-sm font-extrabold text-[#241F2A]">Products & services</h3>
        {!detail.items?.length ? (
          <div className="rounded-2xl bg-white p-4 text-sm text-[#817C8D]">
            No customer-visible items are available for this order.
          </div>
        ) : (
          detail.items.map((item, index) => {
            const active = Boolean(expanded[item.id]);
            const variants = customerItemVariants(item);
            const pieces = customerItemPieces(item);
            const cloth = asArray(item.cloth_image_file_details).map(fileUrl).filter(Boolean);
            const audios = asArray(item.audio_file_details).map(fileUrl).filter(Boolean);
            const itemBreakdown = asArray(item.price_breakup_summary_list);
            const instruction = first(item.special_instructions, item.inspiration);
            const image = item.outfit_type_image_link || cloth[0] || '';
            // Match the merchant's saved pre-discount item amount. Order tax is displayed
            // separately below; prefer that canonical item price over an inclusive quote.
            const price = moneyNum(item.item_price ?? item.item_price_including_taxes);

            return (
              <article
                key={item.id || index}
                className="rounded-2xl border border-[#ECE9F8] bg-white p-4"
              >
                <div className="flex gap-3">
                  {image ? (
                    <img
                      src={image}
                      alt=""
                      loading="lazy"
                      className="h-16 w-16 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-[#F5F2F7]">
                      <FaBox color="#81758A" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-extrabold text-[#241F2A]">
                      {first(item.outfit_alias, item.outfit_type_name, item.outfit_type) ||
                        `Item ${index + 1}`}
                    </div>
                    <div className="mt-1 text-xs text-[#807986]">
                      {item.order_type ? `${item.order_type} · ` : ''}Qty {item.item_quantity || 1}
                      {item.status ? ` · ${item.status}` : ''}
                    </div>
                    {item.delivery_date && (
                      <div className="mt-1 text-xs text-[#807986]">
                        Delivery {dateText(item.delivery_date)}
                      </div>
                    )}
                    {price !== null && (
                      <div className="mt-2 text-sm font-bold text-[#33273A]">
                        {formatMoney(price, item.currency || currency)}
                      </div>
                    )}
                  </div>
                </div>
                {onReviewItem &&
                  Number.isSafeInteger(item.id) &&
                  item.id > 0 &&
                  str(item.status).toUpperCase() === 'DELIVERED' && (
                    <button
                      type="button"
                      onClick={() =>
                        onReviewItem(
                          item.id,
                          first(item.outfit_alias, item.outfit_type_name, item.outfit_type) ||
                            'Purchased item'
                        )
                      }
                      className="mt-3 w-full rounded-xl border border-[#D9C5DA] px-3 py-2.5 text-sm font-bold text-[#5F3055]"
                    >
                      {(() => {
                        const saved = savedReviews?.[`item:${item.id}`];

                        if (saved?.status === 'loading') {
                          return 'Checking saved item review…';
                        }

                        if (saved?.status === 'ready' && saved.review) {
                          const stars = '★'.repeat(Math.max(0, Math.min(5, saved.review.rating)));

                          return `${stars} ${saved.review.rating}/5 · Edit item review`;
                        }

                        if (saved?.status === 'error') {
                          return 'View or edit your item review';
                        }

                        return 'Rate and review delivered item';
                      })()}
                    </button>
                  )}
                {onReviewItem &&
                  Number.isSafeInteger(item.id) &&
                  item.id > 0 &&
                  str(item.status).toUpperCase() === 'DELIVERED' && (
                    <p className="mt-2 text-xs font-semibold text-[#67395F]">
                      ✦ Photo review: 5 Fiza AI Tokens · Video review: up to 10 total. Maximum 10
                      per purchased item review.
                    </p>
                  )}
                {(variants.length > 0 ||
                  pieces.length > 0 ||
                  cloth.length > 0 ||
                  audios.length > 0 ||
                  itemBreakdown.length > 0 ||
                  instruction) && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setExpanded((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                      }
                      aria-expanded={active}
                      className="mt-3 w-full border-t border-[#F0EDF2] pt-3 text-left text-xs font-bold text-[#5F3055]"
                    >
                      {active ? 'Hide item details ↑' : 'View product details & pieces ↓'}
                    </button>
                    {active && (
                      <div className="mt-3 space-y-4">
                        {variants.length > 0 && (
                          <section>
                            <h4 className="mb-2 text-xs font-bold">Product variants</h4>
                            <Rows rows={variants} />
                          </section>
                        )}
                        {pieces.length > 0 && (
                          <section className="space-y-3">
                            <h4 className="text-xs font-bold text-[#665371]">
                              {pieces.length > 1
                                ? 'Pieces & customization'
                                : 'Measurements & options'}
                            </h4>
                            {pieces.map((piece) => (
                              <div
                                key={piece.id}
                                className="overflow-hidden rounded-xl border border-[#E7E1ED] bg-white"
                              >
                                <div className="border-b border-[#F0ECF2] bg-[#F8F5FA] px-3 py-2.5 text-sm font-extrabold text-[#38273F]">
                                  {piece.name}
                                </div>
                                <div className="space-y-4 p-3">
                                  {piece.measurements.length > 0 && (
                                    <div>
                                      <h5 className="mb-2 text-xs font-bold text-[#81718A]">
                                        Measurements
                                      </h5>
                                      <Rows rows={piece.measurements} />
                                    </div>
                                  )}
                                  {piece.options.length > 0 && (
                                    <div>
                                      <h5 className="mb-2 text-xs font-bold text-[#81718A]">
                                        Selected options
                                      </h5>
                                      <Rows rows={piece.options} />
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </section>
                        )}
                        {instruction && (
                          <section className="rounded-xl bg-[#FAF9FC] p-3">
                            <h4 className="mb-1 text-xs font-bold">Instructions</h4>
                            <p className="whitespace-pre-wrap text-xs text-[#706678]">
                              {instruction}
                            </p>
                          </section>
                        )}
                        {itemBreakdown.length > 0 && (
                          <section>
                            <h4 className="mb-2 text-xs font-bold">Item price breakdown</h4>
                            <div className="space-y-2 rounded-xl bg-[#FAF9FC] p-3">
                              {itemBreakdown.map((part, i) => (
                                <div key={i} className="flex justify-between gap-3 text-xs">
                                  <span className="text-[#7D7282]">
                                    {first(part.component, part.name, part.label) ||
                                      'Price component'}
                                    {part.component_quantity ? ` ×${part.component_quantity}` : ''}
                                  </span>
                                  <b>
                                    {moneyNum(part.value) !== null
                                      ? formatMoney(Number(part.value), item.currency || currency)
                                      : first(part.value)}
                                  </b>
                                </div>
                              ))}
                            </div>
                          </section>
                        )}
                        {audios.length > 0 && (
                          <section>
                            <h4 className="mb-2 text-xs font-bold">Audio instructions</h4>
                            <div className="space-y-2">
                              {audios.map((url, i) => (
                                <audio key={i} controls preload="none" src={url} className="w-full">
                                  Audio recording
                                </audio>
                              ))}
                            </div>
                          </section>
                        )}
                        {cloth.length > 0 && (
                          <section>
                            <h4 className="mb-2 flex items-center gap-2 text-xs font-bold">
                              <FaImage /> Attached images
                            </h4>
                            <div className="flex flex-wrap gap-2">
                              {cloth.map((src, i) => (
                                <button
                                  key={i}
                                  type="button"
                                  onClick={() =>
                                    setOpenedImages({
                                      images: cloth,
                                      index: i,
                                      title:
                                        first(
                                          item.outfit_alias,
                                          item.outfit_type_name,
                                          item.outfit_type
                                        ) || 'Order images',
                                    })
                                  }
                                  aria-label={`View order image ${i + 1} of ${cloth.length}`}
                                  className="rounded-lg border border-[#EAE2EC] p-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5F3055]"
                                >
                                  <img
                                    src={src}
                                    alt=""
                                    loading="lazy"
                                    className="h-16 w-16 rounded-md object-cover"
                                  />
                                </button>
                              ))}
                            </div>
                          </section>
                        )}
                      </div>
                    )}
                  </>
                )}
              </article>
            );
          })
        )}
      </section>

      <section className="rounded-2xl border border-[#ECE9F8] bg-white p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-extrabold">
          <FaReceipt /> Payment summary
        </div>
        <div className="space-y-2 text-sm">
          {itemsSubtotal !== null && (
            <div className="flex justify-between gap-3">
              <span className="text-[#807986]">Items subtotal</span>
              <span>{formatMoney(itemsSubtotal, currency)}</span>
            </div>
          )}
          {discount !== null && discount > 0 && (
            <div className="flex justify-between gap-3">
              <span className="text-[#807986]">Discount</span>
              <span>-{formatMoney(discount, currency)}</span>
            </div>
          )}
          {tax !== null && tax > 0 && (
            <div className="flex justify-between gap-3">
              <span className="text-[#807986]">Order tax</span>
              <span>{formatMoney(tax, currency)}</span>
            </div>
          )}
          {delivery !== null && delivery > 0 && (
            <div className="flex justify-between gap-3">
              <span className="text-[#807986]">Delivery</span>
              <span>{formatMoney(delivery, currency)}</span>
            </div>
          )}
          <div className="flex justify-between gap-3 border-t border-[#F0EDF2] pt-2">
            <span className="text-[#807986]">Order total</span>
            <b>{formatMoney(order.total_amount, currency)}</b>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-[#807986]">Paid</span>
            <b>{formatMoney(order.paid_amount, currency)}</b>
          </div>
          <div className="flex justify-between gap-3 border-t border-[#F0EDF2] pt-2">
            <span className="font-bold">Balance due</span>
            <b className={pending > 0.009 ? 'text-[#A34456]' : 'text-[#2C8060]'}>
              {formatMoney(pending, currency)}
            </b>
          </div>
        </div>
        {pending > 0.009 && (
          <div className="mt-3 rounded-xl border border-[#F1E1E5] bg-[#FFF8F9] p-3">
            <div className="text-xs font-bold text-[#994153]">Payment outstanding</div>
            <p className="mt-1 text-xs leading-5 text-[#806B74]">
              Secure online balance payments will appear here once the connected merchant gateway is
              enabled for existing orders. Approved direct payment methods are shown below if
              available.
            </p>
            {balanceChanged && (
              <p role="status" className="mt-2 text-xs font-bold text-[#994153]">
                Your balance has changed. Refresh My Orders before making a payment.
              </p>
            )}
            {!balanceChanged && manualOptions?.manual_methods?.length ? (
              <div className="mt-3 space-y-3 border-t border-[#F1E1E5] pt-3">
                <h4 className="text-xs font-extrabold text-[#5F3055]">Pay merchant directly</h4>
                {manualOptions.manual_methods.map((method, index) => (
                  <div
                    key={`${method.display_name}-${index}`}
                    className="rounded-xl border border-[#EAE4F0] bg-white p-3"
                  >
                    <div className="text-sm font-extrabold text-[#33273A]">
                      {method.display_name}
                      {method.country_code ? ` · ${method.country_code}` : ''}
                    </div>
                    {method.provider_label && (
                      <div className="mt-1 text-xs text-[#807986]">{method.provider_label}</div>
                    )}
                    {method.payment_identifier && (
                      <div className="mt-2 break-all rounded-lg bg-[#FAF8FC] p-2 text-sm text-[#33273A]">
                        {method.payment_identifier}
                      </div>
                    )}
                    {method.qr_preview_url && /^https:\/\//i.test(method.qr_preview_url) && (
                      <img
                        src={method.qr_preview_url}
                        alt={`Payment QR for ${method.display_name}`}
                        loading="lazy"
                        className="mt-2 h-36 w-36 rounded-lg object-contain"
                      />
                    )}
                    {method.payment_link && /^https:\/\//i.test(method.payment_link) && (
                      <a
                        href={method.payment_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-block text-xs font-bold text-[#5F3055] underline"
                      >
                        Open merchant payment link ↗
                      </a>
                    )}
                  </div>
                ))}
                <p className="text-xs leading-5 text-[#806B74]">
                  After paying, share your transaction reference with the business. Payment is
                  marked received only after the merchant confirms it in Darzee.
                </p>
              </div>
            ) : null}
            {manualUnavailable && (
              <p className="mt-2 text-xs text-[#806B74]">
                Merchant payment details could not be loaded. Please contact the business.
              </p>
            )}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-[#ECE9F8] bg-white p-4">
        <h3 className="text-sm font-extrabold text-[#241F2A]">Transaction history</h3>
        {activity.length === 0 ? (
          <p className="mt-2 text-xs text-[#807986]">
            No recorded payment transactions are available for this order.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-[#F0EDF2]">
            {activity.map((payment, index) => {
              const method = paymentMethodLabel(payment);
              const origin = paymentOriginLabel(payment);

              return (
                <div key={payment.id || index} className="flex justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#33273A]">{method}</div>
                    {origin && <div className="mt-1 text-xs text-[#806B85]">{origin}</div>}
                    <div className="text-xs text-[#807986]">
                      {dateText(payment.payment_date || payment.created_at)}
                      {payment.external_payment_reference
                        ? ` · Ref ${payment.external_payment_reference}`
                        : ''}
                    </div>
                    {payment.payment_note && (
                      <div className="mt-1 text-xs text-[#807986]">{payment.payment_note}</div>
                    )}
                  </div>
                  <div className="shrink-0 text-sm font-bold text-[#2C8060]">
                    {formatMoney(payment.amount, payment.currency || currency)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      <p className="px-1 text-xs text-[#8B7F8E]">
        Information comes from the authorized Darzee customer order record. Internal staff and
        worker job-sheet details are not included.
      </p>
      {openedImages && (
        <FizaOrderImageViewer
          images={openedImages.images}
          initialIndex={openedImages.index}
          title={openedImages.title}
          onClose={() => setOpenedImages(null)}
        />
      )}
    </div>
  );
}
