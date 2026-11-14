import { useEffect, useMemo, useState } from 'react';
import {
  areImagesReady,
  waitForImageBatch,
} from '../fiza-data/imagePreload';

type ImageBatchOptions = {
  concurrency?: number;
  timeoutMs?: number;
  minimumMs?: number;
};

export function useImageBatchReady(
  urls: Array<string | null | undefined>,
  options: ImageBatchOptions = {}
) {
  const sourceKey = JSON.stringify(
    urls
      .map((url) => String(url || '').trim())
      .filter(Boolean)
  );

  const normalized = useMemo(
    () => Array.from(new Set(JSON.parse(sourceKey) as string[])),
    [sourceKey]
  );

  const [ready, setReady] = useState(() => areImagesReady(normalized));

  useEffect(() => {
    if (areImagesReady(normalized)) {
      setReady(true);
      return;
    }

    let cancelled = false;
    setReady(false);

    void waitForImageBatch(normalized, options).then(() => {
      if (!cancelled) {
        setReady(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [
    normalized,
    options.concurrency,
    options.minimumMs,
    options.timeoutMs,
  ]);

  return ready;
}
