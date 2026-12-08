import { collectiveDesignRoute } from './collectiveDesignRouting';

const image = 'https://example.com/creation.jpg';
const business = {
  schema: 1,
  username: 'originalshop',
  serviceId: 22,
  serviceName: 'Ladies Suit',
  pieceNames: [],
  publicOptions: {},
  optionLabels: [],
  materials: [],
};
const base = {
  id: 18,
  platForm: 'FIZA',
  images: [image],
  dressInfo: { selectedOutfit: 'Ladies Suit' },
};

describe('Collective merchant exclusivity', () => {
  it('never offers other merchants for a Business Studio recipe', () => {
    const result = collectiveDesignRoute({
      ...base,
      designSource: 'BUSINESS',
      data: JSON.stringify({ businessStudio: business }),
    });
    expect(result.kind).toBe('business');

    if (result.kind === 'business') {
      expect(result.creation.username).toBe('originalshop');
    }
  });
  it('keeps malformed / missing business recipe locked, even with FREE mislabel', () => {
    expect(collectiveDesignRoute({ ...base, designSource: 'BUSINESS' }).kind).toBe(
      'business-unavailable'
    );
    expect(
      collectiveDesignRoute({
        ...base,
        designSource: 'FREE',
        data: { businessStudio: { schema: 2 } },
      }).kind
    ).toBe('business-unavailable');
  });
  it('permits discovery for a confirmed free creation and preserves its image', () => {
    expect(collectiveDesignRoute({ ...base, designSource: 'FREE' })).toEqual({
      kind: 'free',
      reference: { feedId: 18, imageUrl: image, title: 'Ladies Suit' },
    });
  });
  it('fails closed when source or public image is missing', () => {
    expect(collectiveDesignRoute(base).kind).toBe('unknown');
    expect(collectiveDesignRoute({ ...base, designSource: 'FREE', images: [] }).kind).toBe(
      'unknown'
    );
    expect(collectiveDesignRoute({ ...base, platForm: 'DARZEE', designSource: 'FREE' }).kind).toBe(
      'unknown'
    );
  });
});
