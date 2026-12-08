import { collectiveSocialToken, fetchPublicCollectiveSocial } from './collectiveSocialAuth';

describe('Fiza verified review authentication', () => {
  const original = global.fetch;
  afterEach(() => {
    global.fetch = original;
    window.localStorage.removeItem('userToken');
    window.localStorage.removeItem('token');
  });
  it('decodes a JSON-stored token without sending quotation marks', () => {
    window.localStorage.setItem('userToken', JSON.stringify('my.jwt-token'));
    expect(collectiveSocialToken()).toBe('my.jwt-token');
  });
  it('uses fallback Fiza token when the first stored entry is malformed', () => {
    window.localStorage.setItem('userToken', '{invalid json');
    window.localStorage.setItem('token', JSON.stringify('fallback-token'));
    expect(collectiveSocialToken()).toBe('fallback-token');
  });
  it('retries public GET anonymously only after rejected saved token', async () => {
    window.localStorage.setItem('userToken', JSON.stringify('expired.jwt'));
    (global as any).fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 401 })
      .mockResolvedValueOnce({ ok: true, status: 200 });
    const result = await fetchPublicCollectiveSocial('/public/collective/reviews/2/comments');
    expect(result.status).toBe(200);
    const calls = (global.fetch as jest.Mock).mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[0][1].headers.Authorization).toBe('Bearer expired.jwt');
    expect(calls[1][1]?.headers?.Authorization).toBeUndefined();
  });
  it('does not send Bearer auth when browsing anonymously', async () => {
    (global as any).fetch = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    await fetchPublicCollectiveSocial('/public/collective/reviews/2/engagement');
    expect((global.fetch as jest.Mock).mock.calls[0][1].headers.Authorization).toBeUndefined();
  });
});
