import {
  readCheckoutRecovery,
  saveCheckoutRecovery,
  clearCheckoutRecovery,
  listCheckoutRecoveries,
} from './checkoutRecovery';

describe('checkout recovery never discards paid sessions on a new cart', () => {
  const username = 'staging-merchant';
  beforeEach(() => window.sessionStorage.clear());
  it('preserves saved payment reference and old item IDs for status verification', () => {
    saveCheckoutRecovery(username, {
      idempotencyKey: 'original-key',
      checkoutSessionId: 'original-session',
      razorpayPaymentId: 'test_payment_reference',
      paymentCompleted: true,
      itemLineIds: ['old-cart-item'],
      createdAt: 1,
    });
    const pointer = listCheckoutRecoveries().find((row) => row.username === username);
    expect(pointer?.recovery.checkoutSessionId).toBe('original-session');
    const saved = readCheckoutRecovery(username);
    expect(saved?.itemLineIds).toEqual(['old-cart-item']);
    expect(saved?.checkoutSessionId).toBe('original-session');
    expect(saved?.paymentCompleted).toBe(true);
    expect(saved?.razorpayPaymentId).toBe('test_payment_reference');
    clearCheckoutRecovery(username);
    expect(readCheckoutRecovery(username)).toBeNull();
  });
});
