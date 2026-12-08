import {
  mainVisualPrompt,
  subjectBrief,
  subjectFromImageData,
  viewVisualPrompt,
} from './studioVisualPrompt';

describe('Studio visual prompts for merchant-defined domains', () => {
  it.each([
    ['Furniture', 'Dining table', 'Legs'],
    ['Jewelry', 'Pendant', 'Chain'],
    ['Home decor', 'Wall panel', 'Frame'],
    ['Automotive', 'Car seat', 'Headrest'],
    ['Other', 'Custom craft item', 'Base'],
  ])('retains the actual %s subject rather than forcing apparel', (category, name, piece) => {
    const subject = { name, category, pieces: [piece] };
    const brief = subjectBrief(subject);
    expect(brief).toContain('Item/service: ' + name);
    expect(brief).toContain('Listed category: ' + category);
    expect(brief).toContain(piece);
    expect(mainVisualPrompt(subject, ['Finish: dark oak'])).toContain('Finish: dark oak');
    expect(viewVisualPrompt({ subject, viewKey: 'back', label: 'Back' })).toContain(
      'True rear view, 180°'
    );
  });

  it('isolates a named piece and bounds the personal user refinement', () => {
    const text = viewVisualPrompt({
      subject: { name: 'Custom sofa' },
      viewKey: 'piece:cushion',
      label: 'Cushion',
      originalInstructions: 'Original teal fabric',
      optionalInstructions: 'soft edge '.repeat(150),
    });
    expect(text).toContain('COMPONENT ONLY — Isolate "Cushion"');
    expect(text).toContain('Original teal fabric');
    expect(text).toContain('DESIGN LOCK');
    expect(text.length).toBeLessThan(3000);
  });

  it('does not invent a service category for unclassified input', () => {
    const subject = subjectFromImageData({ selectedOutfit: 'Repair service' });
    expect(subject).toEqual({ name: 'Repair service', category: '', pieces: [] });
    expect(subjectBrief(subject)).not.toContain('Listed category:');
  });
});
