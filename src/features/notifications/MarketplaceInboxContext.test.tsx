import { hasNewUnreadNotification, shouldPollMarketplaceInbox } from './MarketplaceInboxContext';

test('first load never triggers a sound for historical notifications', () => {
  expect(hasNewUnreadNotification(null, [{ id: 20, readAt: null }])).toBe(false);
});

test('one new unread notification triggers sound once', () => {
  expect(
    hasNewUnreadNotification(new Set([20]), [
      { id: 20, readAt: null },
      { id: 21, readAt: null },
    ])
  ).toBe(true);

  expect(
    hasNewUnreadNotification(new Set([20, 21]), [
      { id: 20, readAt: null },
      { id: 21, readAt: null },
    ])
  ).toBe(false);
});

test('a newly encountered already-read notification stays silent', () => {
  expect(
    hasNewUnreadNotification(new Set([20]), [
      { id: 20, readAt: null },
      { id: 21, readAt: '2026-11-11T10:00:00' },
    ])
  ).toBe(false);
});

test('notification polling coalesces focus and timer triggers for one minute', () => {
  expect(shouldPollMarketplaceInbox(100000, 0)).toBe(true);
  expect(shouldPollMarketplaceInbox(100100, 100000)).toBe(false);
  expect(shouldPollMarketplaceInbox(159999, 100000)).toBe(false);
  expect(shouldPollMarketplaceInbox(160000, 100000)).toBe(true);
});
