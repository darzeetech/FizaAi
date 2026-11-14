import { merchantMoney, normalizedBusinessCurrency } from './businessCurrency';

describe('merchant configured currency', () => {
  it('uses currency from merchant settings, never the phone locale', () => {
    expect(normalizedBusinessCurrency('USD')).toBe('USD');
    expect(normalizedBusinessCurrency('EUR')).toBe('EUR');
    expect(normalizedBusinessCurrency('INR')).toBe('INR');
    expect(normalizedBusinessCurrency('₹')).toBe('INR');
    expect(merchantMoney(19.99, 'USD')).toContain('$19.99');
    expect(merchantMoney(1000, 'INR')).toContain('₹');
    expect(merchantMoney(1000, 'EUR')).toContain('€');
  });

  it('fails closed when a real boutique has no configured currency', () => {
    expect(normalizedBusinessCurrency(undefined)).toBeNull();
    expect(normalizedBusinessCurrency('')).toBeNull();
    expect(merchantMoney(500, null)).toBe('Currency unavailable');
  });
});
