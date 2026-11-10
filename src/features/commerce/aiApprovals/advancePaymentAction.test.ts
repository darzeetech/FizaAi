import { advancePaymentAction } from './advancePaymentAction';

test('only an original READY_TO_PAY session may start the gateway', () => {
  expect(advancePaymentAction('READY_TO_PAY')).toBe('START');
  expect(advancePaymentAction('PAYMENT_PENDING')).toBe('RECOVER');
  expect(advancePaymentAction('COMPLETED')).toBe('RECOVER');
  expect(advancePaymentAction('EXPIRED')).toBe('RECOVER');
  expect(advancePaymentAction('FAILED')).toBe('RECOVER');
  expect(advancePaymentAction('')).toBe('RECOVER');
});
