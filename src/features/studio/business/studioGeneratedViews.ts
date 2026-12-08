import type { DesignView } from './StudioDesignGallery';
import { api } from '../../../utils/apiRequest';
import { subjectFromImageData, viewVisualPrompt } from './studioVisualPrompt';
import {
  groupViewVersions,
  parseViewVersion,
  type StudioViewGroup,
  type RemoteFizaImageVersion,
} from './studioViewVersionModel';

export type ViewRequest = {
  key: string;
  label: string;
  instruction: string;
  pieceId?: string;
  userInstructions?: string;
};

const STORAGE_KEY = 'fiza:studio-extra-views:v1';

function ownerKey(): string {
  if (typeof window === 'undefined') {
    return '';
  }
  const token =
    window.localStorage.getItem('userToken') || window.localStorage.getItem('token') || '';

  if (!token) {
    return '';
  }
  let hash = 2166136261;
  for (const char of token) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  }

  return (hash >>> 0).toString(36);
}

/**
 * Session cache of real backend images; the authoritative history is the
 * authenticated Fiza image-versions API. Never store a fabricated image ID.
 */
function sessionRecords(parentId: number): DesignView[] {
  if (!Number.isSafeInteger(parentId) || parentId <= 0) {
    return [];
  }
  const owner = ownerKey();

  if (!owner) {
    return [];
  }
  try {
    const storage = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) || '{}');
    const rows = storage[owner + ':' + parentId];

    if (!Array.isArray(rows)) {
      return [];
    }

    return rows
      .filter(
        (view: any) =>
          typeof view?.id === 'string' &&
          typeof view?.label === 'string' &&
          typeof view?.imageUrl === 'string' &&
          /^https:\/\//i.test(view.imageUrl)
      )
      .slice(-240);
  } catch {
    return [];
  }
}

const SELECTION_KEY = 'fiza:studio-selected-view-versions:v1';
function selectedVersion(parentId: number, key: string) {
  const owner = ownerKey();

  if (!owner) {
    return '';
  }
  try {
    const chosen = JSON.parse(window.sessionStorage.getItem(SELECTION_KEY) || '{}');

    return String(chosen[owner + ':' + parentId + ':' + key] || '');
  } catch {
    return '';
  }
}

export function selectStudioViewVersion(parentId: number, viewKey: string, id: string) {
  const owner = ownerKey();

  if (!owner || !Number.isSafeInteger(parentId) || parentId <= 0) {
    return;
  }
  const allowed = readStudioViewGroups(parentId)
    .find((group) => group.key === viewKey)
    ?.versions.some((version) => version.id === id);

  if (!allowed) {
    return;
  }
  try {
    const chosen = JSON.parse(window.sessionStorage.getItem(SELECTION_KEY) || '{}');
    window.sessionStorage.setItem(
      SELECTION_KEY,
      JSON.stringify({
        ...chosen,
        [owner + ':' + parentId + ':' + viewKey]: id,
      })
    );
  } catch {
    /* Browsers can disable session storage. */
  }
}

export function readStudioViewGroups(parentId: number): StudioViewGroup[] {
  return groupViewVersions(
    sessionRecords(parentId).map((view) => ({
      id: view.id,
      viewKey: view.viewKey || view.label.toLowerCase(),
      label: view.label,
      imageUrl: view.imageUrl,
      backendVersion: view.backendVersion,
    }))
  );
}

/** STUDIO_FINALIZED_PUBLIC_GALLERY_QA.md: selected genuine child IDs only. */
export function selectedPublicViewIds(rootId: number): number[] {
  return readStudioExtraViews(rootId)
    .map((view) => Number(view.id))
    .filter((id) => Number.isSafeInteger(id) && id > 0)
    .slice(0, 24);
}

export function readStudioExtraViews(parentId: number): DesignView[] {
  return readStudioViewGroups(parentId).map((group) => {
    const selected = selectedVersion(parentId, group.key);
    const current =
      group.versions.find((v) => v.id === selected) || group.versions[group.versions.length - 1];

    return {
      id: current.id,
      viewKey: group.key,
      label: group.label,
      imageUrl: current.imageUrl,
      backendVersion: current.backendVersion,
    };
  });
}

