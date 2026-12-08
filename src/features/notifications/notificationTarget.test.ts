import { api } from '../../utils/apiRequest';
import { readFizaCheckoutOwner } from '../commerce/checkout/checkoutOwner';
import { resolveNotificationDestination } from './notificationTarget';

jest.mock('../../utils/apiRequest', () => ({
  api: { getRequest: jest.fn() },
}));
jest.mock('../commerce/checkout/checkoutOwner', () => ({
  readFizaCheckoutOwner: jest.fn(),
}));
const get = api.getRequest as jest.Mock;
const owner = readFizaCheckoutOwner as jest.Mock;

beforeEach(() => {
  get.mockReset();
  owner.mockReset();
  owner.mockReturnValue('verified:owner-1');
});

test('checked-out historical approval opens the original design popup', async () => {
  get.mockResolvedValue({
    status: true,
    data: {
      approvalId: 21,
      boutiqueId: 7,
      businessUsername: 'shop-one',
      approvalStatus: 'CHECKED_OUT',
      completedOrderId: 390,
    },
  });

  await expect(resolveNotificationDestination(21, 7)).resolves.toEqual({
    kind: 'approval',
    approvalId: 21,
    username: 'shop-one',
    name: 'shop-one',
    status: 'CHECKED_OUT',
    completedOrderId: 390,
  });
  expect(get).toHaveBeenCalledTimes(1);
  expect(get).toHaveBeenCalledWith('customer/marketplace-design-history/21');
});

test('active approval opens its verified merchant panel without portfolio scanning', async () => {
  get.mockResolvedValue({
    status: true,
    data: {
      approvalId: 20,
      boutiqueId: 8,
      businessUsername: 'right-business',
      businessName: 'Right Business',
      approvalStatus: 'APPROVED',
      completedOrderId: null,
    },
  });
  await expect(resolveNotificationDestination(20, 8)).resolves.toEqual({
    kind: 'approval',
    approvalId: 20,
    username: 'right-business',
    name: 'Right Business',
    status: 'APPROVED',
    completedOrderId: null,
  });
  expect(get).toHaveBeenCalledTimes(1);
});

test('fails closed on wrong boutique and invalid/missing owner', async () => {
  get.mockResolvedValue({
    status: true,
    data: {
      approvalId: 20,
      boutiqueId: 999,
      businessUsername: 'unrelated',
      approvalStatus: 'APPROVED',
    },
  });
  await expect(resolveNotificationDestination(20, 8)).resolves.toBeNull();
  get.mockClear();
  owner.mockReturnValue(null);
  await expect(resolveNotificationDestination(20, 8)).resolves.toBeNull();
  expect(get).not.toHaveBeenCalled();
});

test('does not navigate from a response belonging to the previous signed-in owner', async () => {
  get.mockImplementation(async () => {
    owner.mockReturnValue('verified:owner-2');

    return {
      status: true,
      data: {
        approvalId: 21,
        boutiqueId: 7,
        approvalStatus: 'CHECKED_OUT',
        completedOrderId: 390,
      },
    };
  });
  await expect(resolveNotificationDestination(21, 7)).resolves.toBeNull();
});
