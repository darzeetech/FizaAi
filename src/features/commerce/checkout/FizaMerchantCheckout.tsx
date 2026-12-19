import { useEffect, useRef, useState } from 'react';
import { FaArrowLeft, FaCheckCircle, FaLock, FaShoppingBag } from 'react-icons/fa';

import { useFizaCart, type FizaCartLine, type FizaCartViewGroup } from '../cart/FizaCartContext';
import { cartLinePrice, displayMoney, merchantSubtotal } from '../cart/cartPricing';
import { exactProductPrecision } from '../cart/createFizaCartDraft';
import { validateCurrentProductPrices } from './productPricePreflight';
import { normalizedBusinessCurrency } from '../pricing/businessCurrency';
import {
  confirmCustomerCheckout,
  createDeliveryAddress,
  ensureMerchantCustomer,
  getCheckoutCapabilities,
  isOnlineOrderingPaused,
  getCheckoutStatus,
  cancelCustomerCheckout,
  loadDeliveryAddresses,
  loadVerifiedMerchantAccount,
  prepareCustomerCheckout,
  startCustomerCheckoutPayment,
  readFizaCustomerToken,
  type CustomerCheckoutCapabilities,
  type PreparedCustomerCheckout,
  type CompletedCustomerCheckout,
} from './customerCheckoutApi';
import {
  clearCheckoutRecovery,
  createCheckoutIdempotencyKey,
  readCheckoutRecovery,
  isUnstartedCheckoutRecovery,
  saveCheckoutRecovery,
} from './checkoutRecovery';
import { payMerchantCheckout } from './paymentGateways';
import { readFizaCheckoutOwner } from './checkoutOwner';
import { assertCheckoutPriceReview } from './checkoutPriceReview';
import { assertPaymentInitializationMatchesQuote } from './checkoutPaymentStart';
import PublicCommerceReviews from '../reviews/PublicCommerceReviews';
import BusinessPolicies from '../../../pages/Fizaai/singlePortfolio/BusinessPolicies';

type Props = {
  keys: string[];
  mode: 'single' | 'all';
  quickItems?: FizaCartLine[];
  onClose: () => void;
};

type MerchantState = {
  status: 'pending' | 'processing' | 'placed' | 'skipped';
  orderId?: string | number;
  receipt?: CompletedCustomerCheckout;
};

type Address = {
  id: number;
  label?: string;
  line1: string;
  city?: string;
  state?: string;
  pincode?: string;
};

function userName() {
  try {
    const raw = window.localStorage.getItem('userDetails');
    const user = raw ? JSON.parse(raw) : {};
    // Fiza stores the verified consumer profile under userDetails.user,
    // whereas some legacy login flows store it flat or under data.
    const person = user?.user || user?.data?.user || user?.data || user;
    const fullName = String(person?.name || person?.full_name || '').trim();
    const parts = fullName.split(/\s+/).filter(Boolean);

    return {
      firstName: String(person?.first_name || person?.firstName || parts[0] || '').trim(),
      lastName: String(
        person?.last_name || person?.lastName || parts.slice(1).join(' ') || ''
      ).trim(),
      email: String(person?.email || '').trim(),
    };
  } catch {
    return { firstName: '', lastName: '', email: '' };
  }
}

