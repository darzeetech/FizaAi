import { ensureImageReady, waitForImageBatch, warmImages } from './imagePreload';

class ControlledImage {
  static requests: ControlledImage[] = [];
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  decoding = '';

  set src(_value: string) {
    ControlledImage.requests.push(this);
  }
}

const originalImage = window.Image;

beforeEach(() => {
  jest.useFakeTimers();
  ControlledImage.requests = [];
  window.Image = ControlledImage as unknown as typeof Image;
});

afterEach(() => {
  window.Image = originalImage;
  jest.useRealTimers();
});

test('cancelling background warming stops queued requests but preserves active sharing', async () => {
  const cancel = warmImages(['warm-first', 'warm-second'], { concurrency: 1 });
  jest.runOnlyPendingTimers();
  expect(ControlledImage.requests).toHaveLength(1);

  const active = ensureImageReady('warm-first');
  expect(ensureImageReady('warm-first')).toBe(active);
  cancel();
  ControlledImage.requests[0].onload?.();
  await active;
  await Promise.resolve();
  expect(ControlledImage.requests).toHaveLength(1);
});

test('batch timeout stops scheduling remaining images', async () => {
  const waiting = waitForImageBatch(['timeout-first', 'timeout-second'], {
    concurrency: 1,
    timeoutMs: 10,
    minimumMs: 0,
  });
  jest.advanceTimersByTime(10);
  await waiting;

  ControlledImage.requests[0].onload?.();
  await Promise.resolve();
  expect(ControlledImage.requests).toHaveLength(1);
});

test('aborting a batch stops queued images and releases the waiter', async () => {
  const controller = new AbortController();
  const waiting = waitForImageBatch(['abort-first', 'abort-second'], {
    concurrency: 1,
    minimumMs: 0,
    signal: controller.signal,
  });
  controller.abort();
  await waiting;

  ControlledImage.requests[0].onload?.();
  await Promise.resolve();
  expect(ControlledImage.requests).toHaveLength(1);
});
