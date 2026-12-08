import { consumerHistoryGet } from '../identity/consumerHistoryRead';
import { loadConsumerAddresses } from './api';

jest.mock('../identity/consumerHistoryRead', () => ({
  consumerHistoryGet: jest.fn(),
}));

describe('verified Fiza address history', () => {
  beforeEach(() => jest.clearAllMocks());

  it('reads all addresses using the consumer token, without a business ID selector', async () => {
    (consumerHistoryGet as jest.Mock).mockResolvedValue([
      {
        id: 77,
        line1: 'Main Street',
        business: { boutique_id: 121, username: 'boutique-a' },
        usable_for_checkout: true,
      },
    ]);
    const addresses = await loadConsumerAddresses();
    expect(consumerHistoryGet).toHaveBeenCalledWith('/consumer/addresses');
    expect(addresses[0].business?.username).toBe('boutique-a');
  });

  it('does not silently hide authentication failures', async () => {
    (consumerHistoryGet as jest.Mock).mockRejectedValue(new Error('Session expired'));
    await expect(loadConsumerAddresses()).rejects.toThrow('Session expired');
  });
});
