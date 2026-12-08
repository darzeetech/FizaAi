import type { CollectiveFeedSort } from './collectiveFeedUtils';

/**
 * One stable UI session across independently paged public feeds.
 * This is NOT a replacement for a future server-wide chronological cursor.
 *
 * Existing cards never move while the user is reading. Newly returned older
 * items append. Newer items wait for explicit user refresh/acceptance.
 */
export type TimelineRecord = {
  key: string;
  date: string;
};

export type TimelineState<T extends TimelineRecord> = {
  scope: string;
  items: T[];
  pending: T[];
};

function descendingDate<T extends TimelineRecord>(a: T, b: T) {
  const cmp = String(b.date || '').localeCompare(String(a.date || ''));

  return cmp || a.key.localeCompare(b.key);
}

export function seedTimeline<T extends TimelineRecord>(
  scope: string,
  incoming: T[],
  sort: CollectiveFeedSort
): TimelineState<T> {
  const unique = new Map<string, T>();
  incoming.forEach((entry) => {
    if (!unique.has(entry.key)) {
      unique.set(entry.key, entry);
    }
  });
  const items = Array.from(unique.values());

  return { scope, items: sort === 'latest' ? items.sort(descendingDate) : items, pending: [] };
}

export function reconcileTimeline<T extends TimelineRecord>(
  previous: TimelineState<T>,
  scope: string,
  incoming: T[],
  sort: CollectiveFeedSort
): TimelineState<T> {
  if (previous.scope !== scope || !previous.items.length) {
    return seedTimeline(scope, incoming, sort);
  }

  const byKey = new Map(incoming.map((entry) => [entry.key, entry] as const));
  const known = new Set(previous.items.map((entry) => entry.key));
  const priorPending = new Set(previous.pending.map((entry) => entry.key));
  const newest = previous.items[0].date;
  const nextItems = previous.items.map((entry) => byKey.get(entry.key) || entry);
  const nextPending = previous.pending.map((entry) => byKey.get(entry.key) || entry);
  const appended: T[] = [];

  for (const entry of incoming) {
    if (known.has(entry.key) || priorPending.has(entry.key)) {
      continue;
    }
    known.add(entry.key);

    if (sort === 'latest' && newest && entry.date && entry.date > newest) {
      nextPending.push(entry);
    } else {
      appended.push(entry);
    }
  }

  // Only sort the new tail; sorting all entries would jump the reader's position.
  if (sort === 'latest') {
    appended.sort(descendingDate);
  }

  return { scope, items: [...nextItems, ...appended], pending: nextPending };
}

export function acceptTimelineUpdates<T extends TimelineRecord>(
  previous: TimelineState<T>,
  sort: CollectiveFeedSort
): TimelineState<T> {
  const merged = [...previous.pending, ...previous.items];

  return seedTimeline(previous.scope, merged, sort);
}
