import { api } from '../../utils/apiRequest';
import { resolveNotificationTarget } from './notificationTarget';

jest.mock('../../utils/apiRequest', () => ({
  api: { getRequest: jest.fn() },
}));
const get = api.getRequest as jest.Mock;

beforeEach(() => {
  get.mockReset();
});

test('verifies boutique identity before resolving proposal destination', async () => {
  get.mockImplementation(async (path: string) => {
    if (path.includes('fetch-all')) {
      return {
        status: true,
        data: {
          content: [
            { userName: 'other', tailorName: 'Other' },
            { userName: 'right', tailorName: 'Right Business' },
          ],
          lastPage: true,
        },
      };
    }

    return {
      status: true,
      data: {
        commerce: {
          boutique_id: path.includes('right') ? 99001 : 100,
          enabled: true,
          customer_safe: true,
        },
        base_info: { user_name: path.includes('right') ? 'right' : 'other' },
      },
    };
  });

  await expect(resolveNotificationTarget(99001)).resolves.toEqual({
    username: 'right',
    name: 'Right Business',
  });
});

test('fails closed when none of the portfolios match', async () => {
  get.mockImplementation(async (path: string) => {
    if (path.includes('fetch-all')) {
      return { status: true, data: { content: [{ userName: 'unrelated' }], lastPage: true } };
    }

    return { status: true, data: { commerce: { boutique_id: 99999 } } };
  });

  await expect(resolveNotificationTarget(99002)).resolves.toBeNull();
});
