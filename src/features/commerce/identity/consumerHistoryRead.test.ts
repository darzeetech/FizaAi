import { consumerHistoryGet } from './consumerHistoryRead';

describe('consumer history API environment', () => {
  const previousBase = process.env.REACT_APP_BASE_API_URL;
  const previousFetch = global.fetch;

  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem('userToken', JSON.stringify('verified.test.token'));
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ orders: [] }),
    });
  });

  afterEach(() => {
    window.localStorage.clear();
    global.fetch = previousFetch;
    process.env.REACT_APP_BASE_API_URL = previousBase;
  });

  it.each(['https://backend.stage.darzeeapp.com/', 'https://backend.darzeeapp.com/'])(
    'loads customer history from approved API origin %s',
    async (base) => {
      process.env.REACT_APP_BASE_API_URL = base;

      await consumerHistoryGet('/consumer/orders', { page: 0, size: 20 });

      expect(global.fetch).toHaveBeenCalledWith(
        `${base.replace(/\/$/, '')}/consumer/orders?page=0&size=20`,
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({ Authorization: 'Bearer verified.test.token' }),
        })
      );
    }
  );

  it('rejects lookalike origins without sending the customer token', async () => {
    process.env.REACT_APP_BASE_API_URL = 'https://backend.darzeeapp.com.example.org/';

    await expect(consumerHistoryGet('/consumer/orders')).rejects.toThrow('approved environment');
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
