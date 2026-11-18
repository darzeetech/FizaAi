import { api } from '../../../utils/apiRequest';
import { clearStudioDiscoveryCache, loadGroupedStudioServices } from './studioDiscoveryBatch';

jest.mock('../../../utils/apiRequest', () => ({ api: { getRequest: jest.fn() } }));
const request = api.getRequest as jest.Mock;

beforeEach(() => {
  clearStudioDiscoveryCache();
  request.mockReset();
});

test('one grouped request gives eight businesses visible service summaries', async () => {
  const businesses = Array.from({ length: 8 }, (_, i) => `business${i}`);
  request.mockResolvedValue({
    status: true,
    data: Object.fromEntries(
      businesses.map((name, i) => [name, [{ id: i + 1, name: 'Suit', type: 'service' }]])
    ),
  });
  const values = await loadGroupedStudioServices(businesses);
  expect(Object.values(values)).toHaveLength(8);
  expect(request).toHaveBeenCalledTimes(1);
  expect(request.mock.calls[0][0]).toContain('public/commerce/discovery/services?usernames=');
  await loadGroupedStudioServices(businesses);
  expect(request).toHaveBeenCalledTimes(1);
});

test('rejects malformed usernames and >8 without network calls', async () => {
  await expect(loadGroupedStudioServices(['../bad'])).rejects.toThrow();
  await expect(
    loadGroupedStudioServices(Array.from({ length: 9 }, (_, i) => `m${i}`))
  ).rejects.toThrow();
  expect(request).not.toHaveBeenCalled();
});

test('unlisted merchant is not converted to a private service', async () => {
  request.mockResolvedValue({ status: true, data: { public: [{ id: 1, type: 'service' }] } });
  const values = await loadGroupedStudioServices(['public', 'unpublished']);
  expect(values.public).toHaveLength(1);
  expect(values.unpublished).toEqual([]);
});

test('failed grouping rejects so caller can safely use current public catalog fallback', async () => {
  request.mockRejectedValue(new Error('404'));
  await expect(loadGroupedStudioServices(['merchant'])).rejects.toThrow('404');
});