export function saveStudioExtraView(parentId: number, view: DesignView, selectAfterSave = true) {
  const owner = ownerKey();

  if (
    !owner ||
    !Number.isSafeInteger(parentId) ||
    parentId <= 0 ||
    !/^https:\/\//i.test(view.imageUrl) ||
    !/^\d+$/.test(view.id)
  ) {
    return;
  }
  try {
    const all = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) || '{}');
    const key = owner + ':' + parentId;
    const previous = sessionRecords(parentId);
    const next = [...previous.filter((v) => v.id !== view.id), view].slice(-240);
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...all, [key]: next }));

    // STUDIO_RESULT_MULTIVIEW_QA.md: a new user-generated view becomes active.
    // Backend hydration is cache-only and must preserve explicit V1/V2 selections.
    if (selectAfterSave && view.viewKey) {
      selectStudioViewVersion(parentId, view.viewKey, view.id);
    }
  } catch {
    /* Newly generated image stays in memory if storage is unavailable. */
  }
}

/** Existing authenticated API, which returns actual Fiza child versions. */
export async function syncStudioViewsFromBackend(parentId: number): Promise<DesignView[]> {
  if (!Number.isSafeInteger(parentId) || parentId <= 0 || !ownerKey()) {
    return [];
  }
  for (let page = 0; page < 3; page++) {
    const url =
      'fiza/image/fetch_by_parent?pageNo=' +
      page +
      '&pageSize=100&sortBy=id&sortDir=ASC&parentId=' +
      parentId;
    const response = await api.getRequest(url, { Accept: '*/*' });

    if (!response?.status) {
      throw new Error('Saved view history is temporarily unavailable');
    }
    const rows: RemoteFizaImageVersion[] = response?.data?.content || [];

    if (!Array.isArray(rows)) {
      throw new Error('Unexpected Fiza version response');
    }
    rows.forEach((row) => {
      const version = parseViewVersion(row, parentId);

      if (version) {
        saveStudioExtraView(parentId, version, false);
      }
    });
    const totalPages = Number(response?.data?.totalPages || 1);

    if (page + 1 >= totalPages) {
      break;
    }
  }

  return readStudioExtraViews(parentId);
}

/**
 * Edit must keep the original business/free provenance and the main view as
 * image reference. Angles never modify purchase configuration.
 */
export function createViewEditBody(
  rawData: unknown,
  mainImageUrl: string,
  request: ViewRequest
): { data: string; topFebric: string; bottomFebric: string } {
  const base = typeof rawData === 'string' ? JSON.parse(rawData) : rawData;

  if (
    !base ||
    typeof base !== 'object' ||
    Array.isArray(base) ||
    !/^https:\/\//i.test(mainImageUrl)
  ) {
    throw new Error('A valid original image and saved design are required.');
  }
  const data = {
    ...(base as Record<string, unknown>),
    studioView: { schema: 1, key: request.key, label: request.label },
    specialInstructions: [
      viewVisualPrompt({
        subject: subjectFromImageData(base as Record<string, any>),
        viewKey: request.key,
        label: request.label,
        originalInstructions: String((base as any).specialInstructions || ''),
        optionalInstructions: request.userInstructions,
      }),
      request.instruction,
    ]
      .filter(Boolean)
      .join('\n'),
  };

  return {
    data: JSON.stringify(data),
    topFebric: mainImageUrl,
    bottomFebric: '',
  };
}

export function defaultViewRequests(
  pieceNames: { id: string; name: string }[] = []
): ViewRequest[] {
  return [
    {
      key: 'front',
      label: 'Front',
      instruction:
        'Recreate the exact same design from the front, full view, with updated quality only.',
    },
    {
      key: 'back',
      label: 'Back',
      instruction: 'Show the exact same design from the back, full view.',
    },
    {
      key: 'left',
      label: 'Left side',
      instruction: 'Show the exact same design from the left side, full view.',
    },
    {
      key: 'right',
      label: 'Right side',
      instruction: 'Show the exact same design from the right side, full view.',
    },
    ...pieceNames.slice(0, 12).map((piece) => ({
      key: `piece:${piece.id}`,
      label: piece.name,
      pieceId: piece.id,
      instruction: `Isolate only the "${piece.name}" component from the original item. Display this component independently, preserving the details and finish.`,
    })),
  ];
}
