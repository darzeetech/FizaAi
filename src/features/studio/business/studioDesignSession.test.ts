import {
  businessDesignFingerprint,
  readBusinessDesign,
  readBusinessDesignVersions,
  saveBusinessDesign,
  updateBusinessDesignPublication,
} from './studioDesignSession';

describe('Business AI Studio design session', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  const design = {
    username: 'backend12345',
    serviceId: 5001,
    options: { '10:lapel': 'notched' },
    materials: [{ id: '99', mode: 'reference' as const, pieceId: '10' }],
    prompt: 'Navy three piece suit',
    fingerprint: '',
    imageUrl: 'https://images.example.test/fiza-design-1.png',
  };

  it('keeps the generated image for a service even after a cart line is removed', () => {
    // Fiza currently stores some tokens as raw JWT strings, not JSON strings.
    window.localStorage.setItem('userToken', 'header.payload.signature');
    const fingerprint = businessDesignFingerprint(design.options, design.materials, design.prompt);
    expect(saveBusinessDesign({ ...design, fingerprint })).toBe(true);
    expect(readBusinessDesign('backend12345', 5001)?.imageUrl).toBe(
      'https://images.example.test/fiza-design-1.png'
    );
    expect(readBusinessDesign('other-business', 5001)).toBeNull();
    expect(readBusinessDesign('backend12345', 5002)).toBeNull();

    // Removing a cart item does not delete the independent Studio session.
    expect(readBusinessDesign('backend12345', 5001)?.fingerprint).toBe(fingerprint);
  });

  it('retains earlier versions and keeps publication separate from the cart', () => {
    window.localStorage.setItem('userToken', 'header.payload.signature');
    expect(saveBusinessDesign({ ...design, versionId: 101, fingerprint: 'first' })).toBe(true);
    expect(
      saveBusinessDesign({
        ...design,
        imageUrl: 'https://images.example.test/second.jpg',
        versionId: 102,
        fingerprint: 'second',
      })
    ).toBe(true);
    expect(readBusinessDesignVersions('backend12345', 5001)).toHaveLength(2);
    updateBusinessDesignPublication('backend12345', 5001, 101, true);
    const first = readBusinessDesignVersions('backend12345', 5001).find(
      (version) => version.versionId === 101
    );
    expect(first?.collective).toBe(true);
    expect(readBusinessDesign('backend12345', 5001)?.versionId).toBe(102);
  });

  it('invalidates design versions when piece instructions, variants or quantities change', () => {
    const choices = [
      {
        id: '9',
        mode: 'order' as const,
        pieceId: null,
        pieceIds: ['blazer', 'waistcoat'],
        variantId: 11,
        quantity: 2,
      },
    ];
    const original = businessDesignFingerprint({}, choices, '');
    const withInstruction = businessDesignFingerprint({}, choices, '', [], {
      blazer: 'Use this for the tabletop',
    });
    expect(original).not.toBe(withInstruction);
    expect(original).not.toBe(
      businessDesignFingerprint(
        {},
        [
          {
            ...choices[0],
            quantity: 3,
          },
        ],
        ''
      )
    );
    expect(original).not.toBe(
      businessDesignFingerprint(
        {},
        [
          {
            ...choices[0],
            variantId: 12,
          },
        ],
        ''
      )
    );
  });

  it('invalidates a preview when a piece reference changes', () => {
    const first = businessDesignFingerprint({}, [], '', [
      { pieceId: '10', imageUrl: 'https://cdn.example.test/a.jpg' },
    ]);
    const second = businessDesignFingerprint({}, [], '', [
      { pieceId: '10', imageUrl: 'https://cdn.example.test/b.jpg' },
    ]);
    expect(first).not.toBe(second);
  });

  it('restores customer-specific instructions only from signed-in browser session', () => {
    window.localStorage.setItem('userToken', 'user-one-token');
    expect(
      saveBusinessDesign({
        ...design,
        fingerprint: 'with-instructions',
        pieceInstructions: { blazer: 'Use navy for the main body' },
      })
    ).toBe(true);
    expect(readBusinessDesign('backend12345', 5001)?.pieceInstructions?.blazer).toBe(
      'Use navy for the main body'
    );
    window.localStorage.setItem('userToken', 'user-two-token');
    expect(readBusinessDesign('backend12345', 5001)).toBeNull();
  });

  it('isolates designs across signed-in identities', () => {
    window.localStorage.setItem('userToken', 'user-one-token');
    expect(saveBusinessDesign({ ...design, fingerprint: 'x' })).toBe(true);
    window.localStorage.setItem('userToken', 'user-two-token');
    expect(readBusinessDesign('backend12345', 5001)).toBeNull();
    window.localStorage.removeItem('userToken');
    expect(readBusinessDesign('backend12345', 5001)).toBeNull();
  });

  it('tracks option and reference changes without relying on object insertion order', () => {
    const a = businessDesignFingerprint(
      {
        sleeves: ['full', 'rolled'],
        collar: 'classic',
      },
      [
        { id: '5', mode: 'reference', pieceId: null },
        { id: '2', mode: 'order', pieceId: 'p2' },
      ],
      ' tailored fit '
    );
    const reordered = businessDesignFingerprint(
      {
        collar: 'classic',
        sleeves: ['rolled', 'full'],
      },
      [
        { id: '2', mode: 'order', pieceId: 'p2' },
        { id: '5', mode: 'reference', pieceId: null },
      ],
      'tailored fit'
    );
    expect(a).toBe(reordered);
    expect(a).not.toBe(
      businessDesignFingerprint(
        {
          collar: 'classic',
          sleeves: ['rolled', 'full'],
        },
        [
          { id: '2', mode: 'order', pieceId: 'p2' },
          { id: '5', mode: 'reference', pieceId: 'p1' },
        ],
        'tailored fit'
      )
    );
  });

  it('does not persist an untrusted image scheme or without a signed-in user', () => {
    expect(saveBusinessDesign({ ...design, fingerprint: 'x' })).toBe(false);
    window.localStorage.setItem('userToken', 'user-one-token');
    expect(
      saveBusinessDesign({
        ...design,
        fingerprint: 'x',
        imageUrl: 'data:image/svg+xml,<svg/>',
      })
    ).toBe(false);
  });
});
