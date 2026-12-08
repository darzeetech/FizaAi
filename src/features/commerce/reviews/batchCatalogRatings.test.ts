import {
  catalogRatingKey,
  invalidateCatalogRatingBatch,
  loadBatchedCatalogRatings,
} from './batchCatalogRatings';

describe('bounded Fiza Shop public item rating batches', () => {
  const originalBase = process.env.REACT_APP_BASE_API_URL;
  const originalFetch = global.fetch;
  beforeEach(() => {
    (global as any).fetch = jest.fn();
    process.env.REACT_APP_BASE_API_URL = 'https://backend.stage.darzeeapp.com';
    invalidateCatalogRatingBatch();
    jest.restoreAllMocks();
  });
  afterAll(() => {
    global.fetch = originalFetch;
    process.env.REACT_APP_BASE_API_URL = originalBase;
  });

  test('loads 24 distinct Shop ratings with exactly one request and reuses the cache', async () => {
    const keys = Array.from({ length: 24 }, (_, i) =>
      catalogRatingKey('business', i % 2 ? 'service' : 'product', i + 1)
    );
    const payload = Object.fromEntries(keys.map((key) => [key, { count: 2, average: 4.5 }]));
    const fetcher = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue({ ok: true, json: async () => payload } as Response);

    const first = await loadBatchedCatalogRatings(keys);
    expect(first.fallbackKeys).toEqual([]);
    expect(Object.keys(first.ratings)).toHaveLength(24);
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(String(fetcher.mock.calls[0][0])).toContain('ratings?items=');

    const second = await loadBatchedCatalogRatings(keys);
    expect(Object.keys(second.ratings)).toHaveLength(24);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  test('requests only newly loaded page ratings', async () => {
    const fetcher = jest.spyOn(global, 'fetch').mockImplementation(async (url) => {
      const encoded = String(url).split('?items=')[1];
      const keys = encoded.split(',').map(decodeURIComponent);

      return {
        ok: true,
        json: async () => Object.fromEntries(keys.map((key) => [key, { count: 0, average: null }])),
      } as Response;
    });
    await loadBatchedCatalogRatings(['m:product:1', 'm:product:2']);
    await loadBatchedCatalogRatings(['m:product:1', 'm:product:2', 'm:product:3']);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(String(fetcher.mock.calls[1][0])).toContain('m%3Aproduct%3A3');
    expect(String(fetcher.mock.calls[1][0])).not.toContain('m%3Aproduct%3A1');
  });

  test('falls back to existing item ratings if backend batch is unavailable', async () => {
    const fetcher = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue({ ok: false, status: 404 } as Response);
    const result = await loadBatchedCatalogRatings(['m:service:2']);
    expect(result.fallbackKeys).toEqual(['m:service:2']);
    expect(result.ratings).toEqual({});
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  test('missing or invalid summaries are not silently treated as zero reviews', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ 'm:product:1': { count: 5, average: 4.8 } }),
    } as Response);
    const response = await loadBatchedCatalogRatings(['m:product:1', 'm:service:2']);
    expect(response.ratings['m:product:1']).toEqual({ count: 5, average: 4.8 });
    expect(response.fallbackKeys).toEqual(['m:service:2']);
  });
});
