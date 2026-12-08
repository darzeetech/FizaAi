import { collectiveSocialToken, fetchPublicCollectiveSocial } from './collectiveSocialAuth';

/**
 * docs/fiza-collective-engagement-batch-qa-v1.md
 * Coalesce review cards mounted in one render into bounded public engagement
 * requests. Cache viewer-specific flags only for the current Fiza token.
 * Never invent zero counts on network errors or expose another viewer's flags.
 */
export type ReviewEngagementStatus = {
  likes: number;
  favorites: number;
  comments: number;
  liked: boolean;
  favorited: boolean;
};

export function isReviewEngagementStatus(value: any): value is ReviewEngagementStatus {
  return (
    Number.isSafeInteger(value?.likes) &&
    value.likes >= 0 &&
    Number.isSafeInteger(value?.favorites) &&
    value.favorites >= 0 &&
    Number.isSafeInteger(value?.comments) &&
    value.comments >= 0 &&
    typeof value?.liked === 'boolean' &&
    typeof value?.favorited === 'boolean'
  );
}

const MAX_BATCH = 20;
const TTL_MS = 45_000;
const cache = new Map<number, { status: ReviewEngagementStatus; until: number }>();
const pending = new Map<
  number,
  { finish: (value: ReviewEngagementStatus | null) => void; epoch: number }
>();
const inFlight = new Map<number, Promise<ReviewEngagementStatus | null>>();
let ownerToken = '';
let epoch = 0;
let flushTimer: ReturnType<typeof setTimeout> | null = null;

function currentEpoch(): number {
  const token = collectiveSocialToken();

  if (ownerToken !== token) {
    ownerToken = token;
    epoch += 1;
    cache.clear();
    inFlight.clear();
  }

  return epoch;
}

function baseUrl(): string {
  return String(process.env.REACT_APP_BASE_API_URL || '').replace(/\/+$/, '');
}

async function readOne(id: number): Promise<ReviewEngagementStatus | null> {
  try {
    const response = await fetchPublicCollectiveSocial(
      `${baseUrl()}/public/collective/reviews/${id}/engagement`,
      { cache: 'no-store' }
    );

    if (!response.ok) {
      return null;
    }
    const payload = await response.json();

    return isReviewEngagementStatus(payload) ? payload : null;
  } catch {
    return null;
  }
}

async function flush(): Promise<void> {
  flushTimer = null;
  const entries = Array.from(pending.entries());
  pending.clear();
  for (let start = 0; start < entries.length; start += MAX_BATCH) {
    const chunk = entries.slice(start, start + MAX_BATCH);
    const ids = chunk.map(([id]) => id);
    let payload: Record<string, unknown> = {};
    try {
      const response = await fetchPublicCollectiveSocial(
        `${baseUrl()}/public/collective/reviews/engagement?ids=${ids.join(',')}`,
        { cache: 'no-store' }
      );

      if (response.ok) {
        const received = await response.json();

        if (received && typeof received === 'object' && !Array.isArray(received)) {
          payload = received;
        }
      }
    } catch {
      // An old staging backend may not have the batch endpoint.
    }
    await Promise.all(
      chunk.map(async ([id, request]) => {
        const fromBatch = payload[String(id)];
        const status = isReviewEngagementStatus(fromBatch) ? fromBatch : await readOne(id);

        if (request.epoch === currentEpoch() && status) {
          cache.set(id, { status, until: Date.now() + TTL_MS });
          request.finish(status);
        } else {
          request.finish(null);
        }

        if (inFlight.has(id)) {
          inFlight.delete(id);
        }
      })
    );
  }
}

export function rememberReviewEngagement(id: number, status: ReviewEngagementStatus): void {
  currentEpoch();

  if (isReviewEngagementStatus(status)) {
    cache.set(id, { status, until: Date.now() + TTL_MS });
  }
}

export function invalidateReviewEngagement(id?: number): void {
  currentEpoch();

  if (id === undefined) {
    cache.clear();
  } else {
    cache.delete(id);
  }
}

export function readReviewEngagement(
  id: number,
  force = false
): Promise<ReviewEngagementStatus | null> {
  const requestEpoch = currentEpoch();

  if (!Number.isSafeInteger(id) || id < 1) {
    return Promise.resolve(null);
  }

  if (force) {
    cache.delete(id);
  }
  const existing = cache.get(id);

  if (existing && existing.until > Date.now()) {
    return Promise.resolve(existing.status);
  }
  const running = inFlight.get(id);

  if (running) {
    return running;
  }

  const promise = new Promise<ReviewEngagementStatus | null>((finish) => {
    pending.set(id, { finish, epoch: requestEpoch });
  });
  inFlight.set(id, promise);

  if (flushTimer === null) {
    flushTimer = setTimeout(() => void flush(), 0);
  }

  return promise;
}
