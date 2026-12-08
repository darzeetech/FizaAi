import { normalizePieceConfig } from './normalizePieceConfig';

describe('public per-piece measurements and options', () => {
  it('unwraps the anonymous API response envelopes and preserves option images', () => {
    const measurements = {
      status: true,
      data: {
        measurement_scale: 'INCH',
        params: [
          { id: 9, name: 'Chest', icon_url: 'https://example.com/chest.png', sort_index: 2 },
          { id: 8, name: 'Sleeve', sort_index: 1 },
        ],
      },
    };
    const options = {
      status: true,
      data: {
        response: [
          {
            id: 44,
            key: 'Lapel',
            type: 'RADIO',
            sort_index: 1,
            values: [
              { field_label: 'Peak', price: 250, image_url: 'https://example.com/peak.png' },
            ],
          },
          {
            id: 45,
            key: 'Buttons',
            type: 'COUNTER',
            sort_index: 2,
            values: [],
          },
        ],
      },
    };

    const result = normalizePieceConfig(measurements, options);
    expect(result.measurements.map((entry) => entry.name)).toEqual(['Sleeve', 'Chest']);
    expect(result.measurements[1].iconUrl).toBe('https://example.com/chest.png');
    expect(result.optionGroups.map((group) => group.key)).toEqual(['Lapel', 'Buttons']);
    expect(result.optionGroups[0].values[0].image_url).toBe('https://example.com/peak.png');
  });

  it('keeps empty groups empty when a service has no configured options', () => {
    const result = normalizePieceConfig(
      { status: true, data: { params: [] } },
      { status: true, data: { response: [] } }
    );
    expect(result.measurements).toEqual([]);
    expect(result.optionGroups).toEqual([]);
  });
});
