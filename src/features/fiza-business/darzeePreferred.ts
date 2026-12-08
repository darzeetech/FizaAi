/**
 * docs/fiza-darzee-preferred-discovery-qa-v1.md
 * Never infer Preferred from subscription, reviews or catalog visibility.
 * Only an explicit true public backend status authorizes the badge.
 */
export function isDarzeePreferred(...sources: unknown[]): boolean {
  return sources.some((source) => {
    if (!source || typeof source !== 'object') {
      return false;
    }

    const record = source as Record<string, unknown>;

    return record.darzeePreferred === true || record.darzee_preferred === true;
  });
}
