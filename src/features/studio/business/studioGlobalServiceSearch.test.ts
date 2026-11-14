import { api } from '../../../utils/apiRequest';
import { searchGlobalStudioServices } from './studioGlobalServiceSearch';
import type { DiscoveryPreferences } from './studioDiscovery';

jest.mock('../../../utils/apiRequest', () => ({
  api: { getRequest: jest.fn() },
}));
const request = api.getRequest as jest.Mock;
const filters: DiscoveryPreferences = {
  idea: 'mens suit', category: 'Clothing', city: '',
  maxBudget: null, budgetCurrency: 'INR',
};
beforeEach(() => request.mockReset());

test('global search paginates public service names and filters by audience', async () => {
  request.mockResolvedValue({
    status: true,
    data: {
      content: [
        { business: {userName: 'maker', tailorName: 'Maker', city: 'Patiala'},
          service: {id: 11, type: 'service', name: '3 Piece Men Suit'} },
        { business: {userName: 'maker', tailorName: 'Maker', city: 'Patiala'},
          service: {id: 12, type: 'service', name: 'Women Suit'} },
        { business: {userName: 'maker', tailorName: 'Maker', city: 'Patiala'},
          service: {id: 13, type: 'product', name: 'Men Suit'} },
      ],
      totalItems: 64, totalPages: 3, currentPage: 0, isLastPage: false,
    },
  });
  const result = await searchGlobalStudioServices(filters, 0);
  expect(request).toHaveBeenCalledWith(
    expect.stringContaining('discovery/search?terms=suit%7Csuits%7Csuiting&page=0&size=24'),
    {}, {silent: true}
  );
  expect(result.hasMore).toBe(true);
  expect(result.results.map((row) => row.service?.id)).toEqual([11, 12]);
  expect(result.results.map((row) => row.level)).toEqual(['matching', 'related']);
});

test('city and price filters never promote unknown or mismatched records', async () => {
  request.mockResolvedValue({
    status: true,
    data: { content: [
      {business: {userName: 'maker', city: 'Patiala'},
        service: {id: 11, type: 'service', name: 'Men Suit', price: 10000, currency: 'INR'}},
      {business: {userName: 'maker2', city: 'Boston'},
        service: {id: 12, type: 'service', name: 'Men Suit', price: 10000, currency: 'USD'}},
    ], isLastPage: true },
  });
  const result = await searchGlobalStudioServices({
    ...filters, city: 'Patiala', maxBudget: 5000,
  }, 0);
  expect(result.results).toHaveLength(0);
  expect(result.hasMore).toBe(false);
});

test('invalid public search responses fail for safe directory fallback', async () => {
  request.mockResolvedValue({status: false});
  await expect(searchGlobalStudioServices(filters, 0)).rejects.toThrow('unavailable');
});
