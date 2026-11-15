import { trackingIdentityErrorMessage } from './trackingCustomerOwnership';

describe('Fiza tracking ownership errors', () => {
  it('does not call a missing staging endpoint a wrong phone number', () => {
    expect(trackingIdentityErrorMessage(
      404,
      'No static resource customer/tracking/abc/review-context.'
    )).toMatch(/not deployed/);
  });

  it('reports an actual order-identity rejection without falsely accepting it', () => {
    expect(trackingIdentityErrorMessage(404, 'Order not found'))
      .toMatch(/could not be matched/);
  });

  it('requires customer re-authentication after expiry', () => {
    expect(trackingIdentityErrorMessage(401, '')).toMatch(/session has expired/);
  });

  it('does not encourage reclaiming an already-owned order', () => {
    expect(trackingIdentityErrorMessage(409, 'Customer already linked'))
      .toMatch(/linked elsewhere/);
  });

  it('prevents unlimited claim-code attempts', () => {
    expect(trackingIdentityErrorMessage(429, '')).toMatch(/Too many/);
  });
});
