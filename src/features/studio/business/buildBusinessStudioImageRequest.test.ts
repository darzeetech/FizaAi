import { buildBusinessStudioImageRequest } from './buildBusinessStudioImageRequest';
import type { BusinessDesign } from './BusinessAIStudio';

const design: BusinessDesign = {
  username: 'backend12345',
  boutiqueId: 121,
  serviceId: 190,
  serviceName: "3 Piece Men's Suit",
  selectedOptions: { '18:Collar': '5' },
  optionDescriptions: ['Blazer — Collar: Notch lapel'],
  referenceProducts: [
    { id: 200, name: 'Navy Wool', imageUrl: 'https://example.com/wool.jpg', pieceId: '18' },
  ],
  orderProducts: [
    { id: 201, name: 'Buttons', imageUrl: 'https://example.com/buttons.jpg', pieceId: null },
  ],
  instructions: 'Tailored formal style',
};

describe('Business AI Studio existing-generator adapter', () => {
  it('uses Fiza generation contract with actual selected options and product references', () => {
    const request = buildBusinessStudioImageRequest(design, { gender: 'male' });
    const payload = JSON.parse(request.data);
    expect(payload.selectedOutfit).toBe("3 Piece Men's Suit");
    expect(payload.creationMode).toBe('custom-search');
    expect(payload.specialInstructions).toContain('Notch lapel');
    expect(payload.specialInstructions).toContain('Navy Wool');
    expect(payload.specialInstructions).toContain('Buttons');
    expect(request.topFebric).toBe('https://example.com/wool.jpg');
    expect(request.bottomFebric).toBe('https://example.com/buttons.jpg');
  });

  it('never invents payment amounts, customer identity or material compatibility', () => {
    const request = buildBusinessStudioImageRequest(design, null);
    const data = JSON.parse(request.data);
    expect(data.boutique_id).toBeUndefined();
    expect(data.customer_id).toBeUndefined();
    expect(data.amount).toBeUndefined();
    expect(data.currency).toBeUndefined();
    expect(data.specialInstructions).toContain('Merchant suitability not confirmed');
  });

  it('prioritizes uploaded piece images and stores only safe public labels', () => {
    const response = buildBusinessStudioImageRequest(
      {
        ...design,
        pieceReferences: [
          { pieceId: '18', pieceName: 'Blazer', imageUrl: 'https://example.com/lapel.jpg' },
          { pieceId: '19', pieceName: 'Trouser', imageUrl: 'https://example.com/trouser.jpg' },
        ],
        pieceNames: ['Blazer', 'Trouser'],
        publicOptions: { '18:Collar': '5' },
        publicOptionLabels: ['Blazer: Collar — Notch lapel'],
      },
      {}
    );
    expect(response.topFebric).toBe('https://example.com/lapel.jpg');
    expect(response.bottomFebric).toBe('https://example.com/trouser.jpg');
    const data = JSON.parse(response.data);
    expect(data.businessStudio.username).toBe('backend12345');
    expect(data.businessStudio.serviceId).toBe(190);
    expect(data.businessStudio.publicOptions).toEqual({ '18:Collar': '5' });
    expect(data.businessStudio.optionLabels).toEqual(['Blazer: Collar — Notch lapel']);
    expect(data.businessStudio.instructions).toBeUndefined();
    expect(data.businessStudio.measurements).toBeUndefined();
  });

  it('captures distinct materials for blazer, waistcoat and lapel', () => {
    const request = buildBusinessStudioImageRequest(
      {
        ...design,
        referenceProducts: [
          {
            id: 200,
            name: 'Navy wool',
            imageUrl: 'https://example.com/navy.jpg',
            pieceId: null,
            pieceIds: ['b1'],
            pieceNames: ['Blazer'],
            variantId: 201,
            variantLabel: 'Navy 4m',
          },
          {
            id: 202,
            name: 'Brown wool',
            imageUrl: 'https://example.com/brown.jpg',
            pieceId: null,
            pieceIds: ['b1', 'w1'],
            pieceNames: ['Blazer', 'Waistcoat'],
            variantId: 203,
            variantLabel: 'Brown 3m',
          },
        ],
        orderProducts: [],
      },
      {}
    );
    const data = JSON.parse(request.data);
    expect(data.specialInstructions).toContain('Blazer');
    expect(data.specialInstructions).toContain('Waistcoat');
    expect(data.businessStudio.materials).toHaveLength(2);
    expect(data.businessStudio.materials[1].pieceIds).toEqual(['b1', 'w1']);
    expect(data.businessStudio.materials[1].variantId).toBe(203);
    expect(data.businessStudio.materials[1].price).toBeUndefined();
  });

  it('passes category-independent piece instructions to AI but not the public design recipe', () => {
    const response = buildBusinessStudioImageRequest(
      {
        ...design,
        instructions: 'Tabletop: walnut finish with rounded edges. Legs: black metal.',
      },
      {}
    );
    const data = JSON.parse(response.data);
    expect(data.specialInstructions).toContain('Tabletop: walnut finish');
    expect(data.businessStudio.pieceInstructions).toBeUndefined();
    expect(data.businessStudio.instructions).toBeUndefined();
  });

  it('uses a free design as a generation reference without publishing its original source', () => {
    const request = buildBusinessStudioImageRequest(
      {
        ...design,
        originalFreeImageUrl: 'https://example.com/original-free.jpg',
      },
      {}
    );
    expect(request.topFebric).toBe('https://example.com/original-free.jpg');
    expect(request.bottomFebric).toBe('https://example.com/wool.jpg');
    const data = JSON.parse(request.data);
    expect(data.businessStudio.username).toBe('backend12345');
    expect(data.businessStudio.originalFreeImageUrl).toBeUndefined();
    expect(data.specialInstructions).not.toContain('original-free.jpg');
  });

  it('ignores non-HTTPS original free references', () => {
    const request = buildBusinessStudioImageRequest(
      {
        ...design,
        originalFreeImageUrl: 'http://example.com/not-secure.jpg',
        referenceProducts: [],
        orderProducts: [],
      },
      {}
    );
    expect(request.topFebric).toBe('');
  });

  it('grounds non-fashion subject identity in merchant category, pieces and options', () => {
    const request = buildBusinessStudioImageRequest(
      {
        ...design,
        serviceName: '6 Seater Dining Table',
        serviceCategory: 'Furniture',
        pieceNames: ['Tabletop', 'Legs'],
        optionDescriptions: ['Tabletop — Finish: walnut', 'Legs — Material: steel'],
        referenceProducts: [],
        orderProducts: [],
        instructions: 'Round the tabletop edges.',
      },
      {}
    );
    const payload = JSON.parse(request.data);
    expect(payload.selectedOutfit).toBe('6 Seater Dining Table');
    expect(payload.businessStudio.serviceCategory).toBe('Furniture');
    expect(payload.specialInstructions).toContain('Listed category: Furniture');
    expect(payload.specialInstructions).toContain('Listed components: Tabletop, Legs');
    expect(payload.specialInstructions).toContain('Round the tabletop edges');
    expect(payload.specialInstructions).not.toContain('Show the exact same garment');
  });

  it('does not use a person or personal photo for furniture even when requested', () => {
    const result = buildBusinessStudioImageRequest(
      {
        ...design,
        serviceName: '6 Seater Dining Table',
        serviceCategory: 'Furniture',
        visualMode: 'my-photo',
      },
      { profilePicture: [{ short_lived_url: 'https://example.com/me.png' }] }
    );
    const payload = JSON.parse(result.data);
    expect(payload.aboutYou).toEqual({});
    expect(payload.specialInstructions).toContain('without a person');
  });

  it('includes wearer photo only after opt-in and keeps private dimensions out of Collective recipe', () => {
    const result = buildBusinessStudioImageRequest(
      {
        ...design,
        serviceCategory: 'Clothing',
        visualMode: 'my-photo',
        useVisualMeasurements: true,
        visualMeasurements: [{ piece: 'Blazer', label: 'Chest', value: '40', unit: 'in' }],
      },
      { profilePicture: [{ short_lived_url: 'https://example.com/me.png' }], phone: 'private' }
    );
    const payload = JSON.parse(result.data);
    expect(payload.aboutYou.profilePicture[0].short_lived_url).toBe('https://example.com/me.png');
    expect(payload.aboutYou.phone).toBeUndefined();
    expect(payload.specialInstructions).toContain('Blazer — Chest: 40 in');
    expect(payload.businessStudio.measurements).toBeUndefined();
    expect(payload.businessStudio.visualMeasurements).toBeUndefined();
  });

  it('does not attach a person photo by default', () => {
    const payload = JSON.parse(
      buildBusinessStudioImageRequest(
        {
          ...design,
          serviceCategory: 'Clothing',
        },
        { profilePicture: [{ short_lived_url: 'https://example.com/me.png' }] }
      ).data
    );
    expect(payload.aboutYou).toEqual({});
  });

  it('does not forward insecure HTTP product images', () => {
    const result = buildBusinessStudioImageRequest(
      {
        ...design,
        referenceProducts: [
          { ...design.referenceProducts[0], imageUrl: 'http://example.com/insecure.jpg' },
        ],
        orderProducts: [],
      },
      {}
    );
    expect(result.topFebric).toBe('');
    expect(result.bottomFebric).toBe('');
  });
});
