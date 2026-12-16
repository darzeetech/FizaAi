import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import MarketplaceNotificationPanel from './MarketplaceNotificationPanel';
import { useMarketplaceInbox } from './MarketplaceInboxContext';

jest.mock('./MarketplaceInboxContext', () => ({
  useMarketplaceInbox: jest.fn(),
}));
const mockInbox = useMarketplaceInbox as jest.Mock;
const markRead = jest.fn();
const refresh = jest.fn();
const setMuted = jest.fn();
const unlockAudio = jest.fn();
const entry = {
  id: 23,
  boutiqueId: 33,
  approvalId: 20,
  orderId: null,
  eventType: 'FIZA_AI_PROPOSAL_APPROVED',
  title: 'Your design proposal is ready',
  body: 'Review proposal 20 in Fiza AI.',
  createdAt: '2026-11-11T10:00:00',
  readAt: null,
};

beforeEach(() => {
  markRead.mockReset().mockResolvedValue(true);
  refresh.mockReset().mockResolvedValue(undefined);
  setMuted.mockReset();
  unlockAudio.mockReset();

  mockInbox.mockReturnValue({
    entries: [entry],
    unreadCount: 1,
    loading: false,
    error: '',
    muted: false,
    setMuted,
    unlockAudio,
    refresh,
    markRead,
  });
});

test('acknowledges a clicked proposal before opening it', async () => {
  const onOpen = jest.fn().mockResolvedValue(true);

  render(<MarketplaceNotificationPanel onOpen={onOpen} />);
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Open Your design proposal is ready',
    })
  );

  await waitFor(() => expect(onOpen).toHaveBeenCalledWith(entry));
  expect(markRead).toHaveBeenCalledWith(23);
  expect(markRead.mock.invocationCallOrder[0]).toBeLessThan(onOpen.mock.invocationCallOrder[0]);
  await waitFor(() => expect(screen.queryByText('Opening…')).toBeNull());
});

test('acknowledges the click and shows fallback if target cannot be resolved', async () => {
  const onOpen = jest.fn().mockResolvedValue(false);

  render(<MarketplaceNotificationPanel onOpen={onOpen} />);
  fireEvent.click(
    screen.getByRole('button', {
      name: 'Open Your design proposal is ready',
    })
  );

  expect(await screen.findByText(/Could not open this update/)).toBeTruthy();
  expect(markRead).toHaveBeenCalledWith(23);
  expect(onOpen).toHaveBeenCalledWith(entry);
  expect(markRead.mock.invocationCallOrder[0]).toBeLessThan(onOpen.mock.invocationCallOrder[0]);
});

test('manual refresh remains available', () => {
  render(<MarketplaceNotificationPanel onOpen={jest.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Refresh all notifications' }));
  expect(refresh).toHaveBeenCalled();
});

test('turning sound off updates preference', () => {
  render(<MarketplaceNotificationPanel onOpen={jest.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'Mute notification sound' }));
  expect(setMuted).toHaveBeenCalledWith(true);
});
