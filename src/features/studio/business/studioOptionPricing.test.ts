import {
  studioOptionCharges,
  studioOptionUnitPrice,
  studioOptionValuePrice,
} from './studioOptionPricing';

const piece = { id: 'dining', name: 'Dining Table' };
const choices = [
  {
    piece,
    group: {
      id: 'finish',
      type: 'SINGLE_SELECT',
      key: 'Finish',
      values: [
        { id: 'regular', field_label: 'Regular', price: 0 },
        { id: 'walnut', field_label: 'Walnut', price: 500 },
      ],
    },
    index: 0,
  },
  {
    piece,
    group: {
      id: 'legs',
      type: 'MULTI_SELECT',
      key: 'Leg details',
      values: [
        { id: 'brass', field_label: 'Brass caps', price: 80 },
        { id: 'engraving', field_label: 'Engraving', price: 120 },
      ],
    },
    index: 1,
  },
  {
    piece,
    group: { id: 'chairs', type: 'COUNTER', key: 'Extra chairs', unitPrice: 300 },
    index: 2,
  },
  { piece, group: { id: 'note', type: 'TEXT', key: 'Custom engraving', unitPrice: 50 }, index: 3 },
];

describe('Business Studio priced merchant options', () => {
  it('reads actual option and group charges rather than inventing estimates', () => {
    expect(studioOptionValuePrice({ price: 500 })).toBe(500);
    expect(studioOptionUnitPrice({ unitPrice: 300 })).toBe(300);
    const lines = studioOptionCharges(choices, {
      'dining:finish': 'walnut',
      'dining:legs': ['brass', 'engraving'],
      'dining:chairs': 2,
      'dining:note': 'Laser engraved',
    });
    expect(lines.map((line) => line.price)).toEqual([500, 200, 600, 50]);
    expect(lines.reduce((sum, line) => sum + line.price, 0)).toBe(1350);
    expect(lines[0].pieceName).toBe('Dining Table');
  });

  it('keeps unpriced options and missing selections out of extra charges', () => {
    expect(
      studioOptionCharges(choices, {
        'dining:finish': 'regular',
        'dining:chairs': 0,
      })
    ).toEqual([]);
  });
});
