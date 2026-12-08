import { consumerHistoryGet } from '../identity/consumerHistoryRead';
import { loadConsumerOrders } from './api';

jest.mock('../identity/consumerHistoryRead', () => ({
  consumerHistoryGet: jest.fn(),
}));

describe('global consumer orders API', () => {
  beforeEach(() => jest.clearAllMocks());

  test('loads verified global orders with no browser identity selector', async () => {
    (consumerHistoryGet as jest.Mock).mockResolvedValue({
      orders: [
        {
          order_id: 10,
          business: { username: 'diamond', name: 'Diamond Boutique' },
        },
      ],
      page: 0,
      size: 50,
      total_orders: 1,
      has_more: false,
      businesses_count: 1,
    });
    const result = await loadConsumerOrders(0, 50);
    expect(consumerHistoryGet).toHaveBeenCalledWith('/consumer/orders', { page: 0, size: 50 });
    expect(result.total_orders).toBe(1);
    expect(result.orders[0].business?.name).toBe('Diamond Boutique');
  });

  test('normalizes empty response without creating fake orders', async () => {
    (consumerHistoryGet as jest.Mock).mockResolvedValue(null);
    await expect(loadConsumerOrders()).resolves.toEqual({
      orders: [],
      page: 0,
      size: 50,
      total_orders: 0,
      has_more: false,
      businesses_count: 0,
    });
  });
});