/** V1: one checkout session and one connected payment gateway per merchant. */
export default function FizaMerchantCheckout({ keys, mode, quickItems, onClose }: Props) {
  const { merchantGroups, removeItems, openCart, itemCount } = useFizaCart();
  // Freeze the checkout queue: an unrelated cart update must not change the
  // items being prepared while a gateway payment may already be in flight.
  const [queue] = useState<FizaCartViewGroup[]>(() =>
    quickItems?.length
      ? [
          {
            key: quickItems[0].merchant.boutiqueId
              ? `boutique:${quickItems[0].merchant.boutiqueId}`
              : `username:${quickItems[0].merchant.username}`,
            boutiqueId: quickItems[0].merchant.boutiqueId,
            portfolioId: quickItems[0].merchant.portfolioId,
            username: quickItems[0].merchant.username,
            items: [...quickItems],
          },
        ]
      : keys
          .map((key) => merchantGroups.find((group) => group.key === key))
          .filter((group): group is FizaCartViewGroup => Boolean(group))
          .map((group) => ({ ...group, items: [...group.items] }))
  );
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Record<string, MerchantState>>({});
  const [capabilities, setCapabilities] = useState<CustomerCheckoutCapabilities | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [phase, setPhase] = useState('');
  const [provider, setProvider] = useState<'RAZORPAY' | 'STRIPE' | 'PAY_LATER'>('RAZORPAY');
  const [fulfillment, setFulfillment] = useState<'delivery' | 'pickup'>('pickup');
  const [addressId, setAddressId] = useState<number | null>(null);
  const [newAddress, setNewAddress] = useState(false);
  const [address, setAddress] = useState({
    label: 'Home',
    line1: '',
    line2: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [customer, setCustomer] = useState(userName);
  const nameEditedRef = useRef({ firstName: false, lastName: false, email: false });
  const checkoutOwnerAtMount = useRef(readFizaCheckoutOwner());
  const assertSameCheckoutOwner = () => {
    if (!checkoutOwnerAtMount.current || readFizaCheckoutOwner() !== checkoutOwnerAtMount.current) {
      throw new Error('Fiza account changed. Open checkout again for the signed-in customer.');
    }
  };
  const [review, setReview] = useState<PreparedCustomerCheckout | null>(null);

  const active = queue[index] || null;
  const finished = !active;
  const hasMeasuredProducts = Boolean(
    active?.items.some((item) => exactProductPrecision(item) > 0)
  );
  const estimated = active ? merchantSubtotal(active.items) : null;
  const result = active ? results[active.key] : undefined;
  const hasToken = Boolean(readFizaCustomerToken());
  const countPlaced = Object.values(results).filter((value) => value.status === 'placed').length;
  const onlineOrderingPaused = isOnlineOrderingPaused(capabilities);
  const savedRecovery = active ? readCheckoutRecovery(active.username) : null;
  const canCheckPreviousOrder = Boolean(
    savedRecovery && !isUnstartedCheckoutRecovery(savedRecovery)
  );
  const providers = (capabilities?.providers || []).filter(
    (value): value is 'RAZORPAY' | 'STRIPE' | 'PAY_LATER' =>
      ['RAZORPAY', 'STRIPE', 'PAY_LATER'].includes(value) &&
      (!hasMeasuredProducts || value !== 'PAY_LATER')
  );

  useEffect(() => {
    if (!active || !hasToken || result?.status === 'placed') {
      return;
    }
    let valid = true;
    setCapabilities(null);
    setAddresses([]);
    setReview(null);
    setError('');
    setLoading(true);
    Promise.all([
      getCheckoutCapabilities(active.username),
      loadDeliveryAddresses(active.username).catch(() => []),
      loadVerifiedMerchantAccount(active.username).catch(() => null),
    ])
      .then(([cap, list, verifiedAccount]) => {
        const person = verifiedAccount?.customer;
        // OTP may finish after this component first mounts. Re-read the
        // signed-in profile before the merchant fallback, without overriding edits.
        const refreshed = userName();
        setCustomer((current) => ({
          firstName: nameEditedRef.current.firstName
            ? current.firstName
            : current.firstName || refreshed.firstName,
          lastName: nameEditedRef.current.lastName
            ? current.lastName
            : current.lastName || refreshed.lastName,
          email: nameEditedRef.current.email ? current.email : current.email || refreshed.email,
        }));

        if (person) {
          const parts = String(person.customer_name || '')
            .trim()
            .split(/\s+/)
            .filter(Boolean);
          setCustomer((current) => ({
            firstName: nameEditedRef.current.firstName
              ? current.firstName
              : current.firstName || parts[0] || '',
            lastName: nameEditedRef.current.lastName
              ? current.lastName
              : current.lastName || parts.slice(1).join(' ') || '',
            email: nameEditedRef.current.email
              ? current.email
              : current.email || person.email || '',
          }));
        }

        if (!valid) {
          return;
        }
        setCapabilities(cap);
        const options = Array.isArray(cap?.providers) ? cap.providers : [];
        const defaultProvider = hasMeasuredProducts
          ? options.find((option) => option !== 'PAY_LATER')
          : cap.default_provider || options[0];

        if (defaultProvider && ['RAZORPAY', 'STRIPE', 'PAY_LATER'].includes(defaultProvider)) {
          setProvider(defaultProvider);
        }
        const addressesFound = Array.isArray(list) ? list : [];
        setAddresses(addressesFound);
        const preferred = addressesFound.find((a) => (a as any).is_default) || addressesFound[0];
        setAddressId(preferred?.id ? Number(preferred.id) : null);
      })
      .catch((reason: any) => {
        if (valid) {
          setError(reason?.message || 'Unable to load this business checkout.');
        }
      })
      .finally(() => {
        if (valid) {
          setLoading(false);
        }
      });

    return () => {
      valid = false;
    };
  }, [active?.key, active?.username, hasToken]);

  const advance = () => {
    setIndex((current) => current + 1);
    setError('');
    setPhase('');
    setReview(null);
    setNewAddress(false);
    setFulfillment('pickup');
  };

  /** Never erase an unresolved checkout merely because the browser closed. */
  const cancelOrLeave = async () => {
    if (!active || working) {
      return;
    }
    const pending = readCheckoutRecovery(active.username);

    if (!pending?.checkoutSessionId) {
      onClose();

      return;
    }
    setWorking(true);
    setPhase('Verifying original payment before cancellation');
    try {
      const response = await cancelCustomerCheckout(active.username, pending.checkoutSessionId);

      if (response.state === 'CANCELLED' || response.state === 'EXPIRED_VERIFIED_UNPAID') {
        clearCheckoutRecovery(active.username);
        setReview(null);
        onClose();
      } else {
        onClose();
        openCart();
      }
    } catch {
      onClose();
      openCart();
    } finally {
      setWorking(false);
    }
  };

  const recordPlaced = (response: CompletedCustomerCheckout) => {
    if (!active) {
      return;
    }

    if (String(response?.status).toUpperCase() !== 'COMPLETED' || !response.order_id) {
      throw new Error(
        'Payment may be received but Darzee has not confirmed the order. Use Retry order sync.'
      );
    }
    setResults((current) => ({
      ...current,
      [active.key]: {
        status: 'placed',
        orderId: response.boutique_order_id || response.order_id,
        receipt: response,
      },
    }));

    // Only remove this checkout's purchased lines, not newly added items or
    // another business's cart.
    if (!quickItems?.length) {
      removeItems(active.items.map((item) => item.lineId));
    }
    clearCheckoutRecovery(active.username);
    setReview(null);
    setPhase('Order placed in Darzee');
    setError('');
  };

  const placeMerchantOrder = async () => {
    if (!active || working) {
      return;
    }
    try {
      assertSameCheckoutOwner();
    } catch (error: any) {
      setError(error?.message || 'Sign in again to continue checkout.');

      return;
    }

    if (active.items.some((item) => item.display?.previewOnly)) {
      setError('Preview catalog items cannot be purchased. Open the real merchant catalog.');

      return;
    }

    if (!hasToken) {
      setError('Sign in to Fiza and verify your phone before checkout.');

      return;
    }

    if (
      hasMeasuredProducts &&
      (fulfillment !== 'pickup' || active.items.some((item) => exactProductPrecision(item) === 0))
    ) {
      setError('Please check out measured products separately using pickup.');

      return;
    }

    if (!capabilities || !providers.includes(provider)) {
      setError('This business does not have that online payment method enabled.');

      return;
    }

    if (!customer.firstName.trim()) {
      setError('Enter your first name to continue.');

      return;
    }

    if (fulfillment === 'delivery' && !addressId && !newAddress) {
      setError('Select or add a delivery address first.');

      return;
    }

    if (
      newAddress &&
      fulfillment === 'delivery' &&
      (!address.line1.trim() || !address.pincode.trim())
    ) {
      setError('Enter a delivery address and pincode.');

      return;
    }

    setWorking(true);
    setError('');
    setResults((current) => ({ ...current, [active.key]: { status: 'processing' } }));
    const username = active.username;
    const lineIds = active.items.map((item) => item.lineId);
    try {
      const remembered = readCheckoutRecovery(username);
      // A browser-only key with no server session or payment evidence can be
      // retired. A potentially paid/unknown checkout must still be recovered.
      const abandoned = remembered && isUnstartedCheckoutRecovery(remembered);

      if (abandoned) {
        clearCheckoutRecovery(username);
      }
      const existing = abandoned ? null : remembered;
      const sameCart = !existing || existing.itemLineIds.join('|') === lineIds.join('|');

      if (existing?.checkoutSessionId) {
        setPhase('Checking previous checkout');
        const state = await getCheckoutStatus(username, existing.checkoutSessionId);
        assertSameCheckoutOwner();

        if (String(state.status).toUpperCase() === 'COMPLETED') {
          if (sameCart) {
            recordPlaced(state);

            return;
          }
          // Old confirmed order must not wipe the new cart or force its old
          // line IDs onto this order. We only retire the stale recovery pointer.
          clearCheckoutRecovery(username);
        } else if (['CANCELLED', 'EXPIRED'].includes(String(state.status).toUpperCase())) {
          throw new Error(
            'Previous checkout ended. Open Cart → Check previous order to verify its payment and clear the reference.'
          );
        } else if (!sameCart) {
          throw new Error(
            'A previous checkout is unresolved. Open Cart → Check previous order. Your new items are saved; do not pay again until it is verified.'
          );
        } else if (existing.paymentCompleted) {
          setPhase('Retrying Darzee order confirmation — no new payment');
          const done = await confirmCustomerCheckout(
            username,
            existing.checkoutSessionId,
            existing.razorpayPaymentId
          );
          assertSameCheckoutOwner();
          recordPlaced(done);

          return;
        }

        if (sameCart && !review) {
          throw new Error(
            'A previous payment session exists. Open Cart → Check previous order before paying again.'
          );
        }

        if (sameCart && ['FAILED', 'EXPIRED'].includes(String(state.status).toUpperCase())) {
          throw new Error(
            'Previous checkout expired or failed. Do not pay again; ask support to verify its status.'
          );
        }
      }

      if (existing && !sameCart && !existing.checkoutSessionId) {
        throw new Error(
          'Previous checkout has no confirmed session reference. Open Cart for recovery help before a new payment.'
        );
      }

      // docs/fiza-online-order-credit-availability-20261214.md: recovery runs first.
      if (isOnlineOrderingPaused(capabilities)) {
        console.info('DARZEE_FIZA_NEW_CHECKOUT_RESTRICTED');
        throw new Error('This business is temporarily not accepting new online orders.');
      }

      // docs/fiza-variant-checkout-preflight-20261124.md: validate only a fresh quote,
      // after resolving any previous payment, before saving a new recovery pointer.
      if (!review) {
        setPhase('Checking current product prices with Darzee');
        await validateCurrentProductPrices(username, active.items);
        assertSameCheckoutOwner();

        // docs/fiza-online-customer-resolution-20261216.md: one verified
        // merchant customer per active checkout, including pickup and exact items.
        setPhase('Preparing your account with this business');
        try {
          await ensureMerchantCustomer(username, {
            first_name: customer.firstName.trim(),
            last_name: customer.lastName.trim(),
            email: customer.email.trim(),
          });
        } catch (reason) {
          // Do not log contact details, tokens or provider data.
          // eslint-disable-next-line no-console
          console.warn('DARZEE_FIZA_ONLINE_CUSTOMER_ENSURE_FAILED');
          throw reason;
        }
        assertSameCheckoutOwner();
      }

      const recovery = (existing && sameCart ? existing : null) || {
        owner: checkoutOwnerAtMount.current || undefined,
        idempotencyKey: createCheckoutIdempotencyKey(),
        itemLineIds: lineIds,
        createdAt: Date.now(),
      };
      saveCheckoutRecovery(username, recovery);

      let selectedAddress = fulfillment === 'delivery' ? addressId : null;

      if (fulfillment === 'delivery' && newAddress) {
        setPhase('Saving your address');
        const saved = await createDeliveryAddress(username, {
          label: address.label || 'Home',
          contact_name: `${customer.firstName} ${customer.lastName}`.trim(),
          line1: address.line1,
          line2: address.line2,
          city: address.city,
          state: address.state,
          pincode: address.pincode,
          source: 'THIS_TAILOR',
          added_by: 'FIZA',
          is_default: false,
        });
        assertSameCheckoutOwner();

        if (!saved?.id) {
          throw new Error('Unable to save your delivery address.');
        }
        selectedAddress = Number(saved.id);
        setAddressId(selectedAddress);
        setNewAddress(false);
      }

      setPhase('Checking prices, stock and shipping with Darzee');
      const prepared =
        review ||
        (await prepareCustomerCheckout({
          username,
          idempotencyKey: recovery.idempotencyKey,
          provider,
          fulfillment,
          addressId: selectedAddress,
          customer: {
            first_name: customer.firstName.trim(),
            last_name: customer.lastName.trim(),
            email: customer.email.trim(),
          },
          items: active.items,
        }));
      assertSameCheckoutOwner();

      if (!prepared?.checkout_session_id) {
        throw new Error('Darzee did not create a checkout session.');
      }

      if (prepared.provider !== provider) {
        throw new Error(
          'Darzee returned a different payment provider. Checkout was stopped before payment.'
        );
      }
      const checkoutCurrency = normalizedBusinessCurrency(prepared.currency);
      const expectedCurrency = normalizedBusinessCurrency(capabilities.currency);

      if (
        !checkoutCurrency ||
        checkoutCurrency !== expectedCurrency ||
        !estimated ||
        checkoutCurrency !== normalizedBusinessCurrency(estimated.currency)
      ) {
        throw new Error(
          'Business currency changed or is unavailable. Checkout stopped to prevent charging in the wrong currency.'
        );
      }
      // Verify amounts/line tax sums before showing the final review or
      // opening a merchant payment widget. The browser cannot change amounts.
      assertCheckoutPriceReview(prepared, active.items.length);
      saveCheckoutRecovery(username, {
        ...recovery,
        checkoutSessionId: prepared.checkout_session_id,
      });

      if (String(prepared.status).toUpperCase() === 'COMPLETED') {
        const existingOrder = await getCheckoutStatus(username, prepared.checkout_session_id);
        assertSameCheckoutOwner();
        recordPlaced(existingOrder);

        return;
      }

      // Never open a gateway immediately after preparing the payment amount.
      // Show all server-calculated line taxes and the final amount for review.
      if (!review) {
        setReview(prepared);
        setPhase('Review final item prices, taxes and shipping before payment');

        return;
      }

      if (provider === 'PAY_LATER') {
        if (!capabilities.pay_later_available) {
          throw new Error('Pay Later is disabled for this business.');
        }
        assertSameCheckoutOwner();
        const done = await confirmCustomerCheckout(username, prepared.checkout_session_id);
        assertSameCheckoutOwner();
        recordPlaced(done);

        return;
      }
      // The first click created only a server-priced quote and reservation.
      // The second click explicitly creates the gateway order/intent.
      setPhase('Starting payment for reviewed quote');
      const payable =
        prepared.status === 'READY_TO_PAY'
          ? await startCustomerCheckoutPayment(username, prepared.checkout_session_id)
          : prepared;
      assertSameCheckoutOwner();
      assertPaymentInitializationMatchesQuote(prepared, payable);
      setPhase('Waiting for secure merchant payment');
      const paid = await payMerchantCheckout(payable, active.username, {
        name: `${customer.firstName} ${customer.lastName}`.trim(),
        email: customer.email,
      });
      assertSameCheckoutOwner();
      saveCheckoutRecovery(username, {
        ...recovery,
        checkoutSessionId: payable.checkout_session_id,
        paymentCompleted: true,
        razorpayPaymentId: paid.razorpayPaymentId,
      });
      setPhase('Payment submitted; confirming your Darzee order');
      const finishedOrder = await confirmCustomerCheckout(
        username,
        payable.checkout_session_id,
        paid.razorpayPaymentId
      );
      assertSameCheckoutOwner();
      recordPlaced(finishedOrder);
    } catch (reason: any) {
      // A's async response must never change B's cart/recovery after account switch.
      if (readFizaCheckoutOwner() !== checkoutOwnerAtMount.current) {
        return;
      }

      if (
        reason?.message === 'Payment was cancelled. Your cart is unchanged.' &&
        active?.username
      ) {
        const pending = readCheckoutRecovery(active.username);

        if (pending?.checkoutSessionId) {
          try {
            const status = await cancelCustomerCheckout(active.username, pending.checkoutSessionId);
            assertSameCheckoutOwner();

            if (status.state === 'CANCELLED' || status.state === 'EXPIRED_VERIFIED_UNPAID') {
              clearCheckoutRecovery(active.username);
              setReview(null);
              setPhase('');
              setError('Checkout cancelled safely. Your cart is saved.');

              return;
            }
            setReview(null);
            setError(
              'Payment window closed but the original session may still settle. Open Cart → Check previous order.'
            );

            return;
          } catch {
            setReview(null);
            setError(
              'Payment window closed. Cancellation could not be verified; use Check previous order.'
            );

            return;
          }
        }
      }
      setError(reason?.message || 'Could not complete checkout. Your items remain in the cart.');
      setResults((current) => ({
        ...current,
        [active.key]: { status: 'pending' },
      }));
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[350] flex flex-col bg-[#F8F9FB] text-[#25223A]">
      <header className="flex items-center gap-3 border-b border-[#E8E2EA] bg-white px-4 py-4">
        <button
          type="button"
          aria-label="Close merchant checkout"
          disabled={working}
          onClick={() => void cancelOrLeave()}
          className="grid h-10 w-10 place-items-center rounded-xl border border-[#ECE7EE] disabled:opacity-40"
        >
          <FaArrowLeft />
        </button>
        <div className="min-w-0 flex-1">
          <div className="text-lg font-extrabold">Fiza checkout</div>
          <div className="text-xs text-[#756B78]">
            {mode === 'all'
              ? `${countPlaced} of ${queue.length} businesses ordered`
              : 'One business, one payment'}
          </div>
        </div>
        <button
          type="button"
          disabled={working}
          aria-label={`View Fiza cart with ${itemCount} items`}
          onClick={() => {
            void cancelOrLeave();
          }}
          className="rounded-xl border border-[#E5DDEB] px-3 py-2 text-sm font-bold text-[#5F3055] disabled:opacity-50"
        >
          <FaShoppingBag className="mr-1 inline" /> Cart ({itemCount})
        </button>
        <FaLock className="text-[#5B5FEC]" />
      </header>

      <div className="flex gap-1.5 bg-white px-4 pb-3">
        {queue.map((group, i) => (
          <div
            key={group.key}
            className={`h-1.5 flex-1 rounded-full ${
              results[group.key]?.status === 'placed'
                ? 'bg-[#25885F]'
                : i === index
                  ? 'bg-[#5B5FEC]'
                  : 'bg-[#E6DFE9]'
            }`}
          />
        ))}
      </div>

      <main className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        <div className="mx-auto max-w-lg space-y-4">
          {finished ? (
            <section className="rounded-3xl border border-[#E4DFEB] bg-white p-6">
              <FaCheckCircle className="mb-3 text-3xl text-[#25885F]" />
              <h2 className="text-xl font-extrabold">Checkout progress</h2>
              <p className="mt-2 text-sm text-[#736979]">
                Each placed order belongs to its own Darzee business. Unfinished businesses remain
                in your cart.
              </p>
              {queue.map((group) => (
                <div
                  key={group.key}
                  className="mt-3 flex items-center justify-between border-t pt-3 text-sm"
                >
                  <span>@{group.username}</span>
                  <strong className="text-[#54435B]">
                    {results[group.key]?.status === 'placed'
                      ? `Boutique order #${results[group.key].orderId}`
                      : 'Not ordered'}
                  </strong>
                </div>
              ))}
              <button
                type="button"
                onClick={onClose}
                className="mt-5 w-full rounded-2xl bg-[#5B5FEC] py-3.5 font-bold text-white"
              >
                Back to Fiza
              </button>
            </section>
          ) : (
            <>
              <section className="rounded-3xl border border-[#E8E2EA] bg-white p-4">
                <p className="text-[10px] font-bold uppercase tracking-wide text-[#978C9B]">
                  Business {index + 1} of {queue.length}
                </p>
                <h2 className="mt-1 text-xl font-extrabold">@{active.username}</h2>
                <p className="mt-1 text-xs text-[#756B78]">
                  Separate order · Separate payment · Own delivery
                </p>
                {active.items.some(
                  (item) =>
                    item.serviceImageSources?.length ||
                    item.display?.aiDesignImageUrl ||
                    item.display?.uploadedItemImageUrl
                ) && (
                  <p className="mt-2 text-[11px] text-[#867388]">
                    Selected AI designs and approved review photos become merchant order references.
                    Manually uploaded images remain preview-only. Confirm design feasibility with
                    the business.
                  </p>
                )}
                <div className="mt-3 space-y-3 border-t border-[#F0EBF2] pt-3">
                  {active.items.map((item) => {
                    const line = cartLinePrice(item);
                    const config: any = item.configuration || {};
                    const optionsCount = Object.values(config.options || {}).filter((v) =>
                      Array.isArray(v) ? v.length > 0 : v !== undefined && v !== '' && v !== null
                    ).length;

                    return (
                      <div key={item.lineId} className="flex items-start gap-3">
                        <div className="grid h-20 w-[70px] shrink-0 place-items-center overflow-hidden rounded-xl bg-[#F3F0F4]">
                          {item.display?.imageUrl ? (
                            <img
                              src={item.display.imageUrl}
                              alt={
                                item.display.aiDesignImageUrl
                                  ? `Fiza AI design preview for ${item.item.name}`
                                  : item.item.name
                              }
                              onError={(event) => {
                                // Progress through fallback images once; do not loop
                                // between broken URLs or keep retrying a corrupt upload.
                                const img = event.currentTarget;
                                const candidateUrls = Array.from(
                                  new Set(
                                    [
                                      item.display?.uploadedItemImageUrl,
                                      item.display?.originalItemImageUrl,
                                    ].filter(
                                      (url): url is string =>
                                        Boolean(url) && url !== item.display?.imageUrl
                                    )
                                  )
                                );
                                const index = Number(img.dataset.fallbackIndex || 0);

                                if (index < candidateUrls.length) {
                                  img.dataset.fallbackIndex = String(index + 1);
                                  img.src = candidateUrls[index];
                                } else {
                                  img.onerror = null;
                                  img.style.display = 'none';
                                }
                              }}
                              className="h-full w-full object-contain"
                              loading="lazy"
                            />
                          ) : (
                            <span className="text-[10px] text-[#958B99]">No photo</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <strong className="block text-sm">{item.item.name}</strong>
                          {item.display?.aiDesignImageUrl && (
                            <p className="mt-1 text-[11px] font-bold text-[#764467]">
                              ✦ Your Fiza AI design (
                              {item.serviceImageSources?.some(
                                (source) => source.type === 'AI_VERSION'
                              )
                                ? 'order reference'
                                : 'preview only'}
                              )
                            </p>
                          )}
                          {item.serviceImageSources?.some(
                            (source) => source.type === 'REVIEW_PHOTO'
                          ) && (
                            <p className="mt-1 text-[11px] font-bold text-[#764467]">
                              Approved service-review photo · order reference
                            </p>
                          )}
                          {item.display?.uploadedItemImageUrl && (
                            <div className="mt-2 flex items-center gap-2">
                              {item.display.aiDesignImageUrl && (
                                <img
                                  src={item.display.uploadedItemImageUrl}
                                  alt={`Uploaded image for ${item.item.name}`}
                                  className="h-12 w-12 shrink-0 rounded-xl border border-[#E5DBE8] object-contain"
                                />
                              )}
                              <p className="text-[11px] font-semibold text-[#764467]">
                                Uploaded item image (preview only)
                              </p>
                            </div>
                          )}
                          {Number.isSafeInteger(Number(item.item.id)) &&
                            Number(item.item.id) > 0 &&
                            (item.item.type === 'product' || item.item.type === 'service') &&
                            !item.display?.previewOnly && (
                              <div className="mt-1">
                                <PublicCommerceReviews
                                  username={active.username}
                                  type={item.item.type}
                                  itemId={Number(item.item.id)}
                                  compact
                                />
                              </div>
                            )}
                          <p className="mt-1 text-xs text-[#756B78]">Quantity {item.quantity}</p>
                          {item.item.type === 'service' && (
                            <p className="mt-1 text-[11px] text-[#857B8A]">
                              {optionsCount} option{optionsCount === 1 ? '' : 's'} selected ·
                              Measurements optional
                            </p>
                          )}
                          {item.item.type === 'product' && (
                            <p className="mt-1 text-[11px] text-[#857B8A]">
                              {[
                                ...(item.display?.variantLabels || []),
                                ...(config.sku ? [`SKU: ${config.sku}`] : []),
                              ].join(' · ')}
                            </p>
                          )}
                        </div>
                        <strong className="shrink-0 text-sm">
                          {line === null
                            ? 'Price pending'
                            : displayMoney(line, item.display?.currency || '')}
                        </strong>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[#F0EBF2] pt-3">
                  <span className="text-xs text-[#756B78]">
                    {result?.status === 'placed' ? 'Confirmed order total' : 'Estimated subtotal'}
                  </span>
                  <strong className="text-sm">
                    {result?.status === 'placed' && result.receipt?.total != null
                      ? displayMoney(Number(result.receipt.total), result.receipt.currency || '')
                      : estimated
                        ? displayMoney(estimated.amount, estimated.currency)
                        : 'To be confirmed'}
                  </strong>
                </div>
                <p className="mt-3 rounded-xl bg-[#F5F3F8] p-3 text-xs text-[#736A7D]">
                  {result?.status === 'placed'
                    ? 'Confirmed prices and payment receipt from Darzee.'
                    : 'Darzee confirms final prices, taxes and shipping before payment.'}
                </p>
              </section>

              {result?.status === 'placed' ? (
                <section className="rounded-3xl border border-[#D3EADD] bg-white p-5">
                  <div className="flex items-center gap-2 text-[#20794D]">
                    <FaCheckCircle />
                    <strong>Order placed in Darzee</strong>
                  </div>
                  <p className="mt-2 text-sm">
                    Boutique order #{result.orderId}. This business will not be charged again.
                  </p>
                  {result.receipt && (
                    <div className="mt-3 space-y-2 rounded-xl bg-[#F8F6FA] p-3 text-sm">
                      <div className="flex justify-between">
                        <span>Order total</span>
                        <strong>
                          {displayMoney(
                            Number(result.receipt.total),
                            result.receipt.currency || 'INR'
                          )}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>
                          Paid via{' '}
                          {result.receipt.provider === 'STRIPE'
                            ? 'Stripe'
                            : result.receipt.provider === 'RAZORPAY'
                              ? 'Razorpay'
                              : 'Darzee'}
                        </span>
                        <strong className="text-[#20794D]">
                          {displayMoney(
                            Number(result.receipt.amount_received || 0),
                            result.receipt.currency || 'INR'
                          )}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span>Balance due</span>
                        <strong>
                          {displayMoney(
                            Number(result.receipt.balance_due || 0),
                            result.receipt.currency || 'INR'
                          )}
                        </strong>
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={advance}
                    className="mt-4 w-full rounded-2xl bg-[#5B5FEC] py-3.5 font-bold text-white"
                  >
                    {index < queue.length - 1
                      ? 'Continue with next business'
                      : 'View checkout summary'}
                  </button>
                </section>
              ) : (
                <>
                  <section className="rounded-3xl border border-[#E8E2EA] bg-white p-4">
                    <h3 className="text-sm font-extrabold">1. Your identity</h3>
                    {!hasToken && (
                      <p className="mt-2 rounded-xl bg-[#FFF5F2] p-3 text-xs text-[#995037]">
                        Verify your Fiza account with OTP to proceed. No separate merchant login is
                        required.
                      </p>
                    )}
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <input
                        aria-label="First name"
                        placeholder="First name"
                        disabled={working || Boolean(review)}
                        value={customer.firstName}
                        onChange={(e) => {
                          nameEditedRef.current.firstName = true;
                          setCustomer((c) => ({ ...c, firstName: e.target.value }));
                        }}
                        className="min-w-0 rounded-xl border p-3 text-sm"
                      />
                      <input
                        aria-label="Last name"
                        placeholder="Last name"
                        disabled={working || Boolean(review)}
                        value={customer.lastName}
                        onChange={(e) => {
                          nameEditedRef.current.lastName = true;
                          setCustomer((c) => ({ ...c, lastName: e.target.value }));
                        }}
                        className="min-w-0 rounded-xl border p-3 text-sm"
                      />
                    </div>
                    <input
                      aria-label="Email optional"
                      placeholder="Email (optional)"
                      type="email"
                      disabled={working || Boolean(review)}
                      value={customer.email}
                      onChange={(e) => {
                        nameEditedRef.current.email = true;
                        setCustomer((c) => ({ ...c, email: e.target.value }));
                      }}
                      className="mt-2 w-full rounded-xl border p-3 text-sm"
                    />
                  </section>

                  <section className="rounded-3xl border border-[#E8E2EA] bg-white p-4">
                    <h3 className="text-sm font-extrabold">2. Delivery method</h3>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      {(['pickup', 'delivery'] as const)
                        .filter((option) => !hasMeasuredProducts || option === 'pickup')
                        .map((option) => (
                          <button
                            type="button"
                            key={option}
                            disabled={working || Boolean(review)}
                            aria-pressed={fulfillment === option}
                            onClick={() => setFulfillment(option)}
                            className={`rounded-xl border p-3 text-sm font-bold capitalize ${
                              fulfillment === option
                                ? 'border-[#5B5FEC] bg-[#F1EFFF]'
                                : 'border-[#E8E2EA]'
                            }`}
                          >
                            {option}
                          </button>
                        ))}
                    </div>
                    {fulfillment === 'delivery' && (
                      <div className="mt-3 space-y-2">
                        {addresses.map((option) => (
                          <label
                            key={option.id}
                            className="flex gap-2 rounded-xl border p-3 text-xs"
                          >
                            <input
                              type="radio"
                              disabled={working || Boolean(review)}
                              checked={!newAddress && addressId === option.id}
                              onChange={() => {
                                setNewAddress(false);
                                setAddressId(option.id);
                              }}
                            />
                            <span>
                              {option.label || 'Saved address'} · {option.line1},{' '}
                              {option.city || ''} {option.pincode || ''}
                            </span>
                          </label>
                        ))}
                        <label className="flex gap-2 rounded-xl border p-3 text-xs">
                          <input
                            type="radio"
                            disabled={working || Boolean(review)}
                            checked={newAddress}
                            onChange={() => setNewAddress(true)}
                          />
                          Add a new delivery address
                        </label>
                        {newAddress && (
                          <div className="grid grid-cols-2 gap-2">
                            {(
                              [
                                ['line1', 'Street address'],
                                ['line2', 'Apartment (optional)'],
                                ['city', 'City'],
                                ['state', 'State'],
                                ['pincode', 'Pincode'],
                              ] as const
                            ).map(([field, hint]) => (
                              <input
                                key={field}
                                aria-label={hint}
                                placeholder={hint}
                                disabled={working || Boolean(review)}
                                value={address[field]}
                                onChange={(e) =>
                                  setAddress((a) => ({ ...a, [field]: e.target.value }))
                                }
                                className={`min-w-0 rounded-xl border p-3 text-xs ${
                                  field === 'line1' ? 'col-span-2' : ''
                                }`}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </section>

                  <section className="rounded-3xl border border-[#E8E2EA] bg-white p-4">
                    <h3 className="text-sm font-extrabold">3. Payment with this business</h3>
                    {loading ? (
                      <p className="mt-2 text-xs text-[#756B78]">
                        Checking merchant payment methods…
                      </p>
                    ) : providers.length ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {providers.map((option) => (
                          <button
                            key={option}
                            type="button"
                            disabled={working || Boolean(review)}
                            aria-pressed={provider === option}
                            onClick={() => setProvider(option)}
                            className={`rounded-xl border px-3 py-2 text-sm font-bold ${
                              provider === option
                                ? 'border-[#5B5FEC] bg-[#F1EFFF]'
                                : 'border-[#E8E2EA]'
                            }`}
                          >
                            {option === 'PAY_LATER'
                              ? 'Pay later'
                              : option === 'RAZORPAY'
                                ? 'Razorpay'
                                : 'Stripe'}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-[#756B78]">
                        Online payment is not yet available for this business on staging. Your items
                        are saved and no payment has been requested.
                      </p>
                    )}
                    <div className="mt-3 space-y-2 rounded-xl bg-[#F8F6FA] p-3 text-sm">
                      {review?.line_items?.map((line, lineIndex) => (
                        <div
                          key={lineIndex}
                          className="border-b border-[#E4DFE9] pb-2 last:border-0"
                        >
                          <div className="flex justify-between gap-2">
                            <span className="font-medium">
                              {line.name ||
                                active.items[lineIndex]?.item.name ||
                                `Item ${lineIndex + 1}`}
                            </span>
                            <strong>{displayMoney(Number(line.total), review.currency)}</strong>
                          </div>
                          <div className="mt-1 flex justify-between text-xs text-[#756B78]">
                            <span>Price before tax</span>
                            <span>
                              {displayMoney(Number(line.amount_before_tax), review.currency)}
                            </span>
                          </div>
                          <div className="mt-1 flex justify-between text-xs text-[#756B78]">
                            <span>Item taxes</span>
                            <span>{displayMoney(Number(line.tax_amount), review.currency)}</span>
                          </div>
                          {(line.tax_components || []).map((tax, taxIndex) => (
                            <div
                              key={taxIndex}
                              className="flex justify-between gap-2 text-[11px] text-[#867A90]"
                            >
                              <span>
                                {tax.name || 'Tax'}
                                {tax.rate_percent != null ? ` (${tax.rate_percent}%)` : ''}
                              </span>
                              <span>{displayMoney(Number(tax.amount), review.currency)}</span>
                            </div>
                          ))}
                        </div>
                      ))}
                      <div className="flex justify-between gap-2">
                        <span className="text-[#756B78]">
                          {review ? 'Items before taxes' : 'Items (estimate)'}
                        </span>
                        <strong>
                          {review
                            ? displayMoney(Number(review.items_subtotal), review.currency)
                            : estimated
                              ? displayMoney(estimated.amount, estimated.currency)
                              : 'Pending'}
                        </strong>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-[#756B78]">Item taxes</span>
                        <span>
                          {review
                            ? displayMoney(Number(review.tax_total), review.currency)
                            : 'Calculated before payment'}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-[#756B78]">Shipping</span>
                        <span>
                          {review
                            ? displayMoney(Number(review.shipping_charge), review.currency)
                            : 'Calculated before payment'}
                        </span>
                      </div>
                      {review && (
                        <div className="flex justify-between border-t border-[#E4DFE9] pt-2 font-extrabold">
                          <span>Final Darzee total</span>
                          <span>{displayMoney(Number(review.amount), review.currency)}</span>
                        </div>
                      )}
                    </div>
                    <BusinessPolicies key={active.username} username={active.username} />
                    {phase && (
                      <p role="status" className="mt-3 text-xs text-[#5B5FEC]">
                        {phase}
                      </p>
                    )}
                    {onlineOrderingPaused && (
                      <div
                        role="status"
                        className="mt-3 rounded-xl bg-[#FFF1F1] p-3 text-xs text-[#A14444]"
                      >
                        <strong>Online ordering temporarily unavailable</strong>
                        <p className="mt-1">
                          This business is temporarily not accepting new online orders. Your cart is
                          saved. You can continue browsing or contact the business directly.
                        </p>
                        {canCheckPreviousOrder && (
                          <p className="mt-1">You can still check an earlier payment.</p>
                        )}
                      </div>
                    )}
                    {error && (
                      <div
                        role="alert"
                        className="mt-3 rounded-xl bg-[#FFF1F1] p-3 text-xs text-[#A14444]"
                      >
                        {error}
                      </div>
                    )}
                    <button
                      type="button"
                      disabled={
                        working ||
                        loading ||
                        !hasToken ||
                        !capabilities ||
                        !providers.includes(provider) ||
                        (onlineOrderingPaused && !canCheckPreviousOrder)
                      }
                      onClick={() => void placeMerchantOrder()}
                      className="mt-4 w-full rounded-2xl bg-[#5B5FEC] py-3.5 text-sm font-extrabold text-white disabled:bg-[#E8E3EB] disabled:text-[#8B8290]"
                    >
                      {working
                        ? 'Processing this business…'
                        : readCheckoutRecovery(active.username)?.paymentCompleted
                          ? 'Retry order sync — do not pay again'
                          : onlineOrderingPaused
                            ? canCheckPreviousOrder
                              ? 'Check previous checkout'
                              : 'Ordering temporarily unavailable'
                            : review
                              ? `Pay ${displayMoney(
                                  Number(review.amount),
                                  review.currency
                                )} securely`
                              : 'Review final taxes and total'}
                    </button>
                    <p className="mt-2 text-[11px] text-[#897E8F]">
                      The merchant's payment gateway charges only for this merchant. If payment
                      succeeds but confirmation fails, retry order sync instead of paying again.
                    </p>
                    {review && !working && (
                      <button
                        type="button"
                        onClick={() => void cancelOrLeave()}
                        className="mt-3 w-full rounded-xl border border-[#D8CBDC] bg-white px-3 py-3 text-xs font-bold text-[#5F3055]"
                      >
                        Cancel this checkout · Keep my cart
                      </button>
                    )}
                  </section>
                </>
              )}
              {!working &&
                mode === 'all' &&
                result?.status !== 'placed' &&
                !readCheckoutRecovery(active.username)?.paymentCompleted &&
                !review &&
                index < queue.length - 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setResults((current) => ({
                        ...current,
                        [active.key]: { status: 'skipped' },
                      }));
                      advance();
                    }}
                    className="w-full py-3 text-xs font-bold text-[#76687B]"
                  >
                    Skip this business for now
                  </button>
                )}
            </>
          )}
        </div>
      </main>
      <footer className="border-t bg-white px-4 py-3 text-center text-[11px] text-[#95899A]">
        Fiza is the shopping experience · Darzee remains the order and payment source of truth
      </footer>
    </div>
  );
}
