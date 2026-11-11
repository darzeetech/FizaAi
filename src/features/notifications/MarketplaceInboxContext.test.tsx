import { hasNewUnreadNotification } from './MarketplaceInboxContext';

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
