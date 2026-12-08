import {
  isUnstartedCheckoutRecovery,
  type MerchantCheckoutRecovery,
  readCheckoutRecovery,
  saveCheckoutRecovery,
  listCheckoutRecoveries,
  setCheckoutRecoveryReminderHidden,
  clearCheckoutRecovery,
} from './checkoutRecovery';
import { readFizaCheckoutOwner } from './checkoutOwner';

const base: MerchantCheckoutRecovery = {
  idempotencyKey: 'key',
  itemLineIds: ['service'],
  createdAt: 1700000,
};
function login(sub: string) {
  const payload = window.btoa(JSON.stringify({ sub, exp: Math.floor(Date.now() / 1000) + 3600 }));
  window.localStorage.setItem('userToken', JSON.stringify(`e30.${payload}.signature`));
}
describe('Verified-account checkout recovery', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });
  it('Customer A -> B -> A sees only their own original sessions in same tab', () => {
    login('A');
    saveCheckoutRecovery('backend12345', {
      ...base,
      checkoutSessionId: 'chk_A',
      paymentCompleted: true,
      razorpayPaymentId: 'pay_A',
    });
    expect(readCheckoutRecovery('backend12345')?.checkoutSessionId).toBe('chk_A');
    login('B');
    expect(readCheckoutRecovery('backend12345')).toBeNull();
    expect(listCheckoutRecoveries()).toEqual([]);
    saveCheckoutRecovery('backend12345', { ...base, checkoutSessionId: 'chk_B' });
    expect(readCheckoutRecovery('backend12345')?.checkoutSessionId).toBe('chk_B');
    login('A');
    expect(readCheckoutRecovery('backend12345')?.checkoutSessionId).toBe('chk_A');
    expect(readCheckoutRecovery('backend12345')?.razorpayPaymentId).toBe('pay_A');
    expect(listCheckoutRecoveries()).toHaveLength(1);
  });
  it('old owner cannot save a captured payment into newly logged-in account', () => {
    login('A');
    saveCheckoutRecovery('backend12345', { ...base, checkoutSessionId: 'chk_A' });
    const a = readCheckoutRecovery('backend12345')!;
    login('B');
    expect(() => saveCheckoutRecovery('backend12345', a)).toThrow(/account changed/);
    clearCheckoutRecovery('backend12345');
    login('A');
    expect(readCheckoutRecovery('backend12345')?.checkoutSessionId).toBe('chk_A');
  });
  it('hiding preserves payment ID only for the current owner', () => {
    login('A');
    const first = {
      ...base,
      checkoutSessionId: 'chk_A',
      razorpayPaymentId: 'pay_A',
      paymentCompleted: true,
    };
    saveCheckoutRecovery('backend12345', first);
    expect(setCheckoutRecoveryReminderHidden('backend12345', true)).toBe(true);
    expect(readCheckoutRecovery('backend12345')).toMatchObject({
      ...first,
      reminderHidden: true,
      owner: 'verified:A',
    });
    login('B');
    expect(setCheckoutRecoveryReminderHidden('backend12345', true)).toBe(false);
    expect(listCheckoutRecoveries()).toEqual([]);
  });
  it('does not claim old merchant-only records for a different account', () => {
    login('B');
    window.sessionStorage.setItem(
      'fiza:merchant-checkout:v1:backend12345',
      JSON.stringify({ ...base, checkoutSessionId: 'chk_A' })
    );
    expect(readCheckoutRecovery('backend12345')).toBeNull();
    expect(listCheckoutRecoveries()).toEqual([]);
    expect(window.sessionStorage.getItem('fiza:merchant-checkout:v1:backend12345')).toContain(
      'chk_A'
    );
  });
  it('fails closed without a valid verified JWT owner', () => {
    expect(readFizaCheckoutOwner()).toBeNull();
    expect(() => saveCheckoutRecovery('backend12345', base)).toThrow(/Verify/);
    login('A');
    saveCheckoutRecovery('backend12345', base);
    window.localStorage.clear();
    expect(listCheckoutRecoveries()).toEqual([]);
    expect(readCheckoutRecovery('backend12345')).toBeNull();
  });
  it('ignores stale userDetails and preserves unstarted distinction', () => {
    window.localStorage.setItem('userDetails', JSON.stringify({ user: { id: 999 } }));
    login('A');
    expect(readFizaCheckoutOwner()).toBe('verified:A');
    expect(isUnstartedCheckoutRecovery(base)).toBe(true);
    expect(isUnstartedCheckoutRecovery({ ...base, paymentCompleted: true })).toBe(false);
  });
});

describe('Legacy v1 payment migration requires authenticated server ownership', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });
  const stage = () =>
    window.sessionStorage.setItem(
      'fiza:merchant-checkout:v1:backend12345',
      JSON.stringify({ ...base, checkoutSessionId: 'chk_A', paymentCompleted: true })
    );
  it('does not assign Customer A legacy recovery to B', async () => {
    login('B');
    stage();
    const { migrateVerifiedLegacyRecoveries } = await import('./checkoutRecovery');
    const check = jest.fn().mockRejectedValue(new Error('Session not found'));
    expect(await migrateVerifiedLegacyRecoveries(check)).toBe(0);
    expect(readCheckoutRecovery('backend12345')).toBeNull();
    expect(window.sessionStorage.getItem('fiza:merchant-checkout:v1:backend12345')).not.toBeNull();
  });
  it('migrates only after Darzee returns matching original session for A', async () => {
    login('A');
    stage();
    const { migrateVerifiedLegacyRecoveries } = await import('./checkoutRecovery');
    const check = jest.fn().mockResolvedValue({ checkout_session_id: 'chk_A' });
    expect(await migrateVerifiedLegacyRecoveries(check)).toBe(1);
    expect(readCheckoutRecovery('backend12345')?.checkoutSessionId).toBe('chk_A');
    expect(readCheckoutRecovery('backend12345')?.owner).toBe('verified:A');
    expect(window.sessionStorage.getItem('fiza:merchant-checkout:v1:backend12345')).toBeNull();
  });
  it('never migrates if user changes while ownership verification is pending', async () => {
    login('A');
    stage();
    const { migrateVerifiedLegacyRecoveries } = await import('./checkoutRecovery');
    const count = await migrateVerifiedLegacyRecoveries(async () => {
      login('B');

      return { checkout_session_id: 'chk_A' };
    });
    expect(count).toBe(0);
    expect(listCheckoutRecoveries()).toEqual([]);
  });
});
