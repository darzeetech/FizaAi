import { ensureMerchantCustomer } from './customerCheckoutApi';
import { getValueFromLocalStorage } from '../../../utils/common';

jest.mock('../../../utils/common', () => ({
  getValueFromLocalStorage: jest.fn(),
}));

describe('Fiza online merchant customer resolution', () => {
  const originalFetch = global.fetch;
  const originalBase = process.env.REACT_APP_BASE_API_URL;

  beforeEach(() => {
    process.env.REACT_APP_BASE_API_URL = 'https://backend.stage.darzeeapp.com';
    (getValueFromLocalStorage as jest.Mock).mockReturnValue('verified-token');
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalBase === undefined) {
      delete process.env.REACT_APP_BASE_API_URL;
    } else {
      process.env.REACT_APP_BASE_API_URL = originalBase;
    }
    jest.clearAllMocks();
  });

  it('ensures the same verified account separately for each selected merchant', async () => {
    (global.fetch as jest.Mock)
      .mockResolvedValueOnce({
        ok: true,
        text: async () => JSON.stringify({ customer_id: 101 }),
      })
      .mockResolvedValueOnce({
        ok: true,
        text: async () => JSON.stringify({ customer_id: 202 }),
      });
    const profile = { first_name: 'Verified', last_name: 'Customer' };

    expect(await ensureMerchantCustomer('first', profile)).toEqual({ customer_id: 101 });
    expect(await ensureMerchantCustomer('second', profile)).toEqual({ customer_id: 202 });

    for (const username of ['first', 'second']) {
      expect(global.fetch).toHaveBeenCalledWith(
        `https://backend.stage.darzeeapp.com/customer/commerce/${username}/account/ensure`,
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({ Authorization: 'Bearer verified-token' }),
          body: JSON.stringify(profile),
        })
      );
    }
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it('propagates an identity conflict rather than treating it as a missing customer', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 409,
      text: async () => JSON.stringify({ message: 'Customer link requires identity verification' }),
    });

    await expect(ensureMerchantCustomer('first', { first_name: 'Verified' })).rejects.toThrow(
      'Customer link requires identity verification'
    );
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });
});
