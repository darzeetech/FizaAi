import { advancePaymentAction, originalCheckoutAction } from './advancePaymentAction';

test('only an original READY_TO_PAY session may start the gateway', () => {
  expect(advancePaymentAction('READY_TO_PAY')).toBe('START');
  expect(advancePaymentAction('PAYMENT_PENDING')).toBe('RECOVER');
  expect(advancePaymentAction('COMPLETED')).toBe('RECOVER');
  expect(advancePaymentAction('EXPIRED')).toBe('RECOVER');
  expect(advancePaymentAction('FAILED')).toBe('RECOVER');
  expect(advancePaymentAction('')).toBe('RECOVER');
});

test('a refreshed gateway must reopen only the provider-verified original session', () => {
  expect(originalCheckoutAction('NOT_STARTED')).toBe('PAY');
  expect(originalCheckoutAction('REVIEW_QUOTE')).toBe('PAY');
  expect(originalCheckoutAction('RESUME_ORIGINAL')).toBe('RESUME');
  expect(originalCheckoutAction('AUTHORIZATION_PENDING')).toBe('WAIT');
  expect(originalCheckoutAction('EXPIRED_OR_UNAVAILABLE')).toBe('WAIT');
  expect(originalCheckoutAction('PAYMENT_PENDING')).toBe('WAIT');
  expect(originalCheckoutAction('CAPTURED_NEEDS_SUPPORT')).toBe('SUPPORT');
  expect(originalCheckoutAction('MANUAL_REVIEW')).toBe('SUPPORT');
  expect(originalCheckoutAction('CANCELLED')).toBe('CLOSED');
  expect(originalCheckoutAction('EXPIRED_VERIFIED_UNPAID')).toBe('CLOSED');
  expect(originalCheckoutAction('COMPLETED')).toBe('COMPLETE');
  expect(originalCheckoutAction('')).toBe('WAIT');
});
