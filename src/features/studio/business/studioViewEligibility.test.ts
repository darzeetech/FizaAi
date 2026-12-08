import {
  eligibleMainViewSource,
  canRestoreFromAuthenticatedHistory,
  resolveAuthenticatedMainRoot,
} from './studioViewEligibility';

const ownedVersion = {
  versionId: 190,
  imageUrl: 'https://cdn.example.com/saved-main.png',
  fingerprint: 'old-session-fingerprint',
  isRestoredForViews: true,
};

const savedBaseline = {
  versionId: 190,
  imageUrl: 'https://cdn.example.com/saved-main.png',
  fingerprint: 'hydrated-form-state',
};

describe('Saved Fiza main version extra-view eligibility', () => {
  it('lets a reopened saved main design generate back or side views', () => {
    expect(eligibleMainViewSource(ownedVersion, 'hydrated-form-state', savedBaseline)).toBe(
      ownedVersion.imageUrl
    );
  });

  it('restored checkout keeps a verified saved main and rejects later edits', () => {
    expect(eligibleMainViewSource(ownedVersion, 'hydrated-form-state', savedBaseline)).toBe(
      ownedVersion.imageUrl
    );
    expect(eligibleMainViewSource(ownedVersion, 'changed-before-checkout', savedBaseline)).toBe('');
  });

  it('prevents mixing an edited configuration with the saved main image', () => {
    expect(eligibleMainViewSource(ownedVersion, 'edited-configuration', savedBaseline)).toBe('');
  });

  it('keeps newly generated matching main designs editable', () => {
    expect(
      eligibleMainViewSource(
        { ...ownedVersion, isRestoredForViews: false, fingerprint: 'new-fingerprint' },
        'new-fingerprint',
        null
      )
    ).toBe(ownedVersion.imageUrl);
  });

  it('does not enable shared inspirations, different versions or missing IDs', () => {
    expect(
      eligibleMainViewSource(
        { ...ownedVersion, isInspiration: true },
        'hydrated-form-state',
        savedBaseline
      )
    ).toBe('');
    expect(
      eligibleMainViewSource(
        { ...ownedVersion, versionId: 999 },
        'hydrated-form-state',
        savedBaseline
      )
    ).toBe('');
    expect(
      eligibleMainViewSource(
        { ...ownedVersion, versionId: undefined },
        'hydrated-form-state',
        savedBaseline
      )
    ).toBe('');
    expect(
      eligibleMainViewSource(
        { ...ownedVersion, imageUrl: 'javascript:alert(1)' },
        'hydrated-form-state',
        savedBaseline
      )
    ).toBe('');
  });
  it('restores a real authenticated Version History root without any browser session record', () => {
    const authenticatedHistory = {
      ownerVersionId: 190,
      imageUrl: 'https://cdn.example.com/wedding-dress.png',
    };
    expect(canRestoreFromAuthenticatedHistory(authenticatedHistory)).toBe(true);
    const reopened = {
      versionId: authenticatedHistory.ownerVersionId,
      imageUrl: authenticatedHistory.imageUrl,
      fingerprint: 'legacy-history-fingerprint',
      isRestoredForViews: canRestoreFromAuthenticatedHistory(authenticatedHistory),
      isInspiration: false,
    };
    expect(
      eligibleMainViewSource(reopened, 'restored-current-configuration', {
        versionId: 190,
        imageUrl: authenticatedHistory.imageUrl,
        fingerprint: 'restored-current-configuration',
      })
    ).toBe(authenticatedHistory.imageUrl);
  });

  it('keeps a public Collective recipe read-only and ineligible for paid image edits', () => {
    const publicRecipe = { imageUrl: 'https://cdn.example.com/other-person-design.png' };
    expect(canRestoreFromAuthenticatedHistory(publicRecipe)).toBe(false);
    expect(
      canRestoreFromAuthenticatedHistory({
        ownerVersionId: 0,
        imageUrl: publicRecipe.imageUrl,
      })
    ).toBe(false);
    expect(
      canRestoreFromAuthenticatedHistory({
        ownerVersionId: 190,
        imageUrl: 'javascript:alert(1)',
      })
    ).toBe(false);
  });

  it('reopens a historical owned main version despite current catalog fingerprint drift', () => {
    const restored = {
      ...ownedVersion,
      fingerprint: 'original-unavailable-in-new-tab',
      isRestoredForViews: true,
    };
    const historyRoot = { versionId: 190, imageUrl: ownedVersion.imageUrl };
    expect(
      eligibleMainViewSource(restored, 'different-current-catalog-fingerprint', null, historyRoot)
    ).toBe(ownedVersion.imageUrl);
  });

  it('never authorizes another saved parent ID or substituted image URL', () => {
    const drifted = { ...ownedVersion, fingerprint: 'legacy' };
    expect(
      eligibleMainViewSource(drifted, 'current', null, {
        versionId: 191,
        imageUrl: ownedVersion.imageUrl,
      })
    ).toBe('');
    expect(
      eligibleMainViewSource(drifted, 'current', null, {
        versionId: 190,
        imageUrl: 'https://cdn.example.com/unrelated-design.png',
      })
    ).toBe('');
    expect(
      eligibleMainViewSource({ ...drifted, isInspiration: true }, 'current', null, {
        versionId: 190,
        imageUrl: ownedVersion.imageUrl,
      })
    ).toBe('');
  });

  it('recovers the original main version ID for an authenticated saved design whose local session lost it', () => {
    const creation = {
      ownerVersionId: 6033,
      username: 'test13',
      serviceId: 210,
      imageUrl: 'https://cdn.example.com/wedding-dress.png',
    };
    const selected = { imageUrl: creation.imageUrl };
    expect(resolveAuthenticatedMainRoot(creation, selected, 'test13', 210)).toEqual({
      versionId: 6033,
      imageUrl: creation.imageUrl,
    });
  });

  it('rejects cross-service, other-business and conflicting history root IDs', () => {
    const creation = {
      ownerVersionId: 6033,
      username: 'test13',
      serviceId: 210,
      imageUrl: 'https://cdn.example.com/wedding-dress.png',
    };
    const selected = { imageUrl: creation.imageUrl, versionId: 6033 };
    expect(resolveAuthenticatedMainRoot(creation, selected, 'another-shop', 210)).toBeNull();
    expect(resolveAuthenticatedMainRoot(creation, selected, 'test13', 211)).toBeNull();
    expect(
      resolveAuthenticatedMainRoot(creation, { ...selected, versionId: 6034 }, 'test13', 210)
    ).toBeNull();
    expect(
      resolveAuthenticatedMainRoot(
        creation,
        { ...selected, imageUrl: 'https://cdn.example.com/other.png' },
        'test13',
        210
      )
    ).toBeNull();
    expect(resolveAuthenticatedMainRoot(null, selected, 'test13', 210)).toBeNull();
  });

  it('does not infer a saved parent ID from a public design with no authenticated owner', () => {
    expect(
      resolveAuthenticatedMainRoot(
        {
          imageUrl: 'https://cdn.example.com/public.png',
          username: 'test13',
          serviceId: 210,
        },
        { imageUrl: 'https://cdn.example.com/public.png' },
        'test13',
        210
      )
    ).toBeNull();
  });
});
