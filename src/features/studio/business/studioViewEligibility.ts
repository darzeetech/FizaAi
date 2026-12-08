/**
 * Keep angle/component edits tied to a real main Fiza version.
 * Legacy saved-session fingerprints sometimes differ after catalog hydration.
 * A restored owner version is allowed only while its restored form is unchanged.
 */
export type ViewMainVersion = {
  versionId?: number;
  imageUrl: string;
  fingerprint: string;
  isInspiration?: boolean;
  isRestoredForViews?: boolean;
};

export type RestoredViewBaseline = {
  versionId: number;
  imageUrl: string;
  fingerprint: string;
};

export function eligibleMainViewSource(
  version: ViewMainVersion | null,
  currentFingerprint: string,
  restoredBaseline: RestoredViewBaseline | null,
  authenticatedHistoryRoot: { versionId: number; imageUrl: string } | null = null
): string {
  if (
    !version ||
    !Number.isSafeInteger(version.versionId) ||
    Number(version.versionId) <= 0 ||
    version.isInspiration ||
    !/^https:\/\//i.test(version.imageUrl)
  ) {
    return '';
  }

  // This record is obtained through the authenticated user's Version History
  // selection, never a public Collective parse. Its exact root ID and image
  // must match the selected main version. Current catalog fingerprints are
  // irrelevant when generating a view of that ORIGINAL saved source.
  if (
    authenticatedHistoryRoot &&
    authenticatedHistoryRoot.versionId === version.versionId &&
    authenticatedHistoryRoot.imageUrl === version.imageUrl
  ) {
    return version.imageUrl;
  }

  if (version.fingerprint === currentFingerprint) {
    return version.imageUrl;
  }

  const savedIsUnchanged = Boolean(
    version.isRestoredForViews &&
      restoredBaseline &&
      restoredBaseline.versionId === version.versionId &&
      restoredBaseline.imageUrl === version.imageUrl &&
      restoredBaseline.fingerprint === currentFingerprint
  );

  return savedIsUnchanged ? version.imageUrl : '';
}

/**
 * ownerVersionId is supplied only by the authenticated Version History
 * selection, never by parseBusinessStudioCreation from public Collective.
 * Thus a history reopen does not require the original tab's sessionStorage.
 */
export function canRestoreFromAuthenticatedHistory(creation: {
  ownerVersionId?: number;
  imageUrl: string;
}): boolean {
  return (
    Number.isSafeInteger(creation.ownerVersionId) &&
    Number(creation.ownerVersionId) > 0 &&
    /^https:\/\//i.test(creation.imageUrl)
  );
}

/**
 * The only fallback for a missing browser-session version ID is the original
 * authenticated Fiza Version History selection. Do not infer ID/ownership
 * from a public Collective recipe, a child image, or another merchant.
 */
export function resolveAuthenticatedMainRoot(
  creation: {
    ownerVersionId?: number;
    imageUrl: string;
    username: string;
    serviceId: number;
  } | null,
  selected: { imageUrl: string; versionId?: number } | null,
  merchantUsername: string,
  selectedServiceId: number
): { versionId: number; imageUrl: string } | null {
  if (
    !creation ||
    !selected ||
    !canRestoreFromAuthenticatedHistory(creation) ||
    creation.username !== merchantUsername ||
    creation.serviceId !== selectedServiceId ||
    creation.imageUrl !== selected.imageUrl ||
    (selected.versionId != null && selected.versionId !== creation.ownerVersionId)
  ) {
    return null;
  }

  return { versionId: Number(creation.ownerVersionId), imageUrl: creation.imageUrl };
}
