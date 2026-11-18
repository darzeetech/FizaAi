import { trackingCustomerE164 } from './trackingCustomerPhone';

describe('Tracking customer OTP phone prefill', () => {
  test.each(['', ' ', '+91', '91', '+1', '1', '000', 'not a phone'])(
    'does not treat %s as customer identity',
    (phone) => expect(trackingCustomerE164(phone)).toBeNull()
  );

  test('accepts Indian full country + number from order invoice', () => {
    expect(trackingCustomerE164('+919876543210')).toBe('+919876543210');
    expect(trackingCustomerE164('919876543210')).toBe('+919876543210');
  });

  test('supports valid US international phone as well', () => {
    expect(trackingCustomerE164('+16175550100')).toBe('+16175550100');
  });

  test('prefills Indian national number only with India as fallback', () => {
    expect(trackingCustomerE164('9876543210')).toBe('+919876543210');
  });
});
