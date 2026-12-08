import {
  invalidateReviewEngagement,
  readReviewEngagement,
  rememberReviewEngagement,
} from './reviewEngagementBatch';

describe('Collective shared review engagement batch', () => {
  const existingFetch = global.fetch;
  const previousBase = process.env.REACT_APP_BASE_API_URL;

  beforeEach(() => {
    process.env.REACT_APP_BASE_API_URL = 'https://backend.stage.darzeeapp.com';
    window.localStorage.removeItem('userToken');
    invalidateReviewEngagement();
  });

  afterEach(() => {
    global.fetch = existingFetch;
    jest.restoreAllMocks();
    invalidateReviewEngagement();
  });

  afterAll(() => {
    if (previousBase === undefined) {
      delete process.env.REACT_APP_BASE_API_URL;
    } else {
      process.env.REACT_APP_BASE_API_URL = previousBase;
    }
  });

  it('coalesces 8 mounted review cards into one grouped public request', async () => {
    const ids = [101, 102, 103, 104, 105, 106, 107, 108];
    const entries = Object.fromEntries(
      ids.map((id) => [
        String(id),
        {
          likes: id,
          favorites: 2,
          comments: 3,
          liked: false,
          favorited: false,
        },
      ])
    );
    (global as any).fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => entries,
    }));
    const responses = await Promise.all(ids.map((id) => readReviewEngagement(id)));
    expect(responses.map((entry) => entry?.likes)).toEqual(ids);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect((global.fetch as jest.Mock).mock.calls[0][0]).toContain(
      '/public/collective/reviews/engagement?ids=101,102,103,104,105,106,107,108'
    );
    await readReviewEngagement(101);
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('falls back for omitted/hidden review IDs and never invents counts', async () => {
    (global as any).fetch = jest.fn(async (url: string) => ({
      ok: url.includes('?ids='),
      status: url.includes('?ids=') ? 200 : 404,
      json: async () => ({}),
    }));
    expect(await readReviewEngagement(501)).toBeNull();
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  it('updates the shared count after a real like response', async () => {
    const status = { likes: 4, favorites: 0, comments: 1, liked: true, favorited: false };
    rememberReviewEngagement(701, status);
    expect(await readReviewEngagement(701)).toEqual(status);
  });
});
