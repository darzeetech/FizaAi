import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  confirmCustomerCheckout,
  cancelCustomerCheckout,
  getCheckoutCapabilities,
  isOnlineOrderingPaused,
  loadDeliveryAddresses,
  createDeliveryAddress,
  ensureMerchantCustomer,
  recoverCustomerCheckout,
  startCustomerCheckoutPayment,
  type PreparedCustomerCheckout,
  type CustomerCheckoutCapabilities,
  type CustomerCheckoutRecovery,
} from '../checkout/customerCheckoutApi';
import { readFizaCheckoutOwner } from '../checkout/checkoutOwner';
import { payMerchantCheckout } from '../checkout/paymentGateways';
import {
  acceptAiApproval,
  approvalSubmission,
  listAiApprovals,
  loadAiApproval,
  originalApprovalDesign,
  placeZeroAdvance,
  prepareAiAdvance,
  existingAiApprovalCheckout,
  previewImage,
  reviewedMerchantQuote,
  approvedOptionRows,
  submittedCustomerQuote,
  previousProposalTotal,
  submitAiApproval,
  findExistingStudioApprovalAcrossPages,
  requestAgainCancelledAiApproval,
  matchingStudioApproval,
  type CustomerAiApproval,
  type ApprovalFulfilment,
  type ApprovalPaymentQuote,
  type StudioApprovalDraft,
} from './customerAiApprovalApi';
import { approvalAddressPayload, type ApprovalAddressDraft } from './approvalRequestAddress';
import { advancePaymentAction, originalCheckoutAction } from './advancePaymentAction';
import { boutiqueOrderNumber } from './customerOrderReference';
import BusinessPolicies from '../../../pages/Fizaai/singlePortfolio/BusinessPolicies';

type Props = {
  username: string;
  draft?: StudioApprovalDraft | null;
  initialRequestId?: number;
  businessName?: string;
  onClose: () => void;
};
type Address = { id: number; label?: string; line1?: string; city?: string; pincode?: string };
type Provider = 'RAZORPAY' | 'STRIPE';

function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount);
  } catch {
    return currency + ' ' + amount.toFixed(2);
  }
}
function date(value: string): string {
  const parsed = new Date(value);

  return Number.isNaN(parsed.getTime()) ? '—' : parsed.toLocaleDateString();
}
function verifiedPositive(value: unknown): number {
  const n = Number(value);

  return Number.isSafeInteger(n) && n > 0 ? n : 0;
}

