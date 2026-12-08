/**
 * One Fiza creation owns independent view histories, despite backend versions
 * being numbered globally among siblings. No new image IDs or coin accounting.
 */
export type RemoteFizaImageVersion = {
  id?: number | string;
  parentId?: number | string | null;
  data?: string | Record<string, unknown>;
  imageUrl?: string;
  version?: number;
  createdAt?: string;
};

export type StudioViewVersion = {
  id: string;
  viewKey: string;
  label: string;
  imageUrl: string;
  ordinal: number;
  backendVersion?: number;
};

export type StudioViewGroup = {
  key: string;
  label: string;
  versions: StudioViewVersion[];
};

export function parseViewVersion(
  row: RemoteFizaImageVersion,
  rootId: number
): Omit<StudioViewVersion, 'ordinal'> | null {
  if (!Number.isSafeInteger(rootId) || rootId <= 0 || Number(row.parentId) !== rootId) {
    return null;
  }
  const id = Number(row.id);

  if (
    !Number.isSafeInteger(id) ||
    id <= 0 ||
    typeof row.imageUrl !== 'string' ||
    !/^https:\/\//i.test(row.imageUrl)
  ) {
    return null;
  }
  try {
    const data = typeof row.data === 'string' ? JSON.parse(row.data) : row.data;
    const view =
      data && typeof data === 'object' && !Array.isArray(data)
        ? (data as Record<string, any>).studioView
        : null;

    if (
      view?.schema !== 1 ||
      typeof view?.key !== 'string' ||
      !/^(front|back|left|right|side|piece:[a-zA-Z0-9_-]{1,80})$/.test(view.key) ||
      typeof view?.label !== 'string' ||
      !view.label.trim()
    ) {
      return null;
    }

    return {
      id: String(id),
      viewKey: view.key,
      label: view.label.trim(),
      imageUrl: row.imageUrl,
      backendVersion: Number.isSafeInteger(row.version) ? row.version : undefined,
    };
  } catch {
    return null;
  }
}

export function groupViewVersions(
  entries: Array<Omit<StudioViewVersion, 'ordinal'>>
): StudioViewGroup[] {
  const seen = new Map<string, Omit<StudioViewVersion, 'ordinal'>>();
  entries.forEach((entry) => {
    if (!entry.id || !entry.viewKey || !entry.label || !/^https:\/\//i.test(entry.imageUrl)) {
      return;
    }
    seen.set(entry.id, entry);
  });
  const grouped = new Map<string, Array<Omit<StudioViewVersion, 'ordinal'>>>();
  Array.from(seen.values())
    .sort((a, b) => Number(a.id) - Number(b.id))
    .forEach((entry) => {
      const list = grouped.get(entry.viewKey) || [];
      list.push(entry);
      grouped.set(entry.viewKey, list);
    });

  return Array.from(grouped.entries()).map(([key, versions]) => ({
    key,
    label: versions[versions.length - 1].label,
    versions: versions.map((version, index) => ({ ...version, ordinal: index + 1 })),
  }));
}

export function remoteViewGroups(
  rootId: number,
  remote: RemoteFizaImageVersion[]
): StudioViewGroup[] {
  return groupViewVersions(
    remote.flatMap((row) => {
      const parsed = parseViewVersion(row, rootId);

      return parsed ? [parsed] : [];
    })
  );
}
