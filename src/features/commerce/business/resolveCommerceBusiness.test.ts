import { resolveCommerceBusiness } from './resolveCommerceBusiness';

describe('resolveCommerceBusiness', () => {
  it('activates customer-safe commerce only when the full embedded contract is explicit', () => {
    expect(
      resolveCommerceBusiness({
        port_folio_id: 25,
        base_info: { user_name: 'backend12345' },
        commerce: {
          boutique_id: 121,
          enabled: true,
          customer_safe: true,
          currency: 'USD',
        },
      })
    ).toEqual({
      portfolioId: 25,
      username: 'backend12345',
      boutiqueId: 121,
      currency: 'USD',
      commerceEnabled: true,
      customerSafe: true,
      source: 'embedded-commerce',
    });
  });

  it('fails closed when enabled is missing', () => {
    const result = resolveCommerceBusiness({
      port_folio_id: 25,
      base_info: { user_name: 'backend12345' },
      commerce: {
        boutique_id: 121,
        customer_safe: true,
      },
    });

    expect(result.boutiqueId).toBe(121);
    expect(result.commerceEnabled).toBe(false);
    expect(result.customerSafe).toBe(true);
  });

  it('fails closed when customer_safe is missing', () => {
    const result = resolveCommerceBusiness({
      port_folio_id: 25,
      base_info: { user_name: 'backend12345' },
      commerce: {
        boutique_id: 121,
        enabled: true,
      },
    });

    expect(result.boutiqueId).toBe(121);
    expect(result.commerceEnabled).toBe(true);
    expect(result.customerSafe).toBe(false);
  });

  it('does not allow disabled commerce even when customer_safe is true', () => {
    const result = resolveCommerceBusiness({
      commerce: {
        boutique_id: 121,
        enabled: false,
        customer_safe: true,
      },
    });

    expect(result.commerceEnabled).toBe(false);
    expect(result.customerSafe).toBe(true);
  });

  it('supports the camelCase customerSafe alias without weakening the gate', () => {
    const result = resolveCommerceBusiness({
      commerce: {
        boutiqueId: 121,
        enabled: true,
        customerSafe: true,
      },
    });

    expect(result.boutiqueId).toBe(121);
    expect(result.commerceEnabled).toBe(true);
    expect(result.customerSafe).toBe(true);
    expect(result.source).toBe('embedded-commerce');
  });

  it('treats a legacy boutique id as identity only, never as browser commerce permission', () => {
    const result = resolveCommerceBusiness({
      port_folio_id: 25,
      boutique_id: 121,
      base_info: { user_name: 'backend12345' },
    });

    expect(result.boutiqueId).toBe(121);
    expect(result.commerceEnabled).toBe(true);
    expect(result.customerSafe).toBe(false);
    expect(result.source).toBe('legacy-boutique-field');
  });

  it('does not invent a boutique id from portfolio id', () => {
    const result = resolveCommerceBusiness({
      port_folio_id: 25,
      tailor_id: 25,
      base_info: { user_name: 'backend12345' },
    });

    expect(result.boutiqueId).toBeNull();
    expect(result.portfolioId).toBe(25);
    expect(result.commerceEnabled).toBe(false);
    expect(result.customerSafe).toBe(false);
    expect(result.source).toBe('unresolved');
  });
});
