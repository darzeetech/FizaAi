import { api } from '../../../utils/apiRequest';
import { loadGlobalStudioServicePage } from './studioGlobalServiceSearch';

jest.mock('../../../utils/apiRequest', () => ({ api: { getRequest: jest.fn() } }));
const request = api.getRequest as jest.Mock;

beforeEach(() => request.mockReset());

test('indexes public services across the directory with a single quiet GET', async () => {
  request.mockResolvedValue({
    status: true,
    data: {
      content: [
        {
          business: {
            userName: 'fashionspecialist1',
            tailorName: 'Veda',
            city: 'Agra',
            country: 'India',
          },
          service: { type: 'service', id: 901, name: 'Wedding Dress', price: 4000 },
        },
      ],
      lastPage: true,
    },
  });
  const result = await loadGlobalStudioServicePage(['gown', 'dress'], 0);
  expect(result.hits).toHaveLength(1);
  expect(result.hits[0].business.tailorName).toBe('Veda');
  expect(result.hits[0].service.name).toBe('Wedding Dress');
  expect(result.lastPage).toBe(true);
  expect(request).toHaveBeenCalledWith(
    expect.stringContaining('terms=gown%7Cdress'),
    {},
    { silent: true }
  );
});

test('rejects malformed and private-looking records without inventing business IDs', async () => {
  request.mockResolvedValue({
    status: true,
    data: {
      content: [
        { business: { userName: '../private' }, service: { type: 'service', id: 1 } },
        { business: { userName: 'public' }, service: { type: 'product', id: 2 } },
        { business: { userName: 'real' }, service: { type: 'service', id: 3 } },
      ],
      lastPage: true,
    },
  });
  const result = await loadGlobalStudioServicePage(['suit'], 0);
  expect(result.hits.map((hit) => hit.business.userName)).toEqual(['real']);
});

test('invalid terms or unavailable API fail closed for grouped-catalog fallback', async () => {
  await expect(loadGlobalStudioServicePage(['../admin'], 0)).rejects.toThrow('Invalid');
  await expect(loadGlobalStudioServicePage(['suit'], 999)).rejects.toThrow('Invalid');
  expect(request).not.toHaveBeenCalled();
  request.mockResolvedValue({ status: false });
  await expect(loadGlobalStudioServicePage(['suit'], 0)).rejects.toThrow('unavailable');
});
