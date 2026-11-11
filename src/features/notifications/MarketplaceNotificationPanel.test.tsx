import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import MarketplaceNotificationPanel from './MarketplaceNotificationPanel';
import { api } from '../../utils/apiRequest';
import { readFizaCheckoutOwner } from '../commerce/checkout/checkoutOwner';

jest.mock('../../utils/apiRequest', () => ({
  api: { getRequest: jest.fn(), postRequest: jest.fn() },
}));
jest.mock('../commerce/checkout/checkoutOwner', () => ({
  readFizaCheckoutOwner: jest.fn(),
}));

const get = api.getRequest as jest.Mock;
const post = api.postRequest as jest.Mock;
const readOwner = readFizaCheckoutOwner as jest.Mock;

beforeEach(() => {
  get.mockReset();
  post.mockReset();
  readOwner.mockReset();
  readOwner.mockReturnValue('verified:7');
});

test('loads a verified account-wide inbox and acknowledges read', async () => {
  get.mockResolvedValue({
    status: true,
    data: [{
      id: 23,
      boutiqueId: 33,
      eventType: 'FIZA_AI_PROPOSAL_APPROVED',
      title: 'Proposal received',
      body: 'Review in Fiza AI',
      createdAt: '2026-11-11T10:00:00',
      readAt: null,
    }],
  });
  post.mockResolvedValue({ status: true, data: true });

  render(<MarketplaceNotificationPanel owner="verified:7" />);
  expect(await screen.findByText('Review in Fiza AI')).toBeTruthy();
  expect(get).toHaveBeenCalledWith('customer/marketplace-notifications?page=0&size=20');

  fireEvent.click(screen.getByRole('button', { name: 'Mark as read' }));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Mark as read' })).toBeNull());
  expect(post).toHaveBeenCalledWith('customer/marketplace-notifications/23/read');
});

test('does not request data for a different signed-in owner', () => {
  readOwner.mockReturnValue('verified:another-user');
  render(<MarketplaceNotificationPanel owner="verified:7" />);
  expect(get).not.toHaveBeenCalled();
});

test('does not display stale results after identity change', async () => {
  let finish!: (value: unknown) => void;
  get.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  const { unmount } = render(<MarketplaceNotificationPanel owner="verified:7" />);
  readOwner.mockReturnValue('verified:new-user');
  unmount();
  finish({ status: true, data: [{ id: 1, title: 'Sensitive', body: 'Old user content' }] });
  await waitFor(() => expect(screen.queryByText('Old user content')).toBeNull());
});
