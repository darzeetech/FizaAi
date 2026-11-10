/**
 * docs/fiza-ai-direct-advance-payment-v1.md
 * One original payment session per accepted AI approval. A pending, expired,
 * unknown, or completed session must NOT open a second gateway attempt.
 */
export function advancePaymentAction(status: string): 'START' | 'RECOVER' {
  return status === 'READY_TO_PAY' ? 'START' : 'RECOVER';
}
