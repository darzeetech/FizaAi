/**
 * docs/fiza-studio-version-history-batch-qa-v1.md
 * Read the children of 25 saved parent designs per HTTP request.
 * The caller supplies the existing authenticated single-parent fallback,
 * so a backend rollout or incomplete batch never hides saved designs.
 */
export type StudioHistoryParent = {
  id: number;
  userId: number;
  children?: number | null;
};

export async function loadStudioChildHistory<T extends { parentId: number | null; userId: number }>(
  parents: StudioHistoryParent[],
  readBatch: (parentIds: number[]) => Promise<Record<string, T[]>>,
  readOne: (parent: StudioHistoryParent) => Promise<T[]>
): Promise<T[]> {
  const unique = Array.from(
    new Map(
      parents
        .filter((parent) => parent.children && parent.children > 0)
        .map((parent) => [parent.id, parent])
    ).values()
  );
  const batches: StudioHistoryParent[][] = [];
  for (let i = 0; i < unique.length; i += 25) {
    batches.push(unique.slice(i, i + 25));
  }

  const results = await Promise.all(
    batches.map(async (batch) => {
      try {
        const received = await readBatch(batch.map((parent) => parent.id));

        if (!received || typeof received !== 'object' || Array.isArray(received)) {
          throw new Error('Invalid child-version batch');
        }
        const children: T[] = [];
        for (const parent of batch) {
          const versions = received[String(parent.id)];

          if (!Array.isArray(versions)) {
            throw new Error('Missing owner-scoped parent');
          }
          children.push(
            ...versions.filter(
              (version) =>
                Number(version?.parentId) === parent.id && Number(version?.userId) === parent.userId
            )
          );
        }

        return children;
      } catch {
        // Existing authenticated per-parent endpoint is a compatibility fallback.
        const fallback = await Promise.all(
          batch.map((parent) => readOne(parent).catch(() => [] as T[]))
        );

        return fallback
          .flat()
          .filter((version) =>
            batch.some(
              (parent) =>
                Number(version?.parentId) === parent.id && Number(version?.userId) === parent.userId
            )
          );
      }
    })
  );

  return results.flat();
}
