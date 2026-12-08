import { boutiqueOrderNumber } from './customerOrderReference';

describe('AI design boutique order reference', () => {
  it('uses boutique number for zero-advance placement, not internal ID', () => {
    const response = { orderId: 4127, boutiqueOrderId: 1712 };
    expect(boutiqueOrderNumber(response)).toBe(1712);
  });
  it('uses boutique number on paid and recovered checkout replies', () => {
    const response = { order_id: 4127, boutique_order_id: 1712 };
    expect(boutiqueOrderNumber(response)).toBe(1712);
  });
  it('never displays an internal ID if boutique number is unavailable', () => {
    expect(boutiqueOrderNumber({ orderId: 4127 })).toBeNull();
    expect(boutiqueOrderNumber({ order_id: 4127 })).toBeNull();
    expect(boutiqueOrderNumber(null)).toBeNull();
  });
  it('rejects invalid boutique references', () => {
    expect(boutiqueOrderNumber({ boutiqueOrderId: 0 })).toBeNull();
    expect(boutiqueOrderNumber({ boutique_order_id: -10 })).toBeNull();
    expect(boutiqueOrderNumber({ boutique_order_id: 4.5 })).toBeNull();
    expect(boutiqueOrderNumber({ boutique_order_id: 'invalid' })).toBeNull();
  });
});
