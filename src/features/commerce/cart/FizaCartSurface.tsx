import { useEffect, useRef, useState } from 'react';
import { FaShoppingBag, FaTimes, FaTrash } from 'react-icons/fa';

import FizaMerchantCheckout from '../checkout/FizaMerchantCheckout';
import { useFizaCart, type FizaCartLine } from './FizaCartContext';
import { cartLinePrice, combinedCartSubtotal, displayMoney, merchantSubtotal } from './cartPricing';
import { exactProductPrecision } from './createFizaCartDraft';
import {
  readCheckoutRecovery,
  saveCheckoutRecovery,
  clearCheckoutRecovery,
  listCheckoutRecoveries,
  isUnstartedCheckoutRecovery,
  setCheckoutRecoveryReminderHidden,
  migrateVerifiedLegacyRecoveries,
} from '../checkout/checkoutRecovery';
import {
  confirmCustomerCheckout,
  recoverCustomerCheckout,
  cancelCustomerCheckout,
  getCheckoutStatus,
  startCustomerCheckoutPayment,
  type PreparedCustomerCheckout,
} from '../checkout/customerCheckoutApi';
import { payMerchantCheckout } from '../checkout/paymentGateways';
import { readFizaCheckoutOwner } from '../checkout/checkoutOwner';
import { assertCheckoutPriceReview } from '../checkout/checkoutPriceReview';
import { assertOriginalRecoveryOffer } from '../checkout/checkoutRecoveryOffer';
import { assertPaymentInitializationMatchesQuote } from '../checkout/checkoutPaymentStart';

function sameRecoveryQuote(a: PreparedCustomerCheckout, b: PreparedCustomerCheckout) {
  return (
    a.checkout_session_id === b.checkout_session_id &&
    a.provider === b.provider &&
    a.currency === b.currency &&
    a.amount === b.amount &&
    JSON.stringify(a.line_items || []) === JSON.stringify(b.line_items || []) &&
    a.razorpay?.razorpay_order_id === b.razorpay?.razorpay_order_id &&
    a.stripe?.payment_intent_id === b.stripe?.payment_intent_id
  );
}

function OriginalCheckoutReview({
  prepared,
  resuming,
  onPay,
  onBack,
}: {
  prepared: PreparedCustomerCheckout;
  resuming: boolean;
  onPay: () => void;
  onBack: () => void;
}) {
  const format = (amount: number) =>
    new Intl.NumberFormat(undefined, { style: 'currency', currency: prepared.currency }).format(
      amount
    );

  return (
    <div aria-label="Review original saved checkout" className="space-y-3 text-[#31223B]">
      <p className="text-sm font-extrabold">Review your original order</p>
      <p className="text-xs text-[#766A7C]">
        These items and prices were saved by Darzee. Your cart may be empty; this is the original
        unpaid checkout.
      </p>
      <div className="divide-y divide-[#EFE8EF]">
        {(prepared.line_items || []).map((line, i) => (
          <div key={line.item_index ?? i} className="flex justify-between gap-4 py-2 text-xs">
            <span>
              {line.name || `Item ${i + 1}`} · Qty {line.quantity}
            </span>
            <strong>{format(line.total)}</strong>
          </div>
        ))}
      </div>
      <div className="flex justify-between text-xs">
        <span>Items</span>
        <span>{format(prepared.items_subtotal ?? 0)}</span>
      </div>
      <div className="flex justify-between text-xs">
        <span>Taxes</span>
        <span>{format(prepared.tax_total ?? 0)}</span>
      </div>
      <div className="flex justify-between text-xs">
        <span>Shipping</span>
        <span>{format(prepared.shipping_charge)}</span>
      </div>
      <div className="flex justify-between border-t pt-2 text-sm font-extrabold">
        <span>Total · {prepared.currency}</span>
        <span>{format(prepared.amount)}</span>
      </div>
      <p className="text-[11px] text-[#795C70]">
        {prepared.provider === 'STRIPE' ? 'Stripe' : 'Razorpay'} ·
        {prepared.status === 'READY_TO_PAY'
          ? 'No payment has been started. Continue will start one payment for this reviewed quote.'
          : 'Reuses the original payment, never creates a new checkout.'}
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={resuming}
          onClick={onBack}
          className="rounded-lg border px-3 py-2 text-xs font-bold"
        >
          Back
        </button>
        <button
          type="button"
          disabled={resuming}
          onClick={onPay}
          className="rounded-lg bg-[#5F3055] px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
        >
          {resuming ? 'Verifying original payment…' : 'Continue to TEST payment'}
        </button>
      </div>
    </div>
  );
}

function cleanLabel(value: unknown) {
  return String(value ?? '')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();
}

