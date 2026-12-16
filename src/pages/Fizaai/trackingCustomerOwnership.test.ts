import {
  getTrackingVerifiedContext,
  trackingIdentityErrorMessage,
} from './trackingCustomerOwnership';

const originalBaseUrl = process.env.REACT_APP_BASE_API_URL;

afterEach(() => {
  window.localStorage.clear();
  jest.restoreAllMocks();

  if (originalBaseUrl === undefined) {
    delete process.env.REACT_APP_BASE_API_URL;
  } else {
    process.env.REACT_APP_BASE_API_URL = originalBaseUrl;
  }
});

describe('Fiza tracking ownership errors', () => {
  it('does not call a missing endpoint a wrong phone number', () => {
    expect(
      trackingIdentityErrorMessage(404, 'No static resource customer/tracking/abc/review-context.')
    ).toMatch(/not deployed/);
  });

  it('reports an actual order-identity rejection without falsely accepting it', () => {
    expect(trackingIdentityErrorMessage(404, 'Order not found')).toMatch(/could not be matched/);
  });

  it('requires customer re-authentication after expiry', () => {
    expect(trackingIdentityErrorMessage(401, '')).toMatch(/session has expired/);
  });

  it('does not encourage reclaiming an already-owned order', () => {
    expect(trackingIdentityErrorMessage(409, 'Customer already linked')).toMatch(
      /linked elsewhere/
    );
  });

  it('prevents unlimited claim-code attempts', () => {
    expect(trackingIdentityErrorMessage(429, '')).toMatch(/Too many/);
  });

  it('allows verification against the approved production API', async () => {
    process.env.REACT_APP_BASE_API_URL = 'https://backend.darzeeapp.com/';
    window.localStorage.setItem('userToken', JSON.stringify('customer-token'));
    const response = {
      order_id: 42,
      can_preview_review: true,
    };
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => response,
    } as Response);

    await expect(getTrackingVerifiedContext('tracking-id')).resolves.toEqual(response);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://backend.darzeeapp.com/customer/tracking/tracking-id/review-context',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer customer-token' }),
      })
    );
  });

  it('does not send customer credentials to an unapproved API origin', async () => {
    process.env.REACT_APP_BASE_API_URL = 'https://backend.darzeeapp.com.example.org/';
    window.localStorage.setItem('userToken', JSON.stringify('customer-token'));
    const fetchMock = jest.spyOn(global, 'fetch');

    await expect(getTrackingVerifiedContext('tracking-id')).rejects.toThrow(
      /not configured for an approved Darzee environment/
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
