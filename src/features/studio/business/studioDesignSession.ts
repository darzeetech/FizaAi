/**
 * Browser-tab-only history for AI designs made against public Darzee services.
 * Independent from Fiza cart: removing a cart item never removes its design.
 * This does NOT store tokens or persist images to Darzee orders.
 */

import { normalizeMaterialChoice } from './studioMaterials';
import type { StudioMaterialChoice } from './studioMaterials';
export type { StudioMaterialChoice } from './studioMaterials';

export type SavedBusinessDesign = {
  version: 1;
  owner: string;
  username: string;
  serviceId: number;
  options: Record<string, string | number | string[]>;
  materials: StudioMaterialChoice[];
  prompt: string;
  /** Private to signed-in tab session; not added to Collective design metadata. */
  pieceInstructions?: Record<string, string>;
  fingerprint: string;
  imageUrl: string;
  versionId?: number;
  collective?: boolean;
  pieceReferences?: Array<{ pieceId: string; imageUrl: string }>;
  savedAt: number;
};

const STORAGE_KEY = 'fiza:business-studio-designs:v1';
const MAX_SAVED = 24;

function authenticatedOwner(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const storedToken =
      window.localStorage.getItem('userToken') || window.localStorage.getItem('token') || '';

    if (!storedToken) {
      return null;
    }
    let token = storedToken;
    try {
      const parsed = JSON.parse(storedToken);

      if (typeof parsed === 'string') {
        token = parsed;
      }
    } catch {
      // JWTs are commonly stored directly rather than as JSON strings.
    }
    // A non-reversible fingerprint is a fallback if the Fiza profile has no
    // stable ID. Never write the token itself to design session storage.
    let hash = 2166136261;
    for (let i = 0; i < token.length; i++) {
      hash = Math.imul(hash ^ token.charCodeAt(i), 16777619);
    }
    const userJson =
      window.localStorage.getItem('userDetails') || window.localStorage.getItem('fizaaiuser');
    const user = userJson ? JSON.parse(userJson) : {};
    const detail = user?.user || user?.data?.user || user?.data || user;
    const id = detail?.id ?? detail?.user_id ?? detail?.userId;

    return id != null && String(id).trim()
      ? `fiza-user:${String(id)}`
      : `fiza-session:${(hash >>> 0).toString(36)}`;
  } catch {
    return null;
  }
}

export function businessDesignFingerprint(
  options: Record<string, string | number | string[]>,
  materials: StudioMaterialChoice[],
  prompt: string,
  pieceReferences: Array<{ pieceId: string; imageUrl: string }> = [],
  pieceInstructions: Record<string, string> = {}
): string {
  const normalizedOptions = Object.keys(options)
    .sort()
    .map((key) => [
      key,
      Array.isArray(options[key]) ? [...(options[key] as string[])].sort() : options[key],
    ]);
  const normalizedMaterials = materials
    .map((material) => {
      const normalized = normalizeMaterialChoice(material);

      return {
        id: normalized.id,
        mode: normalized.mode,
        pieceIds: normalized.pieceIds,
        variantId: normalized.variantId,
        quantity: normalized.quantity,
      };
    })
    .sort((left, right) => left.id.localeCompare(right.id));

  return JSON.stringify({
    options: normalizedOptions,
    materials: normalizedMaterials,
    prompt: prompt.trim(),
    pieceInstructions: Object.keys(pieceInstructions)
      .sort()
      .map((id) => [id, pieceInstructions[id]?.trim() || '']),
    pieceReferences: pieceReferences
      .map((ref) => ({ pieceId: ref.pieceId, imageUrl: ref.imageUrl }))
      .sort((left, right) => left.pieceId.localeCompare(right.pieceId)),
  });
}

function readRecords(): SavedBusinessDesign[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const records = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) || '[]');

    return Array.isArray(records) ? records : [];
  } catch {
    return [];
  }
}

export function readBusinessDesignVersions(
  username: string,
  serviceId: number
): SavedBusinessDesign[] {
  const owner = authenticatedOwner();

  if (!owner || !Number.isSafeInteger(serviceId) || serviceId <= 0) {
    return [];
  }

  return readRecords()
    .filter(
      (record) =>
        record?.version === 1 &&
        record.owner === owner &&
        record.username === username &&
        record.serviceId === serviceId &&
        typeof record.imageUrl === 'string' &&
        /^https:\/\//i.test(record.imageUrl) &&
        typeof record.fingerprint === 'string' &&
        record.options &&
        Array.isArray(record.materials)
    )
    .sort((a, b) => b.savedAt - a.savedAt);
}

export function readBusinessDesign(
  username: string,
  serviceId: number
): SavedBusinessDesign | null {
  return readBusinessDesignVersions(username, serviceId)[0] || null;
}

export function saveBusinessDesign(
  input: Omit<SavedBusinessDesign, 'version' | 'owner' | 'savedAt'>
): boolean {
  const owner = authenticatedOwner();

  if (
    !owner ||
    typeof window === 'undefined' ||
    !Number.isSafeInteger(input.serviceId) ||
    input.serviceId <= 0 ||
    !/^https:\/\//i.test(input.imageUrl)
  ) {
    return false;
  }
  const record: SavedBusinessDesign = {
    ...input,
    version: 1,
    owner,
    savedAt: Date.now(),
  };
  try {
    // Keep earlier successful versions independently of cart removal and
    // regeneration. Only replace the same Fiza version / exact image.
    const existing = readRecords().filter(
      (other) =>
        !(
          other.owner === owner &&
          other.username === input.username &&
          other.serviceId === input.serviceId &&
          ((input.versionId && other.versionId === input.versionId) ||
            other.imageUrl === input.imageUrl)
        )
    );
    window.sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([record, ...existing].slice(0, MAX_SAVED))
    );

    return true;
  } catch {
    // Expired/private session quotas must never prevent Studio from working.
    return false;
  }
}

/** Synchronize Collective publication without replacing design selections. */
export function updateBusinessDesignPublication(
  username: string,
  serviceId: number,
  versionId: number,
  collective: boolean
): void {
  const owner = authenticatedOwner();

  if (!owner || !Number.isSafeInteger(versionId) || versionId <= 0) {
    return;
  }
  const records = readRecords().map((record) =>
    record.owner === owner &&
    record.username === username &&
    record.serviceId === serviceId &&
    record.versionId === versionId
      ? { ...record, collective }
      : record
  );
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Publication succeeded on the Fiza backend even if session storage fails.
  }
}
