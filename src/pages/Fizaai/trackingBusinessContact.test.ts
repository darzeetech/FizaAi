import { businessMessagingLinks, makeOrderLinkRequest } from './trackingBusinessContact';

describe('Offline merchant phone linking message', () => {
  it('addresses only the verified buyer, merchant and displayed business order number', () => {
    const message = makeOrderLinkRequest('Diamond Boutique', 1721, '+919876543210');
    expect(message).toContain('Diamond Boutique');
    expect(message).toContain('+919876543210');
    expect(message).toContain('Order #1721');
    const links = businessMessagingLinks('+91-8360612345', message);
    expect(links.whatsapp).toContain('wa.me/918360612345?text=');
    expect(links.sms).toContain('sms:+918360612345?body=');
  });
  it('does not invent a merchant contact number', () => {
    expect(businessMessagingLinks('', 'Please link my order')).toEqual({
      whatsapp: null,
      sms: null,
    });
  });
});
