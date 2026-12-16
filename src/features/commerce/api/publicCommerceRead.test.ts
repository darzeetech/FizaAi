import { getPublicCommerce } from './publicCommerceRead';

const catalog = 'public/commerce/diamond/catalog?page_count=1&channel=COLLECTIVE';
const originalBase = process.env.REACT_APP_BASE_API_URL;
const originalFetch = global.fetch;

function response(value: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(value),
    json: async () => value,
  } as Response;
}

beforeEach(() => {
  process.env.REACT_APP_BASE_API_URL = 'https://example.test/';
  global.fetch = jest.fn();
});

afterEach(() => {
  global.fetch = originalFetch;

  if (originalBase === undefined) {
    delete process.env.REACT_APP_BASE_API_URL;
  } else {
    process.env.REACT_APP_BASE_API_URL = originalBase;
  }
});

test('joins identical concurrent reads but does not keep completed responses', async () => {
  let release!: (value: Response) => void;
  const fetchMock = global.fetch as jest.Mock;
  fetchMock.mockReturnValueOnce(new Promise<Response>((resolve) => (release = resolve)));
  const first = getPublicCommerce<{ rows: number[] }>(catalog);
  const second = getPublicCommerce<{ rows: number[] }>(catalog);

  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock).toHaveBeenCalledWith('https://example.test/' + catalog, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });
  release(response({ rows: [1] }));
  const [a, b] = await Promise.all([first, second]);
  a.data.rows.push(2);
  expect(b.data.rows).toEqual([1]);
  fetchMock.mockResolvedValueOnce(response({ rows: [3] }));
  expect((await getPublicCommerce(catalog)).data).toEqual({ rows: [3] });
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test('keeps merchant, environment, page, channel and filters isolated', async () => {
  const fetchMock = global.fetch as jest.Mock;
  fetchMock.mockImplementation(async () => response({}));
  const calls = [
    getPublicCommerce(catalog),
    getPublicCommerce(catalog.replace('diamond', 'another')),
    getPublicCommerce(catalog.replace('page_count=1', 'page_count=2')),
    getPublicCommerce(catalog.replace('COLLECTIVE', 'STOREFRONT')),
    getPublicCommerce(catalog + '&min_price=50'),
  ];
  process.env.REACT_APP_BASE_API_URL = 'https://other.example.test';
  calls.push(getPublicCommerce(catalog));

  await Promise.all(calls);
  expect(fetchMock).toHaveBeenCalledTimes(6);
});

test('failed shared requests are evicted and can be retried', async () => {
  const fetchMock = global.fetch as jest.Mock;
  fetchMock.mockResolvedValueOnce(response({}, 503));
  const results = await Promise.allSettled([
    getPublicCommerce(catalog),
    getPublicCommerce(catalog),
  ]);

  expect(results.map((result) => result.status)).toEqual(['rejected', 'rejected']);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  fetchMock.mockResolvedValueOnce(response({ available: true }));
  expect((await getPublicCommerce(catalog)).data).toEqual({ available: true });
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test('does not deduplicate unreviewed public routes or accept private routes', async () => {
  const fetchMock = global.fetch as jest.Mock;
  fetchMock.mockImplementation(async () => response({}));
  await Promise.all([
    getPublicCommerce('public/commerce/diamond/policies'),
    getPublicCommerce('public/commerce/diamond/policies'),
  ]);

  expect(fetchMock).toHaveBeenCalledTimes(2);
  await expect(getPublicCommerce('custom_outfit/1')).rejects.toThrow('Expected a public');
  expect(fetchMock).toHaveBeenCalledTimes(2);
});