/** Stage-only Fiza customer approval flow, distinct from cart and ordinary order checkout. */
export default function FizaAiApprovalPanel({
  username,
  draft,
  initialRequestId,
  businessName,
  onClose,
}: Props) {
  const ownerOnOpen = useRef(readFizaCheckoutOwner());
  const [requests, setRequests] = useState<CustomerAiApproval[]>([]);
  const [matchedExisting, setMatchedExisting] = useState<CustomerAiApproval | null>(null);
  const [selected, setSelected] = useState<CustomerAiApproval | null>(null);
  const [resubmittedId, setResubmittedId] = useState<number | null>(null);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [fulfilment, setFulfilment] = useState<'pickup' | 'delivery'>('pickup');
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [addressId, setAddressId] = useState<number | null>(null);
  const [requestFulfillment, setRequestFulfillment] = useState<'pickup' | 'delivery'>(
    draft?.fulfillmentPreference === 'DELIVERY' ? 'delivery' : 'pickup'
  );
  const [requestAddressId, setRequestAddressId] = useState<number | null>(
    draft?.preferredDeliveryAddressId || null
  );
  const [addingRequestAddress, setAddingRequestAddress] = useState(false);
  const [savingRequestAddress, setSavingRequestAddress] = useState(false);
  const [requestAddressDraft, setRequestAddressDraft] = useState<ApprovalAddressDraft>({
    label: 'Home',
    contactName: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    pincode: '',
  });
  const [provider, setProvider] = useState<Provider>('RAZORPAY');
  const [capabilities, setCapabilities] = useState<CustomerCheckoutCapabilities | null>(null);
  const [paymentReview, setPaymentReview] = useState<ApprovalPaymentQuote | null>(null);
  const [existingSessionId, setExistingSessionId] = useState<string | null>(null);
  const [checkoutRecovery, setCheckoutRecovery] = useState<CustomerCheckoutRecovery | null>(null);
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [orderId, setOrderId] = useState<number | null>(null);
  // docs/fiza-ai-approval-boutique-order-reference-20261118.md: display business-facing ID only.
  const [boutiqueOrderId, setBoutiqueOrderId] = useState<number | null>(null);

  const ensureOwner = useCallback(() => {
    if (!ownerOnOpen.current || readFizaCheckoutOwner() !== ownerOnOpen.current) {
      throw new Error('Fiza account changed. Reopen this request after signing in.');
    }
  }, []);

  const list = useCallback(
    async (targetPage: number) => {
      ensureOwner();
      const result = await listAiApprovals(username, targetPage);
      ensureOwner();
      setRequests(Array.isArray(result.content) ? result.content : []);
      setHistoryLoaded(true);
      setPage(targetPage);
      setTotalPages(Math.max(1, result.totalPages || 1));
    },
    [ensureOwner, username]
  );

  const reload = async (id: number) => {
    const result = await loadAiApproval(username, id);
    ensureOwner();
    setSelected(result);
    await list(page);

    return result;
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setHistoryLoaded(false);
    setMatchedExisting(null);
    listAiApprovals(username, 0)
      .then(async (result) => {
        if (cancelled || ownerOnOpen.current !== readFizaCheckoutOwner()) {
          return;
        }

        setRequests(Array.isArray(result.content) ? result.content : []);
        setTotalPages(Math.max(1, result.totalPages || 1));
        setPage(0);

        if (draft && !initialRequestId) {
          const existing = await findExistingStudioApprovalAcrossPages(
            (targetPage) => listAiApprovals(username, targetPage),
            draft.imageVersionId,
            draft.serviceId,
            result
          );

          if (cancelled || ownerOnOpen.current !== readFizaCheckoutOwner()) {
            return;
          }

          setMatchedExisting(existing);
        }

        setHistoryLoaded(true);
      })
      .catch((reason) => {
        if (!cancelled && ownerOnOpen.current === readFizaCheckoutOwner()) {
          console.warn('FIZA_APPROVAL_HISTORY_CHECK_FAILED');
          setError(reason?.message || 'Unable to check existing requests.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [username, draft?.imageVersionId, draft?.serviceId, initialRequestId]);

  // docs/fiza-ai-approval-fulfillment-v1.md:
  // Resolve the customer's real saved addresses before allowing delivery request.
  // A preferred address is a selection, never an authoritative shipping rate.
  useEffect(() => {
    if (!draft) {
      return;
    }
    let alive = true;
    loadDeliveryAddresses(username)
      .then((list) => {
        if (!alive || ownerOnOpen.current !== readFizaCheckoutOwner()) {
          return;
        }
        const rows: Address[] = Array.isArray(list) ? list : [];
        setAddresses(rows);
        setRequestAddressId((id) =>
          id && rows.some((a) => a.id === id)
            ? id
            : rows.find((a) => Boolean((a as any).is_default))?.id || rows[0]?.id || null
        );
      })
      .catch(() => {
        if (alive) {
          setAddresses([]);
        }
      });

    return () => {
      alive = false;
    };
  }, [draft?.serviceId, draft?.imageVersionId, username]);

  const selectedId = selected?.id;

  // docs/fiza-online-order-credit-availability-20261214.md: disclose availability
  // for a fresh draft too. Existing selected-request loading and recovery stay intact.
  useEffect(() => {
    if (selectedId || !draft) {
      return;
    }

    let alive = true;
    getCheckoutCapabilities(username)
      .then((cap) => {
        if (alive && ownerOnOpen.current === readFizaCheckoutOwner()) {
          setCapabilities(cap);
        }
      })
      .catch(() => {
        if (alive && ownerOnOpen.current === readFizaCheckoutOwner()) {
          setCapabilities(null);
        }
      });

    return () => {
      alive = false;
    };
  }, [selectedId, draft, username]);

  useEffect(() => {
    if (!selectedId) {
      return;
    }
    let alive = true;
    Promise.all([
      getCheckoutCapabilities(username).catch(() => null),
      loadDeliveryAddresses(username).catch(() => []),
    ]).then(([cap, list]) => {
      if (!alive || ownerOnOpen.current !== readFizaCheckoutOwner()) {
        return;
      }
      setCapabilities(cap);
      const rows: Address[] = Array.isArray(list) ? list : [];
      setAddresses(rows);
      setAddressId(
        (value) =>
          value || rows.find((x) => Boolean((x as any).is_default))?.id || rows[0]?.id || null
      );

      if (cap?.default_provider === 'STRIPE' || cap?.default_provider === 'RAZORPAY') {
        setProvider(cap.default_provider);
      } else if (cap?.providers?.includes('STRIPE')) {
        setProvider('STRIPE');
      }
    });

    return () => {
      alive = false;
    };
  }, [selectedId, username]);

  const pick = async (approvalId: number) => {
    setBusy(true);
    setError('');
    setNotice('');
    setPaymentReview(null);
    setExistingSessionId(null);
    setCheckoutRecovery(null);
    setRecoveryReady(false);
    setOrderId(null);
    setBoutiqueOrderId(null);
    try {
      await reload(approvalId);
    } catch (reason: any) {
      setError(reason?.message || 'Unable to open this request.');
    } finally {
      setBusy(false);
    }
  };

  const existingDraftRequest = draft
    ? matchedExisting || matchingStudioApproval(requests, draft.imageVersionId, draft.serviceId)
    : null;

  useEffect(() => {
    const id = resubmittedId || initialRequestId || existingDraftRequest?.id;

    if (!id || !historyLoaded) {
      return;
    }

    let cancelled = false;
    loadAiApproval(username, id)
      .then((result) => {
        if (!cancelled && ownerOnOpen.current === readFizaCheckoutOwner()) {
          setSelected(result);
        }
      })
      .catch((reason) => {
        if (!cancelled) {
          setError(reason?.message || 'Unable to load the selected request.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [username, resubmittedId, initialRequestId, existingDraftRequest?.id, historyLoaded]);

  /**
   * docs/fiza-ai-approval-delivery-address-v1.md:
   * Reuse the same verified customer/address write APIs as ordinary checkout.
   * Save before submission and send only the resulting merchant-scoped ID.
   */
  const saveRequestDeliveryAddress = async () => {
    if (busy || savingRequestAddress || !draft) {
      return;
    }
    let payload: ReturnType<typeof approvalAddressPayload>;
    try {
      payload = approvalAddressPayload(requestAddressDraft);
    } catch (reason: any) {
      setError(reason?.message || 'Check the delivery address.');

      return;
    }

    setSavingRequestAddress(true);
    setError('');
    try {
      ensureOwner();
      await ensureMerchantCustomer(username, {});
      ensureOwner();
      const saved = await createDeliveryAddress(username, payload);
      ensureOwner();
      const savedId = verifiedPositive(saved?.id);

      if (!savedId) {
        throw new Error('Saved address was not returned by Darzee.');
      }

      setAddresses((previous) => [
        ...previous.filter((address) => address.id !== savedId),
        {
          id: savedId,
          label: payload.label,
          line1: payload.line1,
          city: payload.city,
          pincode: payload.pincode,
        },
      ]);
      setRequestAddressId(savedId);
      setAddingRequestAddress(false);
      setNotice('Delivery address saved for this business and selected.');
    } catch (reason: any) {
      setError(reason?.message || 'Could not save your delivery address.');
    } finally {
      setSavingRequestAddress(false);
    }
  };

  const send = async () => {
    if (
      !draft ||
      busy ||
      savingRequestAddress ||
      addingRequestAddress ||
      !historyLoaded ||
      existingDraftRequest
    ) {
      return;
    }

    setError('');
    setNotice('');

    const proposed = {
      ...draft,
      fulfillmentPreference:
        requestFulfillment === 'delivery' ? ('DELIVERY' as const) : ('PICKUP' as const),
      preferredDeliveryAddressId: requestFulfillment === 'delivery' ? requestAddressId : null,
    };

    try {
      approvalSubmission(proposed);
    } catch (reason: any) {
      setError(reason?.message || 'Review your design.');

      return;
    }

    setBusy(true);
    try {
      ensureOwner();

      // Recheck owner-scoped history immediately before the network write.
      // Reopened old CHECKED_OUT designs must never create an extra request.
      const existing = await findExistingStudioApprovalAcrossPages(
        (targetPage) => listAiApprovals(username, targetPage),
        draft.imageVersionId,
        draft.serviceId
      );
      ensureOwner();

      if (existing) {
        setMatchedExisting(existing);
        await reload(existing.id);
        setNotice(
          'This saved design already has a request. Its original status is shown below; no duplicate approval was created.'
        );

        return;
      }

      if (
        !window.confirm(
          'Send this saved design and its proposed materials and Options to the business for review? No payment will be taken.'
        )
      ) {
        return;
      }

      const created = await submitAiApproval(username, proposed);
      ensureOwner();
      setMatchedExisting(created);
      await reload(created.id);
      setNotice('Your design is with the business. No order or payment has been created.');
    } catch (reason: any) {
      const message = reason?.message || 'Could not submit your design.';

      if (message.includes('Idempotency key belongs to a different submitted design')) {
        console.warn('FIZA_APPROVAL_IDEMPOTENCY_CONFLICT');
        setError(
          'This design may already have an approval request. Refresh the history and check its status. No new payment was started.'
        );
      } else {
        setError(message);
      }
    } finally {
      setBusy(false);
    }
  };

  /**
   * docs/fiza-ai-cancelled-customer-resubmit-v1.md
   * One confirmed click for a new approval; the server copies only the original
   * SHA-verified customer design and deduplicates customer/merchant retries.
   */
  const requestAgain = async () => {
    if (!selected || selected.status !== 'CANCELLED' || busy) {
      return;
    }

    if (
      !window.confirm(
        'Request business approval again for the same saved design? ' +
          'The business will send a new quotation. No payment will be taken now.'
      )
    ) {
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      ensureOwner();
      const replacement = await requestAgainCancelledAiApproval(username, selected.id);
      ensureOwner();

      if (!verifiedPositive(replacement.id)) {
        throw new Error('A replacement request could not be confirmed.');
      }
      setPaymentReview(null);
      setExistingSessionId(null);
      setCheckoutRecovery(null);
      setRecoveryReady(false);
      setOrderId(null);
      setBoutiqueOrderId(null);
      setResubmittedId(replacement.id);
      await reload(replacement.id);
      setNotice(
        'Request #' +
          replacement.id +
          (replacement.status === 'PENDING'
            ? ' has been sent to the business for a new quotation. No payment was created.'
            : ' already exists. Showing its latest status; no new payment was started.')
      );
    } catch (reason: any) {
      setError(reason?.message || 'Could not send this cancelled design again.');
    } finally {
      setBusy(false);
    }
  };

  const quote = selected ? reviewedMerchantQuote(selected) : null;
  const source = selected ? originalApprovalDesign(selected) : null;

  useEffect(() => {
    if (!selected) {
      return;
    }
    const original = originalApprovalDesign(selected);

    if (quote?.fulfillmentType === 'DELIVERY' && verifiedPositive(quote.deliveryAddressId)) {
      setFulfilment('delivery');
      setAddressId(Number(quote.deliveryAddressId));

      return;
    }

    if (quote?.fulfillmentType === 'PICKUP' || quote?.fulfillmentAssumption === 'PICKUP_ONLY') {
      setFulfilment('pickup');

      return;
    }

    if (original?.fulfillmentPreference === 'DELIVERY') {
      setFulfilment('delivery');
      const preferredAddress = verifiedPositive(original.preferredDeliveryAddressId);

      if (preferredAddress) {
        setAddressId(preferredAddress);
      }
    } else {
      setFulfilment('pickup');
    }
  }, [
    selected?.id,
    selected?.originalDesignJson,
    quote?.fulfillmentAssumption,
    quote?.fulfillmentType,
    quote?.deliveryAddressId,
  ]);
  const submittedPrice = selected ? submittedCustomerQuote(selected) : null;
  const accepted = Boolean(
    selected?.customerAcceptedAt &&
      selected?.acceptedProposalRevision === selected?.proposalRevision
  );
  /**
   * docs/fiza-ai-approval-checkout-recovery-v1.md
   * Read the original customer session and the payment provider state.
   * Merely opening the approval NEVER creates or starts a payment.
   */
  useEffect(() => {
    if (
      !selected?.id ||
      !accepted ||
      !quote ||
      quote.requiredAdvance <= 0 ||
      selected.status === 'CHECKED_OUT'
    ) {
      return;
    }
    let active = true;
    setRecoveryReady(false);
    existingAiApprovalCheckout(username, selected.id)
      .then(async (saved) => ({
        sessionId: saved.checkoutSessionId,
        recovered: saved.checkoutSessionId
          ? await recoverCustomerCheckout(username, saved.checkoutSessionId)
          : null,
      }))
      .then(({ sessionId, recovered }) => {
        if (!active || ownerOnOpen.current !== readFizaCheckoutOwner()) {
          return;
        }
        setExistingSessionId(sessionId);
        setCheckoutRecovery(recovered);
        setRecoveryReady(true);

        if (
          recovered?.prepared?.provider === 'RAZORPAY' ||
          recovered?.prepared?.provider === 'STRIPE'
        ) {
          setProvider(recovered.prepared.provider);
        }

        if (recovered?.state === 'COMPLETED' && verifiedPositive(recovered.completed?.order_id)) {
          setOrderId(Number(recovered.completed?.order_id));
          setBoutiqueOrderId(boutiqueOrderNumber(recovered.completed));
        }
      })
      .catch((reason) => {
        if (!active) {
          return;
        }
        setRecoveryReady(false);
        setError(
          (reason?.message || 'Cannot recover original checkout.') +
            ' Do not start another payment.'
        );
      });

    return () => {
      active = false;
    };
  }, [
    selected?.id,
    selected?.proposalRevision,
    selected?.status,
    accepted,
    quote?.requiredAdvance,
    username,
  ]);

  const recoveryAction = recoveryReady
    ? originalCheckoutAction(checkoutRecovery?.state || (existingSessionId ? '' : 'NOT_STARTED'))
    : 'WAIT';

  const fulfilmentRequest = (): ApprovalFulfilment => {
    if (quote?.fulfillmentType === 'DELIVERY') {
      // docs/fiza-ai-approval-purchased-material-lines-v1.md:
      // Normalize the signed address only after verifying a positive integer.
      const approvedAddressId = verifiedPositive(quote.deliveryAddressId);

      if (!approvedAddressId) {
        throw new Error('The approved merchant delivery address is unavailable.');
      }

      if (!addresses.some((address) => address.id === approvedAddressId)) {
        throw new Error(
          'Saved address changed or was deleted. Ask the merchant for a revised quote.'
        );
      }

      return {
        fulfilmentType: 'delivery',
        deliveryAddressId: approvedAddressId,
        measurementRevisionId: null,
      };
    }

    if (
      fulfilment === 'delivery' &&
      (quote?.fulfillmentType === 'PICKUP' || quote?.fulfillmentAssumption === 'PICKUP_ONLY')
    ) {
      throw new Error(
        'This fixed-price proposal is for pickup only. Ask the business for a separate delivery quote.'
      );
    }

    if (fulfilment === 'delivery' && !verifiedPositive(addressId)) {
      throw new Error('Choose a saved delivery address or use Pickup.');
    }

    if (fulfilment === 'pickup' && quote && quote.delivery > 0) {
      throw new Error('The merchant has quoted delivery charges. Choose a saved delivery address.');
    }

    return {
      fulfilmentType: fulfilment,
      deliveryAddressId: fulfilment === 'delivery' ? addressId : null,
      measurementRevisionId: null,
    };
  };
  const checkQuoteBinding = (payment: ApprovalPaymentQuote, original: CustomerAiApproval) => {
    const current = reviewedMerchantQuote(original);

    if (
      !current ||
      payment.approvalId !== original.id ||
      payment.provider !== provider ||
      payment.currency !== current.currency ||
      Number(payment.amountDueNow) !== Number(current.requiredAdvance) ||
      Number(payment.fullOrderTotal) !== Number(current.total) ||
      Math.abs(Number(payment.balanceLater) - (current.total - current.requiredAdvance)) > 0.001 ||
      !/^chk_[a-zA-Z0-9_-]+$/.test(payment.checkoutSessionId)
    ) {
      throw new Error(
        'Approved payment session does not match the accepted merchant quote. No payment started.'
      );
    }
  };

  const acceptQuote = async () => {
    if (!selected || !quote || busy) {
      return;
    }

    if (
      !window.confirm(
        'Accept the exact merchant quotation for ' +
          money(quote.total, quote.currency) +
          '? This locks revision ' +
          selected.proposalRevision +
          '. Checkout is a separate step.'
      )
    ) {
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      ensureOwner();
      await acceptAiApproval(username, selected);
      await reload(selected.id);
      setNotice(
        'Accepted. Your design and agreed price are locked. Select how to receive the order.'
      );
    } catch (reason: any) {
      setError(reason?.message || 'Acceptance failed. Recheck the current quote.');
    } finally {
      setBusy(false);
    }
  };

  const submitZero = async () => {
    if (!selected || !quote || quote.requiredAdvance !== 0 || !accepted || busy) {
      return;
    }
    let fulfilmentDetails: ApprovalFulfilment;
    try {
      fulfilmentDetails = fulfilmentRequest();
    } catch (reason: any) {
      setError(reason.message);

      return;
    }

    if (
      !window.confirm(
        'Confirm a normal Darzee order for ' +
          money(quote.total, quote.currency) +
          ' with no payment now? The full balance will remain due.'
      )
    ) {
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      ensureOwner();
      const placed = await placeZeroAdvance(username, selected.id, fulfilmentDetails);
      ensureOwner();

      if (placed.status !== 'CHECKED_OUT' || !verifiedPositive(placed.orderId)) {
        throw new Error('Darzee did not confirm the order. Verify before retrying.');
      }
      setOrderId(placed.orderId);
      setBoutiqueOrderId(boutiqueOrderNumber(placed));
      await reload(selected.id);
      setNotice(
        placed.alreadyCreated
          ? 'This order already exists in Darzee. No duplicate was created.'
          : 'Your business order is confirmed. The balance remains payable to the merchant.'
      );
    } catch (reason: any) {
      setError(reason?.message || 'Order is not confirmed. Recheck the request before retrying.');
    } finally {
      setBusy(false);
    }
  };

  /**
   * docs/fiza-ai-direct-advance-payment-v1.md
   * Prepare/reuse the single server-owned advance session. This function
   * never starts a gateway: only the explicit Pay button is allowed to do so.
   */
  const prepareLockedAdvance = async (): Promise<ApprovalPaymentQuote> => {
    if (!selected || !quote || !accepted || quote.requiredAdvance <= 0) {
      throw new Error('Accept the latest merchant quote before payment.');
    }
    const fulfilmentDetails = fulfilmentRequest();
    ensureOwner();
    const result = await prepareAiAdvance(username, selected.id, fulfilmentDetails, provider);
    ensureOwner();
    checkQuoteBinding(result, selected);
    setPaymentReview(result);

    return result;
  };

  /** docs/fiza-ai-approval-checkout-recovery-v1.md — never starts a second payment. */
  const checkExisting = async (sessionId: string) => {
    ensureOwner();
    const recovered = await recoverCustomerCheckout(username, sessionId);
    ensureOwner();
    setExistingSessionId(sessionId);
    setCheckoutRecovery(recovered);
    setRecoveryReady(true);

    if (
      recovered?.prepared?.provider === 'RAZORPAY' ||
      recovered?.prepared?.provider === 'STRIPE'
    ) {
      setProvider(recovered.prepared.provider);
    }

    if (recovered.completed?.order_id && recovered.state === 'COMPLETED') {
      setOrderId(Number(recovered.completed.order_id));
      setBoutiqueOrderId(boutiqueOrderNumber(recovered.completed));

      if (selected) {
        await reload(selected.id);
      }
      setNotice('Your original Darzee order is confirmed. Do not pay again.');

      return true;
    }
    setNotice(
      'Original checkout: ' +
        recovered.state +
        '. Resume the same payment or request verified cancellation.'
    );

    return false;
  };

  const checkPayment = async () => {
    if (!selected || busy) {
      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const prior = await existingAiApprovalCheckout(username, selected.id);
      ensureOwner();

      if (!prior.checkoutSessionId) {
        setExistingSessionId(null);
        setCheckoutRecovery(null);
        setRecoveryReady(true);
        setNotice('No previous payment session exists.');

        return;
      }
      await checkExisting(prior.checkoutSessionId);
    } catch (reason: any) {
      setRecoveryReady(false);
      setError(
        (reason?.message || 'Cannot verify the previous payment.') +
          ' Do not start another payment.'
      );
    } finally {
      setBusy(false);
    }
  };

  /**
   * docs/fiza-ai-approval-checkout-recovery-v1.md
   * Explicit user action only. Recheck provider then reopen the ORIGINAL
   * Razorpay order or Stripe PaymentIntent; do not call start-payment.
   */
  const resumeOriginal = async () => {
    if (!selected || !quote || !existingSessionId || busy || recoveryAction !== 'RESUME') {
      return;
    }
    setBusy(true);
    setError('');
    let gatewayOpened = false;
    try {
      const ready = await recoverCustomerCheckout(username, existingSessionId);
      ensureOwner();
      setCheckoutRecovery(ready);

      if (ready.state !== 'RESUME_ORIGINAL' || !ready.prepared) {
        setNotice('Original payment status changed. Check payment again.');

        return;
      }
      const original = ready.prepared;

      if (
        original.checkout_session_id !== existingSessionId ||
        original.status !== 'PAYMENT_PENDING' ||
        original.currency !== quote.currency ||
        Number(original.amount) !== Number(quote.requiredAdvance) ||
        !['RAZORPAY', 'STRIPE'].includes(original.provider)
      ) {
        throw new Error('Original payment does not match the approved amount.');
      }
      gatewayOpened = true;
      const proof = await payMerchantCheckout(original, username, { name: 'Fiza customer' });
      ensureOwner();
      const result = await confirmCustomerCheckout(
        username,
        existingSessionId,
        proof.razorpayPaymentId
      );
      ensureOwner();

      if (result.status !== 'COMPLETED' || !verifiedPositive(result.order_id)) {
        throw new Error('Original payment needs further reconciliation.');
      }
      setOrderId(Number(result.order_id));
      setBoutiqueOrderId(boutiqueOrderNumber(result));
      await reload(selected.id);
      setNotice('Original payment recovered. Darzee order confirmed.');
    } catch (reason: any) {
      if (gatewayOpened) {
        setCheckoutRecovery({
          state: 'AUTHORIZATION_PENDING',
          checkout_session_id: existingSessionId,
        });
      }
      setError(
        (reason?.message || 'Original payment outcome is uncertain.') +
          ' Check previous payment; never start another charge.'
      );
    } finally {
      setBusy(false);
    }
  };

  /** Provider-verifies nonpayment before closing; a refresh alone is not proof. */
  const closeOriginal = async () => {
    if (!existingSessionId || !selected || busy) {
      return;
    }

    if (
      !window.confirm(
        'Request cancellation of the original checkout? ' +
          'Pending or authorized payments stay locked until verified.'
      )
    ) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      ensureOwner();
      const result = await cancelCustomerCheckout(username, existingSessionId);
      ensureOwner();
      setCheckoutRecovery(result);
      setRecoveryReady(true);

      if (result.state === 'CANCELLED' || result.state === 'EXPIRED_VERIFIED_UNPAID') {
        setNotice(
          'Original unpaid checkout safely closed. ' +
            'Ask the business to cancel or replace this quotation.'
        );
      } else if (result.state === 'COMPLETED' && result.completed?.order_id) {
        setOrderId(Number(result.completed.order_id));
        setBoutiqueOrderId(boutiqueOrderNumber(result.completed));
        await reload(selected.id);
        setNotice('Your payment already completed; the Darzee order is confirmed.');
      } else {
        setNotice('Original checkout still requires verification: ' + result.state);
      }
    } catch (reason: any) {
      setError(reason?.message || 'Original checkout cannot safely be closed.');
    } finally {
      setBusy(false);
    }
  };

  /**
   * docs/fiza-ai-direct-advance-payment-v1.md
   * One user-initiated Pay click prepares/reuses the locked checkout and
   * starts only a READY_TO_PAY server session. Unknown gateway outcomes
   * require recovery, not an automatic second attempt.
   */
  const pay = async () => {
    if (!selected || !quote || !accepted || busy || orderId) {
      return;
    }

    if (recoveryAction !== 'PAY') {
      setError('Check the original payment before starting another charge.');

      return;
    }

    if (paymentReview && advancePaymentAction(paymentReview.status) !== 'START') {
      setError('An original checkout already exists. Check previous payment instead.');

      return;
    }
    setBusy(true);
    setError('');
    setNotice('');
    let original = paymentReview;
    let gatewayStartAttempted = false;
    try {
      if (!original) {
        original = await prepareLockedAdvance();
        setExistingSessionId(original.checkoutSessionId);
      } else {
        checkQuoteBinding(original, selected);
      }

      if (advancePaymentAction(original.status) !== 'START') {
        await checkExisting(original.checkoutSessionId);
        setNotice('An original checkout already exists. Check its status before any payment.');

        return;
      }

      // All subsequent work uses the original idempotent session; the backend
      // serializes start-payment and prevents a second provider order.
      ensureOwner();
      gatewayStartAttempted = true;
      setCheckoutRecovery({
        state: 'AUTHORIZATION_PENDING',
        checkout_session_id: original.checkoutSessionId,
      });
      const started: PreparedCustomerCheckout = await startCustomerCheckoutPayment(
        username,
        original.checkoutSessionId
      );
      ensureOwner();

      if (
        started.checkout_session_id !== original.checkoutSessionId ||
        started.provider !== original.provider ||
        started.currency !== original.currency ||
        Number(started.amount) !== Number(original.amountDueNow) ||
        started.status !== 'PAYMENT_PENDING'
      ) {
        throw new Error('Gateway payment differs from the approved advance. Do not pay.');
      }

      // The shared payment widget rejects non-test Stripe/Razorpay keys.
      const received = await payMerchantCheckout(started, username, { name: 'Fiza customer' });
      ensureOwner();
      const result = await confirmCustomerCheckout(
        username,
        original.checkoutSessionId,
        received.razorpayPaymentId
      );
      ensureOwner();

      if (result.status !== 'COMPLETED' || !verifiedPositive(result.order_id)) {
        throw new Error(
          'Payment may have been received, but the order is not confirmed. Check previous payment.'
        );
      }
      setOrderId(Number(result.order_id));
      setBoutiqueOrderId(boutiqueOrderNumber(result));
      await reload(selected.id);
      setNotice(
        'Darzee confirmed your advance and normal order. Remaining balance: ' +
          money(Number(result.balance_due ?? original.balanceLater), quote.currency)
      );
    } catch (reason: any) {
      if (gatewayStartAttempted) {
        setCheckoutRecovery({
          state: 'AUTHORIZATION_PENDING',
          checkout_session_id: original?.checkoutSessionId || '',
        });
        setPaymentReview((previous) =>
          previous
            ? { ...previous, status: 'PAYMENT_PENDING' }
            : original
              ? { ...original, status: 'PAYMENT_PENDING' }
              : null
        );
        setError(
          (reason?.message || 'Payment outcome is unknown.') +
            ' Use Check previous payment; never start a second payment.'
        );
      } else {
        setError(reason?.message || 'Unable to prepare the approved advance.');
      }
    } finally {
      setBusy(false);
    }
  };

  // docs/fiza-marketplace-notification-preview-v1.md: preserve background position
  // while a viewport-level approval or checkout dialog is open.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const onlineOrderingPaused = isOnlineOrderingPaused(capabilities);
  const canRequest = Boolean(
    draft &&
      historyLoaded &&
      !existingDraftRequest &&
      verifiedPositive(draft.imageVersionId) &&
      verifiedPositive(draft.serviceId)
  );
  const providers = (capabilities?.providers || []).filter(
    (x): x is Provider => x === 'STRIPE' || x === 'RAZORPAY'
  );
  const imageViews = Array.isArray(source?.views) ? source?.views || [] : [];
  const steps = [
    { name: 'Requested', completed: Boolean(selected) },
    { name: 'Business reviewed', completed: Boolean(selected && selected.status !== 'PENDING') },
    { name: 'Customer accepted', completed: accepted },
    { name: 'Order created', completed: Boolean(selected?.status === 'CHECKED_OUT' || orderId) },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[240] flex items-center justify-center overflow-y-auto bg-black/60 p-2 sm:p-4 md:p-5"
      role="presentation"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Fiza AI design approvals"
        className="relative flex max-h-[calc(100dvh-1rem)] w-full max-w-2xl flex-col overflow-hidden rounded-[24px] bg-white shadow-xl sm:max-h-[calc(100dvh-2rem)] md:max-h-[calc(100dvh-2.5rem)]"
      >
        <header className="flex shrink-0 items-center justify-between border-b border-[#ECE4EE] px-5 py-4">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wide text-[#97789A]">
              Fiza AI x Darzee
            </p>
            <h2 className="mt-1 text-lg font-extrabold text-[#302536]">Design approvals</h2>
            <p className="text-xs text-[#776A7A]">
              {businessName?.trim() || `Business @${username}`} · Customer-specific quotation
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close AI approvals"
            className="rounded-full border border-[#DCD2E0] px-3 py-2 text-sm"
          >
            ✕
          </button>
        </header>
        {quote && selected && (
          <div className="shrink-0 border-b border-[#ECE4EE] bg-[#FBF7FB] px-5 py-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold text-[#785E76]">
                  Merchant quotation · Revision {selected.proposalRevision}
                </p>
                <p className="text-xl font-extrabold text-[#302536]">
                  {money(quote.total, quote.currency)}
                </p>
              </div>
              <div className="text-right text-[11px] text-[#786C7B]">
                <p>Advance: {money(quote.requiredAdvance, quote.currency)}</p>
                <p>Balance: {money(quote.total - quote.requiredAdvance, quote.currency)}</p>
              </div>
            </div>
          </div>
        )}
        <main className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-[#F9F7FA] p-4 md:p-5">
          {onlineOrderingPaused && !orderId && selected?.status !== 'CHECKED_OUT' && (
            <div
              role="status"
              className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"
            >
              <strong>Online ordering temporarily unavailable</strong>
              <p className="mt-1">
                This business is temporarily not accepting new online orders or design requests. You
                can still view existing requests and check previous payments.
              </p>
            </div>
          )}
          {error && (
            <p
              className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
              role="alert"
            >
              {error}
            </p>
          )}
          {notice && (
            <p
              className="rounded-xl border border-purple-200 bg-purple-50 p-3 text-sm text-[#60345B]"
              role="status"
            >
              {notice}
            </p>
          )}
          {draft && existingDraftRequest && (
            <p
              role="status"
              className="rounded-2xl border border-[#E4D9E6] bg-white p-3 text-sm text-[#614861]"
            >
              {existingDraftRequest.status === 'CANCELLED'
                ? 'Request #' +
                  existingDraftRequest.id +
                  ' was cancelled by the business. Open it below and use Request again to send the same design for a fresh quotation.'
                : 'This saved design already has Request #' +
                  existingDraftRequest.id +
                  '. Review its status below instead of submitting again.'}
            </p>
          )}
          {selected && source?.fulfillmentPreference && (
            <p
              role="note"
              className="rounded-xl border border-[#E4D9E6] bg-white p-3 text-xs text-[#6F5B70]"
            >
              Requested fulfillment:{' '}
              {source.fulfillmentPreference === 'DELIVERY' ? 'Delivery' : 'Pickup'}.
              {source.fulfillmentPreference === 'DELIVERY'
                ? ' The merchant must confirm any shipping cost before you accept the quote.'
                : ' No delivery charge is expected for pickup.'}
            </p>
          )}
          {canRequest && (
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <h3 className="text-base font-extrabold">Send your saved design for review</h3>
              <p className="mt-1 text-xs text-[#827488]">
                {draft?.serviceName} · Saved version #{draft?.imageVersionId}. Darzee will calculate
                the configured service and Option prices when you submit. The business reviews
                feasibility and approves the quote. No payment is taken now.
              </p>
              <fieldset className="mt-3 rounded-xl border border-[#E4D9E6] p-3">
                <legend className="text-xs font-semibold">Preferred fulfillment</legend>
                <div className="flex gap-4 text-sm">
                  {(['pickup', 'delivery'] as const).map((choice) => (
                    <label key={choice} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="approval-fulfillment-preference"
                        value={choice}
                        checked={requestFulfillment === choice}
                        onChange={() => setRequestFulfillment(choice)}
                      />
                      {choice === 'pickup' ? 'Pickup' : 'Delivery'}
                    </label>
                  ))}
                </div>
                {requestFulfillment === 'delivery' && (
                  <div className="mt-2 space-y-2">
                    <label className="block text-xs">
                      Delivery address (merchant confirms shipping fee)
                      <select
                        value={requestAddressId || ''}
                        onChange={(event) =>
                          setRequestAddressId(Number(event.target.value) || null)
                        }
                        disabled={savingRequestAddress || addingRequestAddress}
                        className="mt-1 w-full rounded-lg border p-2"
                      >
                        <option value="">Choose a saved address</option>
                        {addresses.map((address) => (
                          <option key={address.id} value={address.id}>
                            {address.label || address.line1 || 'Saved address'}
                            {address.pincode ? ' · ' + address.pincode : ''}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      disabled={busy || savingRequestAddress}
                      onClick={() => setAddingRequestAddress((open) => !open)}
                      className="rounded-lg border border-[#BEA6BA] px-3 py-2 text-xs font-bold text-[#5F3055]"
                    >
                      {addingRequestAddress ? 'Cancel new address' : '+ Add a new delivery address'}
                    </button>
                    {addingRequestAddress && (
                      <section
                        aria-label="New AI approval delivery address"
                        className="space-y-2 rounded-xl border border-[#E4D9E6] bg-[#FCF8FB] p-3"
                      >
                        {(
                          [
                            ['label', 'Address label'],
                            ['contactName', 'Contact name (optional)'],
                            ['line1', 'Street address'],
                            ['line2', 'Apartment / landmark (optional)'],
                            ['city', 'City'],
                            ['state', 'State'],
                            ['pincode', '6-digit India PIN code'],
                          ] as const
                        ).map(([field, label]) => (
                          <label key={field} className="block text-xs">
                            {label}
                            <input
                              value={requestAddressDraft[field]}
                              onChange={(event) =>
                                setRequestAddressDraft((old) => ({
                                  ...old,
                                  [field]: event.target.value,
                                }))
                              }
                              disabled={savingRequestAddress}
                              className="mt-1 w-full rounded-lg border bg-white p-2"
                            />
                          </label>
                        ))}
                        <p className="text-xs text-[#827488]">
                          The address is saved to your verified account for this business before
                          your design request is submitted.
                        </p>
                        <button
                          type="button"
                          disabled={savingRequestAddress || busy}
                          onClick={() => void saveRequestDeliveryAddress()}
                          className="rounded-lg bg-[#5F3055] px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                        >
                          {savingRequestAddress ? 'Saving address…' : 'Save and use this address'}
                        </button>
                      </section>
                    )}
                  </div>
                )}
                <p className="mt-2 text-xs text-[#827488]">
                  {requestFulfillment === 'delivery'
                    ? 'Shipping is not included until the business confirms the rate.'
                    : 'Pickup selected. You can review the merchant quote before acceptance.'}
                </p>
              </fieldset>
              <button
                type="button"
                disabled={
                  busy ||
                  savingRequestAddress ||
                  addingRequestAddress ||
                  (requestFulfillment === 'delivery' && !requestAddressId)
                }
                onClick={() => void send()}
                className="mt-3 w-full rounded-xl bg-[#5F3055] px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
              >
                {busy ? 'Working…' : 'Request business approval'}
              </button>
            </div>
          )}
          <section className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Your requests</h3>
              <button
                type="button"
                disabled={busy || loading}
                onClick={() => {
                  setBusy(true);
                  void list(page)
                    .catch((e: any) => setError(e.message))
                    .finally(() => setBusy(false));
                }}
                className="rounded-xl border px-3 py-1.5 text-xs font-bold"
              >
                Refresh
              </button>
            </div>
            {loading ? (
              <p className="mt-3 text-xs text-[#887B89]">Loading your requests…</p>
            ) : requests.length === 0 ? (
              <p className="mt-3 text-xs text-[#887B89]">No requests for this business yet.</p>
            ) : (
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {requests.map((request) => (
                  <button
                    type="button"
                    key={request.id}
                    disabled={busy}
                    onClick={() => void pick(request.id)}
                    className={
                      'rounded-xl border p-3 text-left text-xs ' +
                      (selected?.id === request.id
                        ? 'border-[#5F3055] bg-[#F8EFF7]'
                        : 'border-[#ECE4EE]')
                    }
                  >
                    <div className="flex justify-between gap-2">
                      <strong>Request #{request.id}</strong>
                      <span>{request.status.replace('_', ' ')}</span>
                    </div>
                    <p className="mt-1 text-[#776A7A]">{date(request.createdAt)}</p>
                  </button>
                ))}
              </div>
            )}
            {totalPages > 1 && (
              <div className="mt-3 flex justify-between text-xs">
                <button
                  type="button"
                  disabled={busy || page === 0}
                  onClick={() => {
                    void list(page - 1).catch((e: any) => setError(e.message));
                  }}
                >
                  Previous
                </button>
                <span>
                  Page {page + 1} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={busy || page + 1 >= totalPages}
                  onClick={() => {
                    void list(page + 1).catch((e: any) => setError(e.message));
                  }}
                >
                  Next
                </button>
              </div>
            )}
          </section>
          {selected && (
            <section className="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-extrabold">Design #{selected.id}</h3>
                <strong className="text-xs text-[#68445E]">
                  {selected.status.replace('_', ' ')}
                </strong>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {steps.map((step, i) => (
                  <div key={step.name} className="text-center">
                    <div
                      className={
                        'h-1.5 rounded ' + (step.completed ? 'bg-[#5F3055]' : 'bg-[#E9E1EA]')
                      }
                    />
                    <p className="mt-1 text-[9px] text-[#877A89]">
                      {i + 1}. {step.name}
                    </p>
                  </div>
                ))}
              </div>
              {imageViews.length > 0 && (
                <div className="flex gap-2 overflow-x-auto">
                  {imageViews
                    .slice(0, 5)
                    .map(
                      (entry: any, i: number) =>
                        previewImage(entry?.imageUrl) && (
                          <img
                            key={String(entry.imageVersionId || i)}
                            src={previewImage(entry.imageUrl) || undefined}
                            alt={'Approved design reference ' + (i + 1)}
                            className="h-32 w-28 shrink-0 rounded-xl border object-contain"
                            loading="lazy"
                          />
                        )
                    )}
                </div>
              )}
              {selected.status === 'PENDING' && (
                <div className="rounded-xl bg-[#F6F1F7] p-3 text-sm text-[#6B5268] space-y-2">
                  <p>
                    Waiting for the business to approve the submitted design. No order or payment
                    exists yet.
                  </p>
                  {submittedPrice && (
                    <>
                      <div className="flex justify-between gap-3">
                        <span>Price calculated by Darzee at submission</span>
                        <strong>
                          {submittedPrice.total != null && submittedPrice.currency
                            ? money(submittedPrice.total, submittedPrice.currency)
                            : 'Needs merchant review'}
                        </strong>
                      </div>
                      {submittedPrice.materialsSubtotal != null &&
                        submittedPrice.materialsSubtotal > 0 && (
                          <div className="space-y-1 text-xs">
                            <div className="flex justify-between gap-2">
                              <span>Service and Options</span>
                              <strong>
                                {submittedPrice.serviceBaseSubtotal != null
                                  ? money(
                                      submittedPrice.serviceBaseSubtotal +
                                        (submittedPrice.optionsPrice || 0),
                                      submittedPrice.currency || 'INR'
                                    )
                                  : 'Review needed'}
                              </strong>
                            </div>
                            <div className="flex justify-between gap-2">
                              <span>Purchased products</span>
                              <strong>
                                {money(
                                  submittedPrice.materialsSubtotal,
                                  submittedPrice.currency || 'INR'
                                )}
                              </strong>
                            </div>
                            <p>Tax on purchased products requires merchant confirmation.</p>
                          </div>
                        )}
                      <p className="text-xs">
                        {submittedPrice.ready
                          ? 'Configured service and Option prices included. Pickup only; delivery is not included.'
                          : 'Business confirmation needed: ' +
                            submittedPrice.needsConfirmation.join(', ')}
                      </p>
                    </>
                  )}
                </div>
              )}
              {selected.status === 'CANCELLED' && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                  <strong>Proposal cancelled by business</strong>
                  <p className="mt-1">
                    {selected.decisionReason || 'Contact the business for a new proposal.'}
                  </p>
                  <p className="mt-1">
                    This quotation can no longer be accepted or used for checkout. You can request a
                    new quotation for the same saved design.
                  </p>
                  <button
                    type="button"
                    onClick={() => void requestAgain()}
                    disabled={busy}
                    className="mt-3 rounded-xl bg-[#5F3055] px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
                  >
                    {busy ? 'Submitting new request…' : 'Request again with this design'}
                  </button>
                </div>
              )}
              {selected.status === 'REJECTED' && (
                <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
                  The business could not approve this request:{' '}
                  {selected.decisionReason || 'No reason provided'}
                </p>
              )}
              {['APPROVED', 'CHECKED_OUT'].includes(selected.status) &&
                (quote ? (
                  <div className="space-y-3">
                    <h4 className="font-extrabold">
                      Merchant quotation · Revision {selected.proposalRevision}
                    </h4>
                    {selected.proposalRevision > 1 && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                        The business has sent an updated proposal. Review these terms and accept the
                        latest version before checkout. Earlier acceptance does not carry forward.
                        {previousProposalTotal(quote) != null && (
                          <p className="mt-1 font-semibold">
                            Previous total: {money(previousProposalTotal(quote)!, quote.currency)} →
                            Updated total: {money(quote.total, quote.currency)}
                          </p>
                        )}
                      </div>
                    )}
                    {(
                      [
                        [
                          'Service and Options',
                          quote.serviceSubtotal != null ? quote.serviceSubtotal : quote.subtotal,
                        ],
                        ...(quote.materialsSubtotal != null && quote.materialsSubtotal > 0
                          ? ([['Purchased products', quote.materialsSubtotal]] as Array<
                              [string, number]
                            >)
                          : []),
                        ['Tax', quote.tax],
                        ['Delivery', quote.delivery],
                        ['Discount', -quote.discount],
                        ['Final agreed price', quote.total],
                        ['Advance requested', quote.requiredAdvance],
                        ['Balance after advance', quote.total - quote.requiredAdvance],
                      ] as Array<[string, number]>
                    ).map(([label, amount]) => (
                      <div
                        key={label}
                        className="flex justify-between gap-3 border-b border-[#F3EBF4] py-1 text-sm"
                      >
                        <span>{label}</span>
                        <strong>{money(amount, quote.currency)}</strong>
                      </div>
                    ))}
                    {selected.status === 'APPROVED' && (
                      <BusinessPolicies key={username} username={username} />
                    )}
                    {quote.fulfillmentType === 'DELIVERY' && (
                      <div className="rounded-xl bg-[#F8F2F9] p-3 text-xs text-[#5E4C63]">
                        <strong>Merchant-approved delivery</strong>
                        <p className="mt-1">
                          Shiprocket · Destination PIN {quote.destinationPincode}
                          {' · '}Paid by{' '}
                          {quote.deliveryPayer === 'CUSTOMER' ? 'customer' : 'business'}
                        </p>
                        <p className="mt-1">
                          The approved saved address and courier charge are locked. Changing the
                          delivery address requires a new proposal.
                        </p>
                      </div>
                    )}
                    {Array.isArray(quote.extraPrices) && quote.extraPrices.length > 0 && (
                      <section className="rounded-xl border border-[#e9deeb] p-3">
                        <h5 className="mb-2 text-xs font-bold">
                          Extra prices (included in subtotal)
                        </h5>
                        {quote.extraPrices
                          .filter(
                            (line) => typeof line.name === 'string' && Number.isFinite(line.amount)
                          )
                          .map((line, index) => (
                            <div key={index} className="flex justify-between text-xs">
                              <span>{line.name}</span>
                              <strong>{money(line.amount, quote.currency)}</strong>
                            </div>
                          ))}
                      </section>
                    )}
                    {Array.isArray(quote.taxes) && quote.taxes.length > 0 && (
                      <section className="rounded-xl border border-[#e9deeb] p-3">
                        <h5 className="mb-2 text-xs font-bold">
                          Tax breakdown (included in tax total)
                        </h5>
                        {quote.taxes
                          .filter(
                            (line) =>
                              typeof line.name === 'string' &&
                              Number.isFinite(line.percentage) &&
                              Number.isFinite(line.amount)
                          )
                          .map((line, index) => (
                            <div key={index} className="flex justify-between text-xs">
                              <span>
                                {line.name} · {line.percentage}%
                              </span>
                              <strong>{money(line.amount, quote.currency)}</strong>
                            </div>
                          ))}
                      </section>
                    )}
                    {quote.instructions && (
                      <p className="whitespace-pre-wrap rounded-xl bg-[#F9F6FA] p-3 text-xs">
                        Merchant instructions: {quote.instructions}
                      </p>
                    )}
                    {Array.isArray(quote.materials) && quote.materials.length > 0 && (
                      <div>
                        <h5 className="mb-1 text-xs font-bold">Approved materials</h5>
                        {quote.materials.map((m, i) => (
                          <div
                            key={i}
                            className="flex justify-between gap-3 text-xs text-[#766879]"
                          >
                            <span>
                              {m.mode === 'CUSTOMER_SUPPLIED'
                                ? 'Customer-supplied material'
                                : m.productName || 'Merchant fabric'}
                              {m.variantName ? ' · ' + m.variantName : ''} · Qty{' '}
                              {m.quantityDecimal ?? m.quantity ?? 1}
                              {m.quantityDecimal != null && m.quantityUnit
                                ? ' ' + m.quantityUnit
                                : ''}
                            </span>
                            <strong>
                              {m.mode === 'PURCHASE' &&
                              m.quantityDecimal != null &&
                              m.lineSubtotal != null
                                ? money(m.lineSubtotal, quote.currency)
                                : m.mode === 'PURCHASE' && m.unitPrice != null
                                  ? money(m.unitPrice * (m.quantity || 1), quote.currency)
                                  : 'Not charged'}
                            </strong>
                          </div>
                        ))}
                      </div>
                    )}
                    {approvedOptionRows(quote).length > 0 && (
                      <div className="space-y-2 rounded-xl border border-[#e9deeb] p-3">
                        <h5 className="mb-1 text-xs font-bold">Merchant-approved Options</h5>
                        <p className="text-xs text-[#766879]">
                          These are the business&apos;s final selected Options and charges for this
                          approved revision.
                        </p>
                        {approvedOptionRows(quote).map((option, index) => (
                          <div
                            key={option.pieceId + '-' + option.origin_id + '-' + index}
                            className="rounded-lg bg-[#F9F6FA] p-2 text-xs"
                          >
                            <div className="flex justify-between gap-2">
                              <span>
                                <strong>{option.label}</strong> · {option.values.join(', ')}
                              </span>
                              <strong>{money(option.price, quote.currency)}</strong>
                            </div>
                            {Object.values(option.image_urls || {}).map((image, idx) => {
                              const url = previewImage(image.image_url);

                              return url ? (
                                <img
                                  key={idx}
                                  alt={option.label}
                                  src={url}
                                  loading="lazy"
                                  className="mt-2 h-20 w-20 rounded object-contain"
                                />
                              ) : null;
                            })}
                          </div>
                        ))}
                      </div>
                    )}
                    {quote.options && Object.keys(quote.options).length > 0 && (
                      <details className="rounded-xl border border-[#e9deeb] p-3">
                        <summary className="cursor-pointer text-xs font-bold">
                          Original customer-requested Options
                        </summary>
                        {Object.entries(quote.options).map(([key, value]) => (
                          <p key={key} className="mt-1 text-xs text-[#766879]">
                            {key}: {String(value)}
                          </p>
                        ))}
                      </details>
                    )}
                    {!accepted && selected.status === 'APPROVED' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void acceptQuote()}
                        className="w-full rounded-xl bg-[#5F3055] px-4 py-3 text-sm font-extrabold text-white disabled:opacity-50"
                      >
                        Accept this exact proposal
                      </button>
                    )}
                    {accepted && selected.status !== 'CHECKED_OUT' && (
                      <div className="space-y-3 rounded-xl border border-[#E7DDEA] p-3">
                        <p className="text-xs font-bold text-[#5F3055]">
                          Proposal accepted · Set fulfilment
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          {(quote.fulfillmentType === 'DELIVERY'
                            ? (['delivery'] as const)
                            : quote.fulfillmentType === 'PICKUP' ||
                                quote.fulfillmentAssumption === 'PICKUP_ONLY'
                              ? (['pickup'] as const)
                              : (['pickup', 'delivery'] as const)
                          ).map((item) => (
                            <button
                              type="button"
                              key={item}
                              disabled={busy || !!paymentReview}
                              aria-pressed={fulfilment === item}
                              onClick={() => {
                                setFulfilment(item);
                                setPaymentReview(null);
                              }}
                              className={
                                'rounded-xl border p-2.5 text-xs font-bold ' +
                                (fulfilment === item
                                  ? 'border-[#5F3055] bg-[#F6EFF7]'
                                  : 'border-[#E7DDEA]')
                              }
                            >
                              {item === 'pickup' ? 'Pickup' : 'Delivery'}
                            </button>
                          ))}
                        </div>
                        {fulfilment === 'delivery' && (
                          <label className="block text-xs font-bold">
                            Saved delivery address
                            <select
                              disabled={
                                busy || !!paymentReview || quote.fulfillmentType === 'DELIVERY'
                              }
                              value={
                                quote.fulfillmentType === 'DELIVERY'
                                  ? quote.deliveryAddressId || ''
                                  : addressId || ''
                              }
                              onChange={(e) => setAddressId(Number(e.target.value) || null)}
                              className="mt-2 w-full rounded-xl border p-3 text-sm"
                            >
                              <option value="">Choose saved address</option>
                              {addresses.map((a) => (
                                <option key={a.id} value={a.id}>
                                  {a.label || 'Address'} · {a.line1 || ''} · {a.city || ''}{' '}
                                  {a.pincode || ''}
                                </option>
                              ))}
                            </select>
                            <p className="mt-2 font-normal text-[#837588]">
                              {quote.fulfillmentType === 'DELIVERY'
                                ? 'This saved address is part of the locked merchant quotation. Changes require a new proposal.'
                                : 'Add a new address in regular Fiza checkout before using this screen.'}
                            </p>
                          </label>
                        )}
                        {quote.requiredAdvance === 0 ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void submitZero()}
                            className="w-full rounded-xl bg-[#5F3055] p-3 text-sm font-bold text-white disabled:opacity-50"
                          >
                            Confirm order · Pay later
                          </button>
                        ) : (
                          <>
                            <label className="block text-xs font-bold">
                              Pay advance securely
                              <select
                                value={provider}
                                disabled={busy || !!paymentReview}
                                onChange={(e) => setProvider(e.target.value as Provider)}
                                className="mt-2 w-full rounded-xl border p-3 text-sm"
                              >
                                {providers.map((p) => (
                                  <option key={p} value={p}>
                                    {p === 'STRIPE' ? 'Stripe' : 'Razorpay'}
                                  </option>
                                ))}
                                {!providers.length && <option value="">No online provider</option>}
                              </select>
                            </label>
                            <div className="space-y-3 rounded-xl bg-[#F8F2F8] p-3 text-xs">
                              <p>
                                <strong>Advance due now:</strong>{' '}
                                {money(quote.requiredAdvance, quote.currency)}
                              </p>
                              <p>
                                <strong>Final total:</strong> {money(quote.total, quote.currency)}
                              </p>
                              <p>
                                <strong>Remaining after payment:</strong>{' '}
                                {money(quote.total - quote.requiredAdvance, quote.currency)}
                              </p>
                              {!recoveryReady && (
                                <p role="status" className="text-[#76576F]">
                                  Checking original payment status. Payment is locked until
                                  verified.
                                </p>
                              )}
                              {recoveryAction === 'PAY' && (
                                <button
                                  type="button"
                                  disabled={busy || !providers.includes(provider)}
                                  onClick={() => void pay()}
                                  className="w-full rounded-xl bg-[#5F3055] p-3 text-sm font-bold text-white disabled:opacity-50"
                                >
                                  Pay advance securely ·{' '}
                                  {money(quote.requiredAdvance, quote.currency)}
                                </button>
                              )}
                              {recoveryAction === 'RESUME' && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => void resumeOriginal()}
                                  className="w-full rounded-xl bg-[#5F3055] p-3 text-sm font-bold text-white disabled:opacity-50"
                                >
                                  Resume original payment
                                </button>
                              )}
                              {recoveryAction === 'WAIT' && recoveryReady && (
                                <p role="status" className="text-[#76576F]">
                                  Payment still needs verification. Do not start another charge.
                                </p>
                              )}
                              {recoveryAction === 'CLOSED' && (
                                <p role="status" className="text-[#76576F]">
                                  Original checkout closed. Ask the merchant for a replacement
                                  quote.
                                </p>
                              )}
                              {recoveryAction === 'SUPPORT' && (
                                <p role="alert" className="text-rose-800">
                                  Payment needs merchant/support reconciliation before another
                                  checkout.
                                </p>
                              )}
                              {existingSessionId &&
                                (recoveryAction === 'PAY' || recoveryAction === 'RESUME') && (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void closeOriginal()}
                                    className="w-full rounded-xl border p-2 text-xs font-bold text-[#5F3055] disabled:opacity-50"
                                  >
                                    Request safe cancellation of original checkout
                                  </button>
                                )}
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void checkPayment()}
                                className="w-full rounded-xl border border-[#5F3055] p-3 text-sm font-bold text-[#5F3055] disabled:opacity-50"
                              >
                                Check previous payment / Recover order
                              </button>
                              <p className="text-[#7E6B7F]">
                                Your advance is charged only after you approve it in the secure
                                payment gateway. An unknown payment outcome must be recovered before
                                any new attempt.
                              </p>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">
                    The saved quotation does not match the approved terms. Reload before accepting
                    or paying.
                  </p>
                ))}
              {(selected.status === 'CHECKED_OUT' || orderId) && (
                <p className="rounded-xl bg-emerald-50 p-3 text-sm font-bold text-emerald-800">
                  Darzee order confirmed
                  {boutiqueOrderId ? ' · Boutique order #' + boutiqueOrderId : ''}. You can now
                  follow fulfilment and payments in My Orders.
                </p>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => void pick(selected.id)}
                className="w-full rounded-xl border border-[#E1D4E2] p-3 text-xs font-bold"
              >
                Refresh latest merchant decision
              </button>
            </section>
          )}
        </main>
        <footer className="shrink-0 border-t border-[#EEE5EE] bg-white p-4 text-center text-[11px] text-[#8E7C90]">
          Only Darzee can confirm payment and order status. Customer acceptance alone is not
          payment.
        </footer>
      </section>
    </div>,
    document.body
  );
}
