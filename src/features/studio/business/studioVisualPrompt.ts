/**
 * STUDIO_RESULT_MULTIVIEW_QA.md: category-neutral visual guidance for the
 * existing Fiza image API. No new backend contract or guaranteed fidelity.
 * Do not log customer-supplied prompts or instructions.
 */
export type StudioVisualSubject = {
  name: string;
  category?: string;
  pieces?: string[];
};

function clean(input: unknown, limit = 160): string {
  return typeof input === 'string' ? input.replace(/\s+/g, ' ').trim().slice(0, limit) : '';
}

export function subjectFromImageData(data: Record<string, any>): StudioVisualSubject {
  const studio = data.businessStudio || {};

  return {
    name: clean(
      studio.serviceName || data.creationItemType || data.selectedOutfit || 'the original design'
    ),
    category: clean(studio.serviceCategory || ''),
    pieces: Array.isArray(studio.pieceNames)
      ? studio.pieceNames
          .filter((x: unknown) => typeof x === 'string')
          .map((x: string) => clean(x, 80))
          .slice(0, 12)
      : [],
  };
}

export function subjectBrief(subject: StudioVisualSubject): string {
  return [
    'SUBJECT IDENTITY — Depict the actual merchant-listed item or visual service outcome.',
    'Item/service: ' + (clean(subject.name) || 'the original design') + '.',
    subject.category ? 'Listed category: ' + clean(subject.category, 120) + '.' : '',
    subject.pieces?.length
      ? 'Listed components: ' +
        subject.pieces
          .slice(0, 12)
          .map((x) => clean(x, 80))
          .join(', ') +
        '.'
      : '',
    'Interpret the specified item in its actual domain; keep its defining structure and intended use.',
    'Legacy request field names do not define what subject should appear in the image.',
    'For a nonvisual service, avoid inventing a physical product that was not selected.',
  ]
    .filter(Boolean)
    .join('\n');
}

export function mainVisualPrompt(subject: StudioVisualSubject, details: string[]): string {
  return [
    'TASK — Visualize the merchant-configured item or visual service outcome.',
    subjectBrief(subject),
    'SELECTED SPECIFICATIONS — Follow the real listed options, material choices and instructions:',
    ...details.filter(Boolean).map((item) => clean(item, 500)),
    'FRAMING — Center and display the complete actual subject with no cropped parts or edges.',
    'Keep the selected geometry, components, proportions, colors, finishes and materials.',
    'Use a neutral unobtrusive background appropriate to the item. Do not add unrelated products, people or props.',
    'AI visualization only; unseen construction and merchant feasibility are not verified.',
  ].join('\n');
}

/** Requested viewpoint or component, independent of apparel assumptions. */
export function viewVisualPrompt(input: {
  subject: StudioVisualSubject;
  viewKey: string;
  label: string;
  originalInstructions?: string;
  optionalInstructions?: string;
}): string {
  const angles: Record<string, string> = {
    front: 'True straight-on front view, 0°; center the original subject facing the camera.',
    back: 'True rear view, 180°; camera directly behind the original subject, not front-facing or three-quarter.',
    left: 'True 90° LEFT side profile, camera perpendicular to the original subject’s left side; not front-facing or three-quarter.',
    right:
      'True 90° RIGHT side profile, camera perpendicular to the original subject’s right side; not front-facing or three-quarter.',
    side: 'True 90° side profile, not front-facing or three-quarter.',
  };
  const component = clean(input.label, 80);
  const requested = input.viewKey.startsWith('piece:')
    ? 'COMPONENT ONLY — Isolate "' +
      component +
      '" from the SAME item/design. Show the complete named piece independently, preserving construction, shape, material and color. Do not show another entire assembly or substitute another item.'
    : angles[input.viewKey] || 'Requested viewpoint: ' + component + '.';
  const original = clean(input.originalInstructions, 1600);
  const optional = clean(input.optionalInstructions, 600);

  return [
    'TASK — Edit the ORIGINAL design image to create a new VIEW, not a redesigned product.',
    subjectBrief(input.subject),
    requested,
    'DESIGN LOCK — Preserve exactly the same main design, original item identity, count, materials, finishes, colors, construction and recognizable features.',
    'Only the camera viewpoint or specified isolated component can change.',
    'FRAMING — Center and include the full subject/component without cropping.',
    'Do not add unrelated people, products or components based on legacy field names.',
    'Hidden surfaces are estimates, not verified manufacturing details.',
    original ? 'Original selected specifications: ' + original : '',
    optional
      ? 'Optional customer refinement (only if consistent with original subject and requested view): ' +
        optional
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}
