import { createFizaCartDraft } from './createFizaCartDraft';
import { cartLinePrice, combinedCartSubtotal, displayMoney, merchantSubtotal } from './cartPricing';

function line(basePrice: number, unitPrice: number, currency = '₹', quantity = 1) {
  return createFizaCartDraft({
    boutiqueId: 1,
    portfolioId: 1,
    username: 'merchant',
    item: { id: 1, name: 'Service', type: 'service' },
    configuration: {},
    quantity,
    display: { imageUrl: '', currency, basePrice, unitPrice },
  });
}

describe('Fiza cart price estimates', () => {
  it('does not treat ₹0 base price with positive extras as purchasable', () => {
    expect(cartLinePrice(line(0, 250))).toBeNull();
    expect(merchantSubtotal([line(0, 250)])).toBeNull();
  });

  it('calculates quantity and configured extra costs for display only', () => {
    const item = line(1000, 1250, '₹', 2);
    expect(cartLinePrice(item)).toBe(2500);
    expect(merchantSubtotal([item, line(500, 500, '₹', 3)])).toEqual({
      amount: 4000,
      currency: 'INR',
    });
    expect(displayMoney(4000, '₹')).toBe('₹4,000.00');
  });

  it('prices measured product quantities without whole-unit rounding', () => {
    const measured = createFizaCartDraft({
      boutiqueId: 1,
      portfolioId: 1,
      username: 'merchant',
      item: { id: 99, name: 'Fabric', type: 'product' },
      configuration: { backendVariantId: 12 },
      quantity: 0.75,
      quantityPrecision: 3,
      display: { imageUrl: '', currency: 'INR', basePrice: 200, unitPrice: 200 },
    });

    expect(cartLinePrice(measured)).toBe(150);
    expect(merchantSubtotal([measured])).toEqual({ amount: 150, currency: 'INR' });
    expect(cartLinePrice({ ...measured, quantity: 0.7501 })).toBeNull();
  });

  it('rejects missing business currencies rather than defaulting to rupees', () => {
    expect(merchantSubtotal([line(100, 100, '')])).toBeNull();
  });

  it('never adds different currencies into a combined payable total', () => {
    expect(combinedCartSubtotal([line(1000, 1000, 'INR'), line(50, 50, 'USD')])).toBeNull();
  });

  it('treats old session drafts without price snapshots as pending', () => {
    const old = createFizaCartDraft({
      boutiqueId: 1,
      portfolioId: 1,
      username: 'merchant',
      item: { id: 99, name: 'Old cart', type: 'product' },
      configuration: {},
    });
    expect(cartLinePrice(old)).toBeNull();
  });
});
