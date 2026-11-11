import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import FizaGlobalDesignHistory from './FizaGlobalDesignHistory';
import { api } from '../../utils/apiRequest';
import { readFizaCheckoutOwner } from '../commerce/checkout/checkoutOwner';

jest.mock('../../utils/apiRequest', () => ({ api: { getRequest: jest.fn() } }));
jest.mock('../commerce/checkout/checkoutOwner', () => ({
  readFizaCheckoutOwner: jest.fn(() => 'verified:7'),
}));

const get = api.getRequest as jest.Mock;
const readOwner = readFizaCheckoutOwner as jest.Mock;

beforeEach(() => {
  get.mockReset();
  readOwner.mockReturnValue('verified:7');
});

test('shows requests across businesses and opens the selected request', async () => {
  get.mockResolvedValue({
    status: true,
    data: {
      content: [
        {
          boutiqueId: 1,
          businessUsername: 'shop-a',
          businessName: 'Shop A',
          approval: { id: 20, status: 'APPROVED' },
        },
        {
          boutiqueId: 2,
          businessUsername: 'shop-b',
          businessName: 'Shop B',
          approval: { id: 21, status: 'CHECKED_OUT' },
        },
      ],
      number: 0,
      totalPages: 1,
    },
  });
  const onOpen = jest.fn();

  render(<FizaGlobalDesignHistory owner="verified:7" onOpen={onOpen} />);

  expect(await screen.findByText('Request #20 · APPROVED')).toBeTruthy();
  expect(screen.getByText('Request #21 · CHECKED OUT')).toBeTruthy();
  fireEvent.click(screen.getAllByRole('button', { name: /Request #21/ })[0]);
  expect(onOpen).toHaveBeenCalledWith(
    expect.objectContaining({
      boutiqueId: 2,
      businessUsername: 'shop-b',
    })
  );
});

test('does not query another customer identity', () => {
  readOwner.mockReturnValue('verified:8');
  render(<FizaGlobalDesignHistory owner="verified:7" onOpen={jest.fn()} />);
  expect(get).not.toHaveBeenCalled();
});

test('loads older records without dropping first page', async () => {
  get.mockImplementation(async (url: string) => ({
    status: true,
    data: {
      content: [
        {
          boutiqueId: 1,
          businessUsername: 'shop-a',
          businessName: 'Shop A',
          approval: { id: url.includes('page=0') ? 20 : 10, status: 'PENDING' },
        },
      ],
      number: url.includes('page=0') ? 0 : 1,
      totalPages: 2,
    },
  }));
  render(<FizaGlobalDesignHistory owner="verified:7" onOpen={jest.fn()} />);
  expect(await screen.findByText('Request #20 · PENDING')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Load older requests' }));
  await waitFor(() => expect(screen.getByText('Request #10 · PENDING')).toBeTruthy());
  expect(screen.getByText('Request #20 · PENDING')).toBeTruthy();
});
