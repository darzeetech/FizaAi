import { receivingMethods, safeReceivingLink } from './ManualPaymentMethods';

test('keeps custom merchant order and avoids duplicate legacy UPI', () => {
  const methods = receivingMethods(
    [
      { display_name: 'Merchant QR', payment_mode: 'UPI', payment_identifier: 'shop@upi' },
      { display_name: 'Bank', payment_mode: 'BANK_TRANSFER', payment_identifier: '1234' },
    ],
    'upi://pay?pa=shop%40upi'
  );
  expect(methods.map((method) => method.display_name)).toEqual(['Merchant QR', 'Bank']);
});

test('keeps legacy UPI and rejects invalid links and gateway modes', () => {
  expect(receivingMethods([], 'upi://pay?pa=shop%40upi')).toHaveLength(1);
  expect(
    receivingMethods([
      { display_name: 'Stripe', payment_mode: 'STRIPE', payment_link: 'https://example.com' },
    ])
  ).toHaveLength(0);
  expect(safeReceivingLink('javascript:alert(1)')).toBe('');
});
