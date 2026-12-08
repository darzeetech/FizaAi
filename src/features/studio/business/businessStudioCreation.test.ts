import { materialPlacementSummary, parseBusinessStudioCreation } from './businessStudioCreation';

describe('Public Business Studio creations in Collective', () => {
  const post = {
    images: ['https://cdn.example.test/creation.jpg'],
    data: JSON.stringify({
      businessStudio: {
        schema: 1,
        username: 'backend12345',
        serviceId: 402,
        serviceName: "3 Piece Men's Suit",
        pieceNames: ['Blazer', 'Waistcoat', 'Trouser'],
        publicOptions: { '10:lapel': 'notch' },
        optionLabels: ['Blazer: Lapel — Notch'],
      },
    }),
  };

  it('finds a real merchant/service pointer without treating it as pricing', () => {
    const link = parseBusinessStudioCreation(post);
    expect(link?.username).toBe('backend12345');
    expect(link?.serviceId).toBe(402);
    expect(link?.imageUrl).toBe(post.images[0]);
    expect(link?.optionLabels).toEqual(['Blazer: Lapel — Notch']);
    expect(Object.keys(link || {})).not.toContain('price');
    expect(Object.keys(link || {})).not.toContain('measurements');
  });

  it('does not grant owner Publish controls from public feed metadata', () => {
    const source = JSON.parse(post.data);
    source.businessStudio.ownerVersionId = 999;
    source.businessStudio.ownerCollective = true;
    const link = parseBusinessStudioCreation({
      ...post,
      data: JSON.stringify(source),
    });
    expect(link?.ownerVersionId).toBeUndefined();
    expect(link?.ownerCollective).toBeUndefined();
    expect(link?.username).toBe('backend12345');
  });

  it('safely previews catalog materials assigned to multiple service pieces without prices', () => {
    const data = JSON.parse(post.data);
    data.businessStudio.materials = [
      {
        productId: 301,
        productName: 'Brown wool',
        mode: 'reference',
        pieceIds: ['18', '19'],
        pieceNames: ['Blazer', 'Waistcoat'],
        variantId: 401,
        variantLabel: 'Brown',
        quantity: 1,
      },
    ];
    const parsed = parseBusinessStudioCreation({
      ...post,
      data: JSON.stringify(data),
    });
    expect(parsed?.materials[0].productId).toBe(301);
    expect(materialPlacementSummary(parsed!.materials[0])).toContain('Blazer');
    expect(materialPlacementSummary(parsed!.materials[0])).toContain('Waistcoat');
    expect(JSON.stringify(parsed)).not.toContain('price');
  });

  it('does not manufacture shopping links for ordinary or malformed posts', () => {
    expect(
      parseBusinessStudioCreation({
        ...post,
        data: JSON.stringify({ selectedOutfit: 'Saree' }),
      })
    ).toBeNull();
    expect(
      parseBusinessStudioCreation({
        ...post,
        data: '{broken',
      })
    ).toBeNull();
    expect(
      parseBusinessStudioCreation({
        ...post,
        images: ['data:image/svg+xml,not-safe'],
      })
    ).toBeNull();
    expect(
      parseBusinessStudioCreation({
        ...post,
        data: JSON.stringify({
          businessStudio: { schema: 1, username: '../admin', serviceId: 402 },
        }),
      })
    ).toBeNull();
  });

  it('does not expose free-text personal instructions as option labels', () => {
    const data = JSON.parse(post.data);
    data.businessStudio.optionLabels = ['Blazer: Lapel — Notch'];
    data.specialInstructions = 'A private customer instruction';
    const link = parseBusinessStudioCreation({ ...post, data: JSON.stringify(data) });
    expect(JSON.stringify(link)).not.toContain('private customer');
  });
});
