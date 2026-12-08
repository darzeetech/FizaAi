import { getVerifiedFizaPhone, isSameFizaPhone } from './verifiedFizaIdentity';

describe('Fiza profile verified identity', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  const makeToken = (claims: Record<string, unknown>) =>
    ['header', window.btoa(JSON.stringify(claims)), 'signature'].join('.');

  it('recovers verified phone from a backend JWT after refresh', () => {
    const token = makeToken({ dial_code: '+1', phone_number: '2025550123' });
    window.localStorage.setItem('userToken', JSON.stringify(token));
    expect(getVerifiedFizaPhone()).toBe('+12025550123');
  });

  it('rejects missing or malformed token claims', () => {
    expect(getVerifiedFizaPhone()).toBe('');
    window.localStorage.setItem(
      'userToken',
      JSON.stringify(makeToken({ phone_number: '2025550123' }))
    );
    expect(getVerifiedFizaPhone()).toBe('');
  });

  it('compares phone identity without formatting differences', () => {
    expect(isSameFizaPhone('+1 2025550123', '+12025550123')).toBe(true);
    expect(isSameFizaPhone('+12025550123', '+12025550124')).toBe(false);
    expect(isSameFizaPhone('', '+12025550124')).toBe(false);
  });
});
