import {
  publicMerchantProfileCurrency,
  resolvePublicLinkedService,
} from './usePublicBusinessStudioService';

describe('verified public Business Studio catalog service', () => {
  const service = {
    id: 173,
    outfit_name: 'Made to order suit',
    base_price: 2500,
    currency: 'INR',
    is_active: true,
  };

  const stageSuit = {
    id: 190,
    outfit_name: "3 Piece Men's Suit (Waist Coat, Blazer, Trouser)",
    min_value: 8100,
    max_value: 9250,
    pieces: 3,
    measurement_count: 18,
    stitch_options_count: 33,
    outfit_pieces: [
      { id: 18, name: 'Blazer' },
      { id: 13, name: 'Waist coat' },
      { id: 6, name: 'Pants' },
    ],
  };

  it('shows a real price only when the exact public service ID matches', () => {
    const result = resolvePublicLinkedService({ data: { service } }, 173);
    expect(result?.serviceId).toBe(173);
    expect(result?.priceLabel).toContain('2,500');
  });

  it('resolves the stage three-piece suit from public merchant currency, not customer locale', () => {
    const result = resolvePublicLinkedService(stageSuit, 190, 'INR');
    expect(result).toEqual({
      serviceId: 190,
      priceLabel: 'From ₹8,100.00',
      priceRangeLabel: '₹8,100.00 – ₹9,250.00',
    });
  });

  it('does not invent INR when the service range lacks currency', () => {
    const result = resolvePublicLinkedService(stageSuit, 190);
    expect(result).toEqual({ serviceId: 190, priceLabel: null });
  });

  it('reads merchant-configured currency from an explicitly scoped public profile', () => {
    const profile = {
      status: true,
      data: {
        base_info: { user_name: 'backend12345' },
        commerce: { currency: 'INR' },
      },
    };
    // A public merchant may expose currency even if boutique ID isn't in the
    // profile. Currency alone NEVER enables a checkout route.
    expect(publicMerchantProfileCurrency(profile, 'backend12345')).toBe('INR');
    expect(publicMerchantProfileCurrency(profile, 'differentmerchant')).toBeNull();
  });

  it('recognizes a currency in a public base-info field without guessing', () => {
    expect(
      publicMerchantProfileCurrency(
        {
          status: true,
          data: { base_info: { user_name: 'backend12345', currency: 'USD' } },
        },
        'backend12345'
      )
    ).toBe('USD');
  });

  it('rejects missing, invalid, mismatched or failed public profile currency responses', () => {
    expect(
      publicMerchantProfileCurrency(
        {
          status: false,
          data: { commerce: { currency: 'INR' } },
        },
        'backend12345'
      )
    ).toBeNull();
    expect(
      publicMerchantProfileCurrency(
        {
          status: true,
          data: { base_info: { user_name: 'someoneelse' }, commerce: { currency: 'INR' } },
        },
        'backend12345'
      )
    ).toBeNull();
    expect(publicMerchantProfileCurrency({ data: { commerce: {} } }, 'backend12345')).toBeNull();
    expect(publicMerchantProfileCurrency(null, 'backend12345')).toBeNull();
  });

  it('prefers a real service currency to the profile fallback', () => {
    expect(
      resolvePublicLinkedService(
        {
          ...service,
          currency: 'USD',
        },
        173,
        'INR'
      )?.priceLabel
    ).toContain('$2,500');
  });

  it('rejects an explicit catalog ID mismatch rather than displaying a price or reviews', () => {
    expect(resolvePublicLinkedService({ service }, 174)).toBeNull();
  });

  it('fails closed for hidden and deleted services', () => {
    expect(resolvePublicLinkedService({ ...service, is_public: false }, 173, 'INR')).toBeNull();
    expect(resolvePublicLinkedService({ ...service, is_active: false }, 173, 'INR')).toBeNull();
    expect(resolvePublicLinkedService({ ...service, is_deleted: true }, 173, 'INR')).toBeNull();
  });

  it('keeps valid but unpriced services reviewable without inventing a catalog price', () => {
    const result = resolvePublicLinkedService(
      {
        ...service,
        base_price: 0,
      },
      173
    );
    expect(result).toEqual({ serviceId: 173, priceLabel: null });
  });

  it('refuses empty service bodies and invalid IDs', () => {
    expect(resolvePublicLinkedService({}, 173)).toBeNull();
    expect(resolvePublicLinkedService({ ...service }, 0)).toBeNull();
    expect(resolvePublicLinkedService({ data: { service: null } }, -1)).toBeNull();
  });

  it('does not derive a price from a saved private AI recipe', () => {
    expect(
      resolvePublicLinkedService(
        {
          businessStudio: {
            schema: 1,
            username: 'merchant1',
            serviceId: 173,
            price: 9999,
          },
        },
        173
      )
    ).toBeNull();
  });
});
