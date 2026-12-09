import { commerceEnvironment, commercePaymentKeyAllowed } from './commerceEnvironment';

const stage = 'https://backend.stage.darzeeapp.com/';
const production = 'https://backend.darzeeapp.com/';

describe('commerce environment', () => {
  it('accepts only official HTTPS API origins', () => {
    expect(commerceEnvironment(stage)).toBe('stage');
    expect(commerceEnvironment(production)).toBe('production');
    expect(commerceEnvironment('http://backend.darzeeapp.com')).toBeNull();
    expect(commerceEnvironment('https://backend.darzeeapp.com.example.org')).toBeNull();
    expect(commerceEnvironment('https://backend.darzeeapp.com:444')).toBeNull();
    expect(commerceEnvironment('https://backend.darzeeapp.com/other')).toBeNull();
    expect(commerceEnvironment('https://user@backend.darzeeapp.com')).toBeNull();
  });

  it('accepts explicit server-authorized LIVE keys on the staging API', () => {
    expect(commercePaymentKeyAllowed('RAZORPAY', 'rzp_live_abc', stage, 'LIVE')).toBe(true);
    expect(commercePaymentKeyAllowed('STRIPE', 'pk_live_abc', stage, 'LIVE')).toBe(true);
    expect(commercePaymentKeyAllowed('RAZORPAY', 'rzp_test_abc', stage, 'LIVE')).toBe(false);
    expect(commercePaymentKeyAllowed('STRIPE', 'pk_live_abc', stage, 'TEST')).toBe(false);
    expect(commercePaymentKeyAllowed('STRIPE', 'rzp_live_abc', stage, 'LIVE')).toBe(false);
    expect(commercePaymentKeyAllowed('STRIPE', 'pk_live_abc', stage, 'UNKNOWN')).toBe(false);
    expect(commercePaymentKeyAllowed('STRIPE', 'pk_live_abc', stage, null)).toBe(false);
    const untrusted = 'https://example.org';
    expect(commercePaymentKeyAllowed('STRIPE', 'pk_live_abc', untrusted, 'LIVE')).toBe(false);
  });

  it('accepts live production keys and test staging keys', () => {
    expect(commercePaymentKeyAllowed('RAZORPAY', 'rzp_live_abc', production)).toBe(true);
    expect(commercePaymentKeyAllowed('STRIPE', 'pk_live_abc', production)).toBe(true);
    expect(commercePaymentKeyAllowed('RAZORPAY', 'rzp_test_abc', stage)).toBe(true);
    expect(commercePaymentKeyAllowed('STRIPE', 'pk_test_abc', stage)).toBe(true);
    expect(commercePaymentKeyAllowed('RAZORPAY', 'rzp_test_abc', production)).toBe(false);
    expect(commercePaymentKeyAllowed('STRIPE', 'pk_live_abc', stage)).toBe(false);
  });
});
