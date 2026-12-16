import { catalogPriceLabel } from './catalogPrice';

describe('customer-safe Darzee catalog price labels', () => {
  it('displays configured business currencies rather than assuming INR', () => {
    expect(catalogPriceLabel({ price: 100 }, 'USD')).toContain('$100');
    expect(catalogPriceLabel({ base_price: 1000 }, 'INR')).toContain('₹1,000');
    expect(catalogPriceLabel({ price: 100 }, 'EUR')).toContain('€100');
  });

  it('uses the public catalog min/max price range for products and services', () => {
    expect(catalogPriceLabel({ price: 0, min_value: 100, max_value: 180 }, 'USD')).toBe(
      'From $100.00'
    );
    expect(catalogPriceLabel({ basePrice: 700, minValue: 700, maxValue: 1200 }, 'INR')).toContain(
      'From ₹700'
    );
    expect(catalogPriceLabel({ price: 0, max_value: 450 }, 'USD')).toBe('Up to $450.00');
  });

  it('uses a valid base price when a listing price is zero', () => {
    expect(catalogPriceLabel({ price: 0, base_price: 28000 }, 'INR')).toContain('₹28,000');
    expect(catalogPriceLabel({ price: null, basePrice: 125 }, 'USD')).toContain('$125');
  });

  it('does not mislabel an existing positive price as price on request', () => {
    expect(catalogPriceLabel({ price: 4000 }, null)).toBe('Currency unavailable');
    expect(catalogPriceLabel({ price: 0, min_value: 0, max_value: 0 }, 'USD')).toBe(
      'Price unavailable'
    );
  });

  it('accepts published catalog post price snapshots', () => {
    expect(catalogPriceLabel({ catalogPrice: 2499 }, 'INR')).toContain('₹2,499');
  });
});