function configurationChips(line: FizaCartLine): string[] {
  const config: any = line.configuration || {};

  if (line.item.type === 'product') {
    if (line.display?.variantLabels?.length) {
      return [...line.display.variantLabels, ...(config.sku ? [`SKU: ${config.sku}`] : [])];
    }
    const selection = Object.entries(config.variants || {}).filter(([, value]) => value);

    return [
      ...selection.map(([key, value]) => `${cleanLabel(key)}: ${cleanLabel(value)}`),
      ...(config.sku ? [`SKU: ${config.sku}`] : []),
    ];
  }
  const pieces = line.serviceConfig?.pieces || [];
  const options = config.options || {};
  const measurementValues = config.measurements?.values || {};
  const selectedOptionCount = Object.values(options).filter((value) =>
    Array.isArray(value)
      ? value.length > 0
      : value !== '' && value !== null && value !== undefined && value !== 0
  ).length;
  const measurements = Object.entries(measurementValues).reduce(
    (sum: number, [pieceId, value]: [string, any]) =>
      sum +
      (config.measurements?.choices?.[pieceId] === 'now'
        ? Object.values(value || {}).filter((entry) => String(entry ?? '').trim()).length
        : 0),
    0
  );

  return [
    ...(pieces.length > 1 ? [`${pieces.length} pieces`] : []),
    ...(selectedOptionCount
      ? [`${selectedOptionCount} option${selectedOptionCount === 1 ? '' : 's'} selected`]
      : []),
    ...(measurements
      ? [`${measurements} measurement${measurements === 1 ? '' : 's'} entered`]
      : ['Measurements pending']),
    ...(config.requestedDate ? [`Needed: ${config.requestedDate}`] : []),
  ];
}

function ItemPhoto({ line }: { line: FizaCartLine }) {
  // AI preview URLs may expire independently from a saved cart. Fall back to
  // the original merchant catalog photo without changing the order item.
  const [failed, setFailed] = useState(0);
  const candidates = Array.from(
    new Set(
      [
        line.display?.imageUrl,
        line.display?.uploadedItemImageUrl,
        line.display?.originalItemImageUrl,
      ].filter((source): source is string => Boolean(source))
    )
  );
  const src = candidates[failed] || '';
  const aiImage = Boolean(line.display?.aiDesignImageUrl);
  const uploadedImage = Boolean(line.display?.uploadedItemImageUrl);
  const isAICover = aiImage && src === line.display?.aiDesignImageUrl;
  const isUploadedCover = uploadedImage && src === line.display?.uploadedItemImageUrl;

  return (
    <div className="relative grid h-[122px] w-[104px] shrink-0 place-items-center overflow-hidden rounded-2xl bg-[#F4F1F5]">
      {src ? (
        <img
          key={src}
          src={src}
          alt={
            isAICover
              ? `AI design for ${line.item.name}`
              : isUploadedCover
                ? `Uploaded item reference for ${line.item.name}`
                : line.item.name
          }
          loading="lazy"
          onError={() => setFailed((state) => state + 1)}
          className="h-full w-full object-contain object-center"
        />
      ) : (
        <FaShoppingBag className="text-2xl text-[#A59BA7]" aria-label="No catalog image" />
      )}
      {(isAICover || isUploadedCover) && (
        <span className="absolute bottom-1 left-1 rounded-md bg-[#5F3055] px-1.5 py-1 text-[9px] font-extrabold text-white">
          {isAICover ? '✦ AI design' : 'Your photo'}
        </span>
      )}
    </div>
  );
}

