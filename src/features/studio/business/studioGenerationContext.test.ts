import {
  safeVisualDimensions,
  studioDimensionPresets,
  studioSubjectIsWearable,
  studioVisualContext,
} from './studioGenerationContext';

describe('Fiza Studio context-aware generation choices', () => {
  it('does not put a person in a dining table or other object prompt', () => {
    expect(studioSubjectIsWearable('Furniture', '6 Seater Dining Table')).toBe(false);
    const result = studioVisualContext({
      title: '6 Seater Dining Table',
      category: 'Furniture',
      mode: 'my-photo',
      profile: { profilePicture: [{ short_lived_url: 'https://example.com/person.jpg' }] },
    });
    expect(result.aboutYou).toEqual({});
    expect(result.prompt).toContain('without a person');
  });

  it('does not attach a profile photo without explicit choice', () => {
    const result = studioVisualContext({
      title: 'Blazer',
      category: 'Clothing',
      mode: 'generic',
      profile: { profilePicture: [{ short_lived_url: 'https://example.com/person.jpg' }] },
    });
    expect(result.aboutYou).toEqual({});
    expect(result.prompt).toContain('anonymous person');
  });

  it('passes only explicitly selected HTTPS wearer photo and bounded profile fields', () => {
    const result = studioVisualContext({
      title: 'Blazer',
      category: 'Clothing',
      mode: 'my-photo',
      profile: {
        profilePicture: [{ short_lived_url: 'https://example.com/person.jpg' }],
        height: '175',
        weight: '68',
        gender: 'male',
        phoneNumber: 'do-not-forward',
      },
    });
    expect(result.aboutYou).toMatchObject({
      profilePicture: [{ short_lived_url: 'https://example.com/person.jpg' }],
      height: '175',
    });
    expect((result.aboutYou as any).phoneNumber).toBeUndefined();
    expect(studioVisualContext({ title: 'Blazer', mode: 'item-only' }).aboutYou).toEqual({});
  });

  it('uses dimensions appropriate to each item category', () => {
    expect(studioDimensionPresets('Furniture', 'Dining Table')).toEqual([
      'Length',
      'Width',
      'Height',
    ]);
    expect(studioDimensionPresets('Jewellery', 'Ring')).toEqual(['Diameter', 'Width', 'Thickness']);
  });

  it('does not leak arbitrary freeform dimensions', () => {
    expect(
      safeVisualDimensions([
        { piece: 'Tabletop', label: 'Length', value: '180', unit: 'cm' },
        { piece: 'Legs', label: 'Height', value: '74', unit: 'cm' },
        { piece: 'Private', label: 'Phone', value: 'not-a-number', unit: '' },
      ])
    ).toBe('Tabletop — Length: 180 cm; Legs — Height: 74 cm');
  });
});
