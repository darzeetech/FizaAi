import { createFizaCartDraft } from '../cart/createFizaCartDraft';
import { groupFizaCartByMerchant } from './groupCartByMerchant';

describe('groupFizaCartByMerchant', () => {
  it('keeps different boutiques in separate checkout groups', () => {
    const items = [
      createFizaCartDraft({
        boutiqueId: 121,
        portfolioId: 25,
        username: 'backend12345',
        item: { id: 1, type: 'product', name: 'Shirt' },
        configuration: {},
      }),
      createFizaCartDraft({
        boutiqueId: 549,
        portfolioId: 228,
        username: 'testing',
        item: { id: 2, type: 'product', name: 'Kurta' },
        configuration: {},
      }),
      createFizaCartDraft({
        boutiqueId: 121,
        portfolioId: 25,
        username: 'backend12345',
        item: { id: 3, type: 'service', name: 'Alteration' },
        configuration: {},
      }),
    ];

    const groups = groupFizaCartByMerchant(items);

    expect(groups).toHaveLength(2);
    expect(groups.find((group) => group.boutiqueId === 121)?.items).toHaveLength(2);
    expect(groups.find((group) => group.boutiqueId === 549)?.items).toHaveLength(1);
  });

  it('marks unresolved merchant identity as not ready for checkout', () => {
    const [group] = groupFizaCartByMerchant([
      createFizaCartDraft({
        boutiqueId: null,
        portfolioId: 25,
        username: 'backend12345',
        item: { id: 1, type: 'product', name: 'Shirt' },
        configuration: {},
      }),
    ]);

    expect(group.checkoutReady).toBe(false);
  });
});