export default function FizaCartSurface() {
  const {
    itemCount,
    items,
    merchantGroups,
    isOpen,
    closeCart,
    removeItem,
    removeItems,
    setQuantity,
    clearMerchant,
    clearCart,
    quickCheckout,
    closeQuickCheckout,
  } = useFizaCart();
  const [recoveryMessage, setRecoveryMessage] = useState('');
  const ownerAtMount = useRef(readFizaCheckoutOwner());
  const assertCurrentOwner = () => {
    if (!ownerAtMount.current || readFizaCheckoutOwner() !== ownerAtMount.current) {
      throw new Error('Fiza account changed. Reopen cart for the signed-in customer.');
    }
  };
  const [resumeOriginal, setResumeOriginal] = useState<{
    username: string;
    prepared: PreparedCustomerCheckout;
  } | null>(null);
  const [showOriginalReview, setShowOriginalReview] = useState(false);
  const [resumingPayment, setResumingPayment] = useState(false);
  const [cancellingRecovery, setCancellingRecovery] = useState('');
  const [checkingRecovery, setCheckingRecovery] = useState('');
  const [recoveryRevision, setRecoveryRevision] = useState(0);

  useEffect(() => {
    let active = true;
    void migrateVerifiedLegacyRecoveries(getCheckoutStatus).then((count) => {
      if (active && count > 0 && readFizaCheckoutOwner() === ownerAtMount.current) {
        setRecoveryRevision((v) => v + 1);
      }
    });

    return () => {
      active = false;
    };
  }, []);
  const [checkout, setCheckout] = useState<{
    keys: string[];
    mode: 'single' | 'all';
  } | null>(null);

  const startCheckout = (keys: string[], mode: 'single' | 'all') => {
    if (!keys.length) {
      return;
    }
    closeCart();
    setCheckout({ keys, mode });
  };
  // A completed old session must never block a new cart. Recheck only when
  // explicitly requested; never clear a paid/unknown session on an API error.
  const checkPreviousOrder = async (username: string) => {
    const old = readCheckoutRecovery(username);
    setResumeOriginal(null);
    setShowOriginalReview(false);

    if (!old?.checkoutSessionId) {
      if (old && isUnstartedCheckoutRecovery(old)) {
        clearCheckoutRecovery(username);
        setRecoveryRevision((value) => value + 1);
        setRecoveryMessage(
          'The earlier checkout never reached payment. You can start a new checkout.'
        );
      } else {
        setRecoveryMessage(
          'No recoverable order ID is stored. Contact support before making another payment.'
        );
      }

      return;
    }
    setCheckingRecovery(username);
    setRecoveryMessage('');
    try {
      const response = await recoverCustomerCheckout(username, old.checkoutSessionId);
      assertCurrentOwner();

      if (response.state === 'COMPLETED' && response.completed?.order_id) {
        // Remove only original purchased lines if the customer still has them.
        // Never discard unrelated additions to the cart.
        removeItems(old.itemLineIds);
        clearCheckoutRecovery(username);
        setRecoveryRevision((x) => x + 1);
        setRecoveryMessage(
          `Original Darzee order #${
            response.completed.boutique_order_id || response.completed.order_id
          } confirmed. No second payment needed.`
        );
      } else if (response.state === 'CANCELLED' || response.state === 'EXPIRED_VERIFIED_UNPAID') {
        clearCheckoutRecovery(username);
        setRecoveryRevision((n) => n + 1);
        setRecoveryMessage(
          'Previous checkout verified unpaid and closed. You can check out again.'
        );
      } else if (response.state === 'REVIEW_QUOTE' && response.prepared) {
        if (
          response.prepared.checkout_session_id !== old.checkoutSessionId ||
          response.prepared.status !== 'READY_TO_PAY'
        ) {
          throw new Error('Original quote does not match the saved checkout.');
        }
        assertCheckoutPriceReview(response.prepared, old.itemLineIds.length);
        setResumeOriginal({ username, prepared: response.prepared });
        setShowOriginalReview(true);
        setRecoveryMessage(
          'The previous checkout is only an unpaid quote. Review it and continue, or cancel freely.'
        );
      } else if (response.state === 'RESUME_ORIGINAL' && response.prepared) {
        assertOriginalRecoveryOffer(old, response.prepared);
        setResumeOriginal({ username, prepared: response.prepared });
        setShowOriginalReview(false);
        setRecoveryMessage(
          'The original provider payment is resumable. Continue the SAME session without creating another checkout.'
        );
      } else if (response.state === 'AUTHORIZATION_PENDING') {
        setRecoveryMessage(
          'Razorpay payment authorization is still pending. Please check again later; do not pay again.'
        );
      } else if (response.state === 'CAPTURED_NEEDS_SUPPORT') {
        setRecoveryMessage(
          'Razorpay captured a payment but the original checkout expired. Contact support for reconciliation; do not pay again.'
        );
      } else if (response.state === 'EXPIRED_OR_UNAVAILABLE') {
        setRecoveryMessage(
          'The original checkout expired. Verify all payment attempts with support before starting a new order.'
        );
      } else {
        setRecoveryMessage(
          'Original payment needs manual verification. Keep your payment reference; do not pay again.'
        );
      }
    } catch (error: any) {
      setRecoveryMessage(
        error?.message || 'Unable to verify the earlier checkout. Do not pay again.'
      );
    } finally {
      setCheckingRecovery('');
    }
  };

  // docs/fiza-leave-unfinished-checkout-v1.md: leave the UI, not provider payment.
  const leaveUnfinishedCheckout = (username: string) => {
    if (!setCheckoutRecoveryReminderHidden(username, true)) {
      setRecoveryMessage(
        'No saved checkout session found; verify payment status before paying again.'
      );

      return;
    }
    setResumeOriginal(null);
    setShowOriginalReview(false);
    setRecoveryMessage('');
    setRecoveryRevision((n) => n + 1);
    closeCart();
  };

  const showUnfinishedCheckout = (username: string) => {
    setCheckoutRecoveryReminderHidden(username, false);
    setRecoveryRevision((n) => n + 1);
    void checkPreviousOrder(username);
  };

  const cancelPreviousOrder = async (username: string) => {
    const previous = readCheckoutRecovery(username);

    if (!previous?.checkoutSessionId || cancellingRecovery) {
      return;
    }

    if (
      !window.confirm(
        'Cancel the previous checkout? Darzee will check the original payment first. Your cart will remain saved.'
      )
    ) {
      return;
    }
    setCancellingRecovery(username);
    setResumeOriginal(null);
    setRecoveryMessage('');
    try {
      const state = await cancelCustomerCheckout(username, previous.checkoutSessionId);
      assertCurrentOwner();

      if (state.state === 'CANCELLED' || state.state === 'EXPIRED_VERIFIED_UNPAID') {
        clearCheckoutRecovery(username);
        setRecoveryRevision((n) => n + 1);
        setRecoveryMessage(
          'Previous checkout safely cancelled. Your cart is unchanged and you can check out again.'
        );
      } else if (state.state === 'COMPLETED') {
        setRecoveryMessage(
          'The original order was already paid. Use Check previous order to restore its confirmation.'
        );
      } else {
        setRecoveryMessage(
          'The payment provider cannot confirm cancellation. You can leave without paying, ' +
            'but the original payment remains recoverable; review it before paying this business again.'
        );
      }
    } catch {
      setRecoveryMessage(
        'Payment provider could not verify cancellation. Original checkout preserved; retry status check later.'
      );
    } finally {
      setCancellingRecovery('');
    }
  };

  const resumePreviousPayment = async () => {
    const candidate = resumeOriginal;

    if (!candidate || !showOriginalReview || resumingPayment) {
      return;
    }
    const old = readCheckoutRecovery(candidate.username);

    if (!old) {
      setResumeOriginal(null);
      setRecoveryMessage(
        'The original checkout reference is missing. Do not start another payment.'
      );

      return;
    }
    setResumingPayment(true);
    setRecoveryMessage('');
    try {
      // Reconcile again immediately before opening Razorpay: a delayed capture
      // may have arrived since the previous status check.
      const fresh = await recoverCustomerCheckout(candidate.username, old.checkoutSessionId || '');
      assertCurrentOwner();

      if (fresh.state === 'COMPLETED' && fresh.completed?.order_id) {
        removeItems(old.itemLineIds);
        clearCheckoutRecovery(candidate.username);
        setResumeOriginal(null);
        setRecoveryRevision((n) => n + 1);
        setRecoveryMessage(
          `Original Darzee order #${
            fresh.completed.boutique_order_id || fresh.completed.order_id
          } confirmed; no new payment.`
        );

        return;
      }

      if (!fresh.prepared || !['RESUME_ORIGINAL', 'REVIEW_QUOTE'].includes(fresh.state)) {
        setResumeOriginal(null);
        setRecoveryMessage(
          'Payment status changed. Check previous order again; no new payment started.'
        );

        return;
      }

      if (fresh.state === 'RESUME_ORIGINAL') {
        assertOriginalRecoveryOffer(old, fresh.prepared);
      } else {
        if (
          fresh.prepared.checkout_session_id !== old.checkoutSessionId ||
          fresh.prepared.status !== 'READY_TO_PAY'
        ) {
          throw new Error('Saved unpaid checkout quote changed.');
        }
        assertCheckoutPriceReview(fresh.prepared, old.itemLineIds.length);
      }

      // The original server quote must remain the reviewed quote; a repriced
      // response requires a new customer review rather than automatic gateway open.
      if (!sameRecoveryQuote(candidate.prepared, fresh.prepared)) {
        setResumeOriginal({ username: candidate.username, prepared: fresh.prepared });
        setShowOriginalReview(true);
        setRecoveryMessage(
          'Original quote changed. Review the updated original checkout before payment.'
        );

        return;
      }
      const payable =
        fresh.state === 'REVIEW_QUOTE'
          ? await startCustomerCheckoutPayment(
              candidate.username,
              fresh.prepared.checkout_session_id
            )
          : fresh.prepared;
      assertCurrentOwner();
      assertPaymentInitializationMatchesQuote(fresh.prepared, payable);
      const result = await payMerchantCheckout(payable, candidate.username, {
        name: 'Fiza customer',
      });

      if (payable.provider === 'RAZORPAY' && !result.razorpayPaymentId) {
        throw new Error('Razorpay did not return the original payment reference.');
      }

      if (
        payable.provider === 'STRIPE' &&
        result.paymentIntentId !== payable.stripe?.payment_intent_id
      ) {
        throw new Error('Stripe returned a different payment intent.');
      }
      // Save the payment ID before confirming so refresh/network loss can recover
      // via the SAME session and gateway transaction.
      assertCurrentOwner();
      saveCheckoutRecovery(candidate.username, {
        ...old,
        paymentCompleted: true,
        razorpayPaymentId: result.razorpayPaymentId,
      });
      const confirmed = await confirmCustomerCheckout(
        candidate.username,
        payable.checkout_session_id,
        result.razorpayPaymentId
      );
      assertCurrentOwner();

      if (confirmed.status !== 'COMPLETED' || !confirmed.order_id) {
        throw new Error(
          'Payment may be captured but order confirmation is pending. Check previous order; do not pay again.'
        );
      }
      removeItems(old.itemLineIds);
      clearCheckoutRecovery(candidate.username);
      setResumeOriginal(null);
      setShowOriginalReview(false);
      setRecoveryRevision((n) => n + 1);
      setRecoveryMessage(
        `Original order #${
          confirmed.boutique_order_id || confirmed.order_id
        } confirmed. No additional checkout was created.`
      );
    } catch (error: any) {
      setResumeOriginal(null);
      setShowOriginalReview(false);
      setRecoveryMessage(
        (error?.message || 'Payment outcome is uncertain.') +
          ' Check previous order before attempting any further payment.'
      );
    } finally {
      setResumingPayment(false);
    }
  };
  void recoveryRevision;
  const orphanRecoveries = listCheckoutRecoveries().filter(
    (old) =>
      !isUnstartedCheckoutRecovery(old.recovery) &&
      !merchantGroups.some((group) => group.username === old.username)
  );
  const combined = combinedCartSubtotal(items);
  const readyGroups = merchantGroups.filter(
    (group) =>
      group.boutiqueId &&
      group.username &&
      group.items.every((item) => !item.display?.previewOnly) &&
      merchantSubtotal(group.items) !== null
  );
  const cartReady = readyGroups.length === merchantGroups.length && readyGroups.length > 0;

  // Keep cart mounted for the permanent header action, even when empty.

  return (
    <>
      {isOpen && !checkout && !quickCheckout && (
        <div className="fixed inset-0 z-[240] flex items-end justify-center bg-black/45 md:items-center md:p-6">
          <button
            type="button"
            className="absolute inset-0"
            onClick={closeCart}
            aria-label="Close cart"
          />
          <section className="relative z-10 flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[30px] bg-[#F8F9FB] shadow-[0_-18px_50px_rgba(28,20,31,0.22)] md:rounded-[30px]">
            <header className="flex items-center justify-between border-b border-[#E8E2EA] bg-white px-5 py-4">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#8C818F]">
                  Fiza shopping
                </p>
                <h3 className="mt-0.5 text-xl font-extrabold text-[#25223A]">Your cart</h3>
                <p className="mt-1 text-xs text-[#84798A]">
                  {itemCount} items · {merchantGroups.length} business
                  {merchantGroups.length === 1 ? '' : 'es'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeCart}
                className="grid h-11 w-11 place-items-center rounded-full bg-[#F5F1F6] text-[#5F3055]"
                aria-label="Close cart"
              >
                <FaTimes />
              </button>
            </header>

            <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
              {merchantGroups.length === 0 && (
                <div className="rounded-2xl border border-[#E8E2EA] bg-white p-5 text-sm text-[#756B78]">
                  Your cart is empty. Explore real products and services to add items.
                </div>
              )}
              {orphanRecoveries.map((old) =>
                old.recovery.reminderHidden ? (
                  <div
                    key={old.username}
                    className="rounded-xl border bg-white p-3 text-xs text-[#69556B]"
                  >
                    <p className="font-bold">Unfinished payment saved · @{old.username}</p>
                    <p className="mt-1">
                      You left without paying. This does not cancel the provider payment.
                    </p>
                    <button
                      type="button"
                      disabled={checkingRecovery === old.username}
                      onClick={() => showUnfinishedCheckout(old.username)}
                      className="mt-2 rounded-lg border px-3 py-2 font-bold disabled:opacity-50"
                    >
                      Review original payment
                    </button>
                  </div>
                ) : (
                  <div
                    key={old.username}
                    className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900"
                  >
                    <p className="font-extrabold">Previous checkout · @{old.username}</p>
                    <p className="mt-1">
                      Verify the previous order before starting another payment. Your cart can stay
                      empty.
                    </p>
                    <button
                      type="button"
                      disabled={checkingRecovery === old.username}
                      onClick={() => void checkPreviousOrder(old.username)}
                      className="mt-2 rounded-lg border border-amber-300 bg-white px-3 py-2 font-bold"
                    >
                      {checkingRecovery === old.username
                        ? 'Checking old order…'
                        : 'Check previous order'}
                    </button>
                    <button
                      type="button"
                      disabled={cancellingRecovery === old.username}
                      onClick={() => void cancelPreviousOrder(old.username)}
                      className="ml-2 mt-2 rounded-lg border border-amber-300 bg-white px-3 py-2 font-bold disabled:opacity-50"
                    >
                      {cancellingRecovery === old.username
                        ? 'Verifying cancellation…'
                        : 'Cancel previous checkout'}
                    </button>
                    <button
                      type="button"
                      disabled={
                        checkingRecovery === old.username || cancellingRecovery === old.username
                      }
                      onClick={() => leaveUnfinishedCheckout(old.username)}
                      className="ml-2 mt-2 rounded-lg border border-amber-300 px-3 py-2 font-bold disabled:opacity-50"
                    >
                      Leave without paying
                    </button>
                    <p className="mt-2 text-[11px]">
                      The original payment is not cancelled. Its recovery reference remains saved.
                    </p>
                    {resumeOriginal?.username === old.username && (
                      <div className="mt-3 rounded-xl border border-[#D6C9DA] bg-white p-3">
                        {!showOriginalReview ? (
                          <button
                            type="button"
                            onClick={() => setShowOriginalReview(true)}
                            className="rounded-lg bg-[#5F3055] px-3 py-2 font-bold text-white"
                          >
                            Review saved order &amp; final amount
                          </button>
                        ) : (
                          <OriginalCheckoutReview
                            prepared={resumeOriginal.prepared}
                            resuming={resumingPayment}
                            onPay={() => void resumePreviousPayment()}
                            onBack={() => setShowOriginalReview(false)}
                          />
                        )}
                      </div>
                    )}
                  </div>
                )
              )}
              {merchantGroups.map((group) => {
                const subtotal = merchantSubtotal(group.items);
                // Refresh notice after a confirmed recovery clears the stored session.
                const previous = readCheckoutRecovery(group.username);
                const oldCheckout =
                  previous && !isUnstartedCheckoutRecovery(previous) ? previous : null;

                return (
                  <article
                    key={group.key}
                    className="overflow-hidden rounded-[24px] border border-[#E8E2EA] bg-white"
                  >
                    <div className="flex items-center justify-between gap-3 border-b border-[#F0ECF2] px-4 py-3">
                      <div className="min-w-0">
                        <span className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#8C818F]">
                          Business
                        </span>
                        <strong className="block truncate text-sm text-[#25223A]">
                          @{group.username || 'Business'}
                        </strong>
                      </div>
                      <button
                        type="button"
                        onClick={() => clearMerchant(group.key)}
                        className="text-xs font-bold text-[#8A526F]"
                      >
                        Remove business
                      </button>
                    </div>

                    <div className="divide-y divide-[#F0ECF2]">
                      {group.items.map((line) => {
                        const amount = cartLinePrice(line);
                        const currency = line.display?.currency || '';
                        const chips = configurationChips(line);

                        return (
                          <div key={line.lineId} className="p-4">
                            <div className="flex items-start gap-3">
                              <ItemPhoto line={line} />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-1">
                                  <strong className="text-sm leading-5 text-[#25223A]">
                                    {line.item.name}
                                  </strong>
                                  <button
                                    type="button"
                                    onClick={() => removeItem(line.lineId)}
                                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#FAF4F6] text-[#8A526F]"
                                    aria-label={`Remove ${line.item.name}`}
                                  >
                                    <FaTrash size={12} />
                                  </button>
                                </div>
                                <p className="mt-1 text-[11px] capitalize text-[#8B8190]">
                                  {line.item.type}
                                </p>
                                {line.display?.aiDesignImageUrl && (
                                  <p className="mt-1 text-[11px] font-semibold text-[#704267]">
                                    ✦ Your AI-created design ·{' '}
                                    {line.serviceImageSources?.some(
                                      (source) => source.type === 'AI_VERSION'
                                    )
                                      ? 'Order reference'
                                      : 'Preview only'}
                                  </p>
                                )}
                                {line.display?.uploadedItemImageUrl && (
                                  <div className="mt-2 flex items-center gap-2">
                                    {line.display.aiDesignImageUrl && (
                                      <img
                                        src={line.display.uploadedItemImageUrl}
                                        alt={`Uploaded reference for ${line.item.name}`}
                                        className="h-12 w-12 shrink-0 rounded-lg border border-[#E8E1E9] object-contain"
                                      />
                                    )}
                                    <p className="text-[11px] font-semibold text-[#704267]">
                                      Your uploaded item image · Preview only
                                    </p>
                                  </div>
                                )}
                                <div className="mt-2 text-base font-extrabold text-[#29213B]">
                                  {amount !== null
                                    ? displayMoney(amount, currency)
                                    : 'Price needs confirmation'}
                                </div>
                                {amount !== null && line.quantity > 1 && (
                                  <div className="text-[11px] text-[#887E8D]">
                                    {displayMoney(line.display!.unitPrice, currency)} each
                                  </div>
                                )}
                                {amount !== null && (
                                  <p className="mt-1 text-[11px] text-[#887E8D]">
                                    Taxes: confirmed by Darzee at checkout
                                  </p>
                                )}
                                {line.item.type === 'service' &&
                                  Boolean(line.display?.optionPriceDetails?.length) && (
                                    <details className="mt-2 rounded-xl border border-[#E9E1E9] p-2.5">
                                      <summary className="cursor-pointer text-xs font-bold text-[#5F3055]">
                                        View selected option prices
                                      </summary>
                                      <div className="mt-2 space-y-1.5">
                                        <div className="flex justify-between gap-2 text-xs text-[#736879]">
                                          <span>Base service</span>
                                          <span>
                                            {displayMoney(line.display!.basePrice, currency)}
                                          </span>
                                        </div>
                                        {line.display!.optionPriceDetails!.map((detail, index) => (
                                          <div
                                            key={index}
                                            className="flex justify-between gap-2 text-xs"
                                          >
                                            <span className="text-[#716775]">{detail.label}</span>
                                            <span className="shrink-0 font-bold text-[#5F3055]">
                                              {detail.price > 0 ? '+' : '−'}
                                              {displayMoney(Math.abs(detail.price), currency)}
                                            </span>
                                          </div>
                                        ))}
                                        <div className="flex justify-between gap-2 border-t border-[#E9E1E9] pt-1.5 text-xs font-bold">
                                          <span>Estimated unit price</span>
                                          <span>
                                            {displayMoney(line.display!.unitPrice, currency)}
                                          </span>
                                        </div>
                                        <p className="text-[10px] text-[#887D8C]">
                                          Estimates only; final price and taxes confirmed by Darzee.
                                        </p>
                                      </div>
                                    </details>
                                  )}
                                {chips.length > 0 && (
                                  <div className="mt-2 flex flex-wrap gap-1">
                                    {chips.map((chip, i) => (
                                      <span
                                        key={i}
                                        className="rounded-full bg-[#F4F1F7] px-2 py-1 text-[10px] font-medium text-[#6F6572]"
                                      >
                                        {chip}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="mt-3 flex items-center justify-end gap-3">
                              <span className="text-xs text-[#84798B]">
                                Quantity{line.display?.unit ? ` (${line.display.unit})` : ''}
                              </span>
                              <div className="flex items-center rounded-full border border-[#DDD5E0]">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setQuantity(
                                      line.lineId,
                                      Math.max(
                                        10 ** -exactProductPrecision(line),
                                        Number(
                                          (line.quantity - 1).toFixed(exactProductPrecision(line))
                                        )
                                      )
                                    )
                                  }
                                  className="h-9 w-9 font-bold text-[#5F3055]"
                                  aria-label="Decrease quantity"
                                >
                                  −
                                </button>
                                <span className="min-w-8 text-center text-sm font-bold">
                                  {line.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setQuantity(
                                      line.lineId,
                                      Number(
                                        (line.quantity + 1).toFixed(exactProductPrecision(line))
                                      )
                                    )
                                  }
                                  className="h-9 w-9 font-bold text-[#5F3055]"
                                  aria-label="Increase quantity"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="border-t border-[#F0ECF2] bg-[#FCFBFD] px-4 py-3">
                      <div className="mb-3 flex justify-between text-sm">
                        <span className="text-[#756B78]">Estimated subtotal</span>
                        <strong className="text-[#25223A]">
                          {subtotal
                            ? displayMoney(subtotal.amount, subtotal.currency)
                            : 'To be confirmed'}
                        </strong>
                      </div>
                      <button
                        type="button"
                        disabled={
                          !group.username ||
                          !group.boutiqueId ||
                          !subtotal ||
                          group.items.some((item) => item.display?.previewOnly)
                        }
                        onClick={() => startCheckout([group.key], 'single')}
                        className="w-full rounded-2xl bg-[#5B5FEC] py-3 text-sm font-extrabold text-white disabled:bg-[#ECE8EF] disabled:text-[#958B9A]"
                      >
                        Checkout this business
                      </button>
                      {oldCheckout &&
                        (oldCheckout.reminderHidden ? (
                          <div className="mt-3 rounded-xl border bg-white p-3 text-xs text-[#69556B]">
                            <p className="font-bold">Unfinished payment saved for this business</p>
                            <p className="mt-1">
                              Payment cancellation was not confirmed. Check the original before
                              paying again.
                            </p>
                            <button
                              type="button"
                              disabled={checkingRecovery === group.username}
                              onClick={() => showUnfinishedCheckout(group.username)}
                              className="mt-2 rounded-lg border px-3 py-2 font-bold disabled:opacity-50"
                            >
                              Review original payment
                            </button>
                          </div>
                        ) : (
                          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                            <p className="font-bold">Previous checkout needs a status check</p>
                            <p className="mt-1">
                              Your current cart is saved. We will check the old order without
                              charging again.
                            </p>
                            <button
                              type="button"
                              disabled={checkingRecovery === group.username}
                              onClick={() => void checkPreviousOrder(group.username)}
                              className="mt-2 rounded-lg border border-amber-300 bg-white px-3 py-2 font-bold disabled:opacity-50"
                            >
                              {checkingRecovery === group.username
                                ? 'Checking old order…'
                                : 'Check previous order'}
                            </button>
                            <button
                              type="button"
                              disabled={cancellingRecovery === group.username}
                              onClick={() => void cancelPreviousOrder(group.username)}
                              className="ml-2 mt-2 rounded-lg border border-amber-300 bg-white px-3 py-2 font-bold disabled:opacity-50"
                            >
                              {cancellingRecovery === group.username
                                ? 'Verifying cancellation…'
                                : 'Cancel previous checkout'}
                            </button>
                            <button
                              type="button"
                              disabled={
                                checkingRecovery === group.username ||
                                cancellingRecovery === group.username
                              }
                              onClick={() => leaveUnfinishedCheckout(group.username)}
                              className="ml-2 mt-2 rounded-lg border border-amber-300 px-3 py-2 font-bold disabled:opacity-50"
                            >
                              Leave without paying
                            </button>
                            <p className="mt-2 text-[11px]">
                              Leaving does not cancel the provider payment. Its reference remains
                              saved.
                            </p>
                            {resumeOriginal?.username === group.username && (
                              <div className="mt-3 rounded-xl border border-[#D6C9DA] bg-white p-3">
                                {!showOriginalReview ? (
                                  <button
                                    type="button"
                                    onClick={() => setShowOriginalReview(true)}
                                    className="rounded-lg bg-[#5F3055] px-3 py-2 font-bold text-white"
                                  >
                                    Review saved order &amp; final amount
                                  </button>
                                ) : (
                                  <OriginalCheckoutReview
                                    prepared={resumeOriginal.prepared}
                                    resuming={resumingPayment}
                                    onPay={() => void resumePreviousPayment()}
                                    onBack={() => setShowOriginalReview(false)}
                                  />
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                    </div>
                  </article>
                );
              })}
            </div>

            {recoveryMessage && (
              <p
                role="status"
                className="mx-4 mb-2 rounded-xl bg-[#F5F0F7] p-3 text-xs text-[#5F3055]"
              >
                {recoveryMessage}
              </p>
            )}
            <footer className="border-t border-[#E8E2EA] bg-white px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3">
              <div className="mb-3 flex justify-between text-sm">
                <span className="text-[#756B78]">Estimated cart subtotal</span>
                <strong className="text-base text-[#25223A]">
                  {combined
                    ? displayMoney(combined.amount, combined.currency)
                    : 'Calculated per business'}
                </strong>
              </div>
              <button
                type="button"
                disabled={!cartReady}
                onClick={() =>
                  startCheckout(
                    merchantGroups.map((group) => group.key),
                    'all'
                  )
                }
                className="w-full rounded-2xl bg-[#5F3055] py-3.5 text-sm font-extrabold text-white disabled:bg-[#E9E5EC] disabled:text-[#8B838E]"
              >
                {merchantGroups.length > 1
                  ? `Checkout all · ${merchantGroups.length} businesses`
                  : 'Checkout securely'}
              </button>
              <p className="mt-2 text-center text-[11px] text-[#817488]">
                Estimates only · Final taxes/shipping confirmed by Darzee · Separate payments
              </p>
              <div className="mt-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={closeCart}
                  className="text-xs font-bold text-[#5F3055]"
                >
                  Continue browsing
                </button>
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs font-bold text-[#8A526F]"
                >
                  Clear cart
                </button>
              </div>
            </footer>
          </section>
        </div>
      )}
      {checkout && (
        <FizaMerchantCheckout
          keys={checkout.keys}
          mode={checkout.mode}
          onClose={() => setCheckout(null)}
        />
      )}
      {quickCheckout && !checkout && (
        <FizaMerchantCheckout
          keys={[]}
          mode="single"
          quickItems={quickCheckout}
          onClose={closeQuickCheckout}
        />
      )}
    </>
  );
}
