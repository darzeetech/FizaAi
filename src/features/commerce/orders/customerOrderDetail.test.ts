import { loadCustomerOrderDetail } from './customerOrderDetail';

describe('Fiza customer order detail source routing', () => {
  const previousBase = process.env.REACT_APP_BASE_API_URL;
  const previousFetch = global.fetch;

  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem('userToken', JSON.stringify('verified.test.token'));
    process.env.REACT_APP_BASE_API_URL = 'https://backend.stage.darzeeapp.com';
    global.fetch = jest.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ order: { order_id: 4112 } }),
    });
  });

  afterEach(() => {
    window.localStorage.clear();
    global.fetch = previousFetch;
    process.env.REACT_APP_BASE_API_URL = previousBase;
  });

  it('uses authenticated Fiza-only consumer details for Fiza AI orders', async () => {
    const details = await loadCustomerOrderDetail('diamondjewellery', 4112, 'FIZA_AI');

    expect(details.order?.order_id).toBe(4112);
    expect(global.fetch).toHaveBeenCalledWith(
      'https://backend.stage.darzeeapp.com/consumer/orders/4112/details',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer verified.test.token' }),
      })
    );
  });

  it('does not require a public Storefront username for a verified Fiza order', async () => {
    const details = await loadCustomerOrderDetail('', 4112, 'FIZA_AI');
    expect(details.order?.order_id).toBe(4112);
    expect(global.fetch).toHaveBeenCalledWith(
      'https://backend.stage.darzeeapp.com/consumer/orders/4112/details',
      expect.anything()
    );
  });

  it('loads authenticated details from the approved production API', async () => {
    process.env.REACT_APP_BASE_API_URL = 'https://backend.darzeeapp.com/';

    await loadCustomerOrderDetail('diamondjewellery', 4112, 'FIZA_AI');

    expect(global.fetch).toHaveBeenCalledWith(
      'https://backend.darzeeapp.com/consumer/orders/4112/details',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer verified.test.token' }),
      })
    );
  });

  it('rejects unapproved API origins before sending customer credentials', async () => {
    process.env.REACT_APP_BASE_API_URL = 'https://backend.darzeeapp.com.example.org/';

    await expect(loadCustomerOrderDetail('diamondjewellery', 4112, 'FIZA_AI')).rejects.toThrow(
      'approved Darzee API environment'
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it.each(['STOREFRONT', 'DARZEE_POS', null] as const)(
    'preserves the Storefront/POS route for source %s',
    async (source) => {
      await loadCustomerOrderDetail('diamondjewellery', 4112, source);
      expect(global.fetch).toHaveBeenCalledWith(
        'https://backend.stage.darzeeapp.com/customer/commerce/diamondjewellery/orders/4112',
        expect.anything()
      );
    }
  );

  it('does not retry a 404 on a less restricted endpoint', async () => {
    global.fetch = jest.fn().mockResolvedValue({ status: 404, ok: false, json: async () => ({}) });

    await expect(loadCustomerOrderDetail('diamondjewellery', 4112, 'FIZA_AI')).rejects.toThrow(
      'not available for your verified Fiza account'
    );
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('rejects missing authenticated token before requesting any details', async () => {
    window.localStorage.clear();

    await expect(loadCustomerOrderDetail('diamondjewellery', 4112, 'FIZA_AI')).rejects.toThrow(
      'Sign in to Fiza'
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });
});
