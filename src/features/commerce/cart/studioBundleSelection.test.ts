import { createFizaCartDraft } from './createFizaCartDraft';
import { validStudioBundle } from './studioBundleSelection';

const service = createFizaCartDraft({
  boutiqueId: 12,
  portfolioId: null,
  username: 'backend12345',
  item: { id: 190, type: 'service', name: 'Three Piece Suit' },
  configuration: {},
  serviceImageSources: [{ type: 'AI_VERSION', imageVersionId: 405 }],
});
const product = (id: number, variant: number) =>
  createFizaCartDraft({
    boutiqueId: 12,
    portfolioId: null,
    username: 'backend12345',
    item: { id, type: 'product', name: 'Fabric' },
    quantity: 1,
    configuration: { backendVariantId: variant },
  });

describe('Studio service + material checkout bundle', () => {
  it('places the service plus both distinct materials in one atomic checkout selection', () => {
    const selected = validStudioBundle(service, [product(32, 701), product(34, 801)]);
    expect(selected).toHaveLength(3);
    expect(selected.map((x) => x.item.type)).toEqual(['service', 'product', 'product']);
    expect(selected[0].serviceImageSources).toEqual([{ type: 'AI_VERSION', imageVersionId: 405 }]);
  });
  it('does not duplicate the same selected product variant', () => {
    expect(validStudioBundle(service, [product(32, 701), product(32, 701)])).toHaveLength(2);
  });
  it('rejects products from another merchant or missing real variant IDs', () => {
    expect(() =>
      validStudioBundle(service, [
        {
          ...product(32, 701),
          merchant: { ...service.merchant, username: 'other' },
        },
      ])
    ).toThrow(/not available/);
    expect(() => validStudioBundle(service, [product(32, 0)])).toThrow(/not available/);
  });
  it('keeps ordinary single-item quick checkout unchanged', () => {
    expect(validStudioBundle(service)).toEqual([service]);
    expect(validStudioBundle(product(32, 701))).toHaveLength(1);
  });
});
