/**
 * docs/fiza-ai-direct-advance-payment-v1.md
 * One original payment session per accepted AI approval. A pending, expired,
 * unknown, or completed session must NOT open a second gateway attempt.
 */
export function advancePaymentAction(status: string): 'START' | 'RECOVER' {
  return status === 'READY_TO_PAY' ? 'START' : 'RECOVER';
}

/**
 * Provider-authoritative recovery state; only RESUME_ORIGINAL may reopen the
 * SAME provider order, never start a new one.
 * docs/fiza-ai-approval-checkout-recovery-v1.md
 */
export function originalCheckoutAction(
  state: string
): 'PAY' | 'RESUME' | 'WAIT' | 'CLOSED' | 'COMPLETE' | 'SUPPORT' {
  if (state === 'NOT_STARTED' || state === 'REVIEW_QUOTE') {
    return 'PAY';
  }

  if (state === 'RESUME_ORIGINAL') {
    return 'RESUME';
  }

  if (state === 'COMPLETED') {
    return 'COMPLETE';
  }

  if (state === 'CANCELLED' || state === 'EXPIRED_VERIFIED_UNPAID') {
    return 'CLOSED';
  }

  if (state === 'MANUAL_REVIEW' || state === 'CAPTURED_NEEDS_SUPPORT') {
    return 'SUPPORT';
  }

  return 'WAIT';
}
