import { api } from '../../../utils/apiRequest';
import { findPublicStudioBusinesses, resolveBusinessChoice } from './studioBusinessSearch';

jest.mock('../../../utils/apiRequest', () => ({
  api: { getRequest: jest.fn() },
}));
const request = api.getRequest as jest.Mock;

beforeEach(() => request.mockReset());

test('partial business name uses paginated public directory silently', async () => {
  request.mockResolvedValue({
    status: true,
    data: {
      content: [
        { userName: 'fashionspecialist1', tailorName: 'Veda', city: 'Agra' },
        { userName: 'kajaj', tailorName: 'Kajal', city: 'Patiala' },
      ],
      lastPage: true,
    },
  });
  const result = await findPublicStudioBusinesses('Ved');
  expect(result.businesses.map((item) => item.userName)).toEqual(['fashionspecialist1', 'kajaj']);
  expect(request).toHaveBeenCalledWith(expect.stringContaining('query=Ved'), {}, { silent: true });
  expect(resolveBusinessChoice('Veda', result.businesses)?.userName).toBe('fashionspecialist1');
  expect(resolveBusinessChoice('ka', result.businesses)).toBeNull();
});

test('never guess one of multiple partial matches or accept invalid directory IDs', () => {
  const businesses = [
    { userName: 'kajal', tailorName: 'Kajal' },
    { userName: 'kajalstore', tailorName: 'Kajal Boutique' },
  ];
  expect(resolveBusinessChoice('kaj', businesses)).toBeNull();
  expect(resolveBusinessChoice('KaJaL', businesses)?.userName).toBe('kajal');
});

test('strips @ for user handles in partial lookup', async () => {
  request.mockResolvedValue({ status: true, data: { content: [], lastPage: true } });
  await findPublicStudioBusinesses('@kajal');
  expect(request.mock.calls[0][0]).toContain('query=kajal');
});

test('short input avoids network and backend errors remain inline', async () => {
  expect(await findPublicStudioBusinesses('a')).toEqual({ businesses: [], hasMore: false });
  expect(request).not.toHaveBeenCalled();
  request.mockResolvedValue({ status: false });
  await expect(findPublicStudioBusinesses('abc')).rejects.toThrow('Unable to search');
});

test('single partial business match still requires explicit selection', () => {
  expect(resolveBusinessChoice('kaj', [{ userName: 'kajal', tailorName: 'Kajal' }]))
    .toBeNull();
});
