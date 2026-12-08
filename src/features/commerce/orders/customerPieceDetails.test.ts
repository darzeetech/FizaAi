import { customerItemPieces, customerItemVariants } from './customerPieceDetails';
import type { CustomerOrderItem } from './customerOrderDetail';

describe('Darzee Storefront style atomic piece details', () => {
  const suit: CustomerOrderItem = {
    id: 5258,
    custom_outfit_meta: {
      template: {
        pieces: [
          {
            atomic_outfit_id: 101,
            atomic_outfit_name: 'pants',
            atomic_outfit_display_name: 'Trouser',
          },
          {
            atomic_outfit_id: 102,
            atomic_outfit_name: 'blazer',
            atomic_outfit_display_name: 'Blazer',
          },
        ],
      },
    },
    measurement_details: {
      inner_measurement_details: [
        {
          atomic_outfit_id: 101,
          atomic_outfit_name: 'pants',
          measurement_details_list: [
            { title: 'Waist', value: 34 },
            { title: 'Length', value: 42 },
          ],
        },
        {
          atomic_outfit_id: 102,
          atomic_outfit_name: 'blazer',
          measurement_details_list: [{ title: 'Chest', value: 40 }],
        },
      ],
    },
    new_stitch_options_state: [
      {
        atomic_outfit_id: 101,
        atomic_outfit: { name: 'pants' },
        single_select: [
          { label: 'Rise', values: ['Mid'] },
          { label: 'Hem finish', values: ['Rolled'] },
        ],
      },
      {
        atomic_outfit_id: 102,
        atomic_outfit: { name: 'blazer' },
        single_select: [{ label: 'Lapel', values: ['Notch'] }],
      },
    ],
  };

  it('keeps options and measurements under the same individual pieces', () => {
    const pieces = customerItemPieces(suit);
    expect(pieces).toHaveLength(2);
    expect(pieces.find((p) => p.name === 'Trouser')?.measurements.map((m) => m.value)).toEqual([
      '34',
      '42',
    ]);
    expect(pieces.find((p) => p.name === 'Trouser')?.options.map((o) => o.value)).toEqual([
      'Mid',
      'Rolled',
    ]);
    expect(pieces.find((p) => p.name === 'Blazer')?.measurements.map((m) => m.value)).toEqual([
      '40',
    ]);
    expect(pieces.find((p) => p.name === 'Blazer')?.options.map((o) => o.value)).toEqual(['Notch']);
  });

  it('joins piece options by template name when option IDs are omitted', () => {
    const input: CustomerOrderItem = {
      ...suit,
      new_stitch_options_state: [
        {
          atomic_outfit: { name: 'pants' },
          single_select: [{ label: 'Type', values: ['Jeans'] }],
        },
      ],
    };
    const pants = customerItemPieces(input).find((p) => p.name === 'Trouser');
    expect(pants?.measurements).toHaveLength(2);
    expect(pants?.options[0].value).toBe('Jeans');
  });

  it('renders real selected product variant fields', () => {
    const item: CustomerOrderItem = {
      id: 1,
      readymade_variant_details: {
        variants: [
          { name: 'Color', selected_value: 'Navy' },
          { name: 'Size', selected_value: 'XL' },
        ],
      },
    };
    expect(customerItemVariants(item).map((v) => v.value)).toEqual(['Navy', 'XL']);
  });

  it('never adds stale placeholder sections when there are no piece measurements', () => {
    expect(customerItemPieces({ id: 3 })).toEqual([]);
  });
});
