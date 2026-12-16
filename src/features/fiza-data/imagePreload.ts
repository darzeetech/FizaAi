type WarmImagesOptions = {
  concurrency?: number;
  delayMs?: number;
};

type WaitForImageBatchOptions = {
  concurrency?: number;
  timeoutMs?: number;
  minimumMs?: number;
  signal?: AbortSignal;
};

const warmedImages = new Set<string>();
const readyImages = new Set<string>();
const inFlightImages = new Map<string, Promise<boolean>>();
const MAX_TRACKED_IMAGES = 320;

function rememberImage(set: Set<string>, url: string) {
  set.add(url);

  while (set.size > MAX_TRACKED_IMAGES) {
    const oldest = set.values().next().value as string | undefined;

    if (!oldest) {
      break;
    }
    set.delete(oldest);
  }
}

function uniqueImageUrls(urls: Array<string | null | undefined>) {
  return Array.from(
    new Set(
      urls.map((url) => String(url || '').trim()).filter((url): url is string => Boolean(url))
    )
  );
}

export function isImageReady(url?: string | null) {
  return Boolean(url && readyImages.has(url));
}

export function areImagesReady(urls: Array<string | null | undefined>) {
  const unique = uniqueImageUrls(urls);

  return unique.length === 0 || unique.every((url) => readyImages.has(url));
}

export function markImageReady(url?: string | null) {
  if (url) {
    rememberImage(warmedImages, url);
    rememberImage(readyImages, url);
  }
}

export function ensureImageReady(url?: string | null): Promise<boolean> {
  const normalized = String(url || '').trim();

  if (!normalized) {
    return Promise.resolve(false);
  }

  if (readyImages.has(normalized)) {
    return Promise.resolve(true);
  }

  const existing = inFlightImages.get(normalized);

  if (existing) {
    return existing;
  }

  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(false);
  }

  rememberImage(warmedImages, normalized);

  const promise = new Promise<boolean>((resolve) => {
    const image = new Image();
    image.decoding = 'async';

    image.onload = async () => {
      try {
        if (typeof image.decode === 'function') {
          await image.decode();
        }
      } catch {
        // onload is sufficient; decode is an extra blank-frame guard.
      }

      markImageReady(normalized);
      inFlightImages.delete(normalized);
      resolve(true);
    };

    image.onerror = () => {
      warmedImages.delete(normalized);
      inFlightImages.delete(normalized);
      resolve(false);
    };

    image.src = normalized;
  });

  inFlightImages.set(normalized, promise);

  return promise;
}

// docs/fiza-image-preload-cancellation-v1.md: stop queued work, not shared active requests.
async function runImageQueue(urls: string[], concurrency: number, isCancelled: () => boolean) {
  let cursor = 0;

  const worker = async () => {
    while (!isCancelled() && cursor < urls.length) {
      const index = cursor++;
      await ensureImageReady(urls[index]);
    }
  };

  const workers = Array.from({ length: Math.min(Math.max(1, concurrency), urls.length) }, () =>
    worker()
  );

  await Promise.all(workers);
}

export async function waitForImageBatch(
  urls: Array<string | null | undefined>,
  options: WaitForImageBatchOptions = {}
) {
  const unique = uniqueImageUrls(urls);

  if (options.signal?.aborted || unique.length === 0 || areImagesReady(unique)) {
    return;
  }

  const { concurrency = 4, timeoutMs = 1400, minimumMs = 180, signal } = options;
  let stopped = false;

  const startedAt = Date.now();
  let timeoutId: number | null = null;

  let stopWaiting = () => {};
  const timeout = new Promise<void>((resolve) => {
    stopWaiting = () => {
      stopped = true;
      resolve();
    };
    timeoutId = window.setTimeout(stopWaiting, timeoutMs);
  });

  signal?.addEventListener('abort', stopWaiting, { once: true });
  await Promise.race([runImageQueue(unique, concurrency, () => stopped), timeout]);
  signal?.removeEventListener('abort', stopWaiting);

  if (timeoutId !== null) {
    window.clearTimeout(timeoutId);
  }

  const elapsed = Date.now() - startedAt;

  if (!signal?.aborted && elapsed < minimumMs) {
    await new Promise<void>((resolve) => {
      window.setTimeout(resolve, minimumMs - elapsed);
    });
  }
}

export function warmImages(
  urls: Array<string | null | undefined>,
  options: WarmImagesOptions = {}
) {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const { concurrency = 3, delayMs = 0 } = options;
  const queue = uniqueImageUrls(urls).filter(
    (url) => !readyImages.has(url) && !inFlightImages.has(url)
  );

  if (queue.length === 0) {
    return () => {};
  }

  let cancelled = false;

  const timer = window.setTimeout(() => {
    if (cancelled) {
      return;
    }

    void runImageQueue(queue, concurrency, () => cancelled);
  }, delayMs);

  return () => {
    cancelled = true;
    window.clearTimeout(timer);
  };
}
