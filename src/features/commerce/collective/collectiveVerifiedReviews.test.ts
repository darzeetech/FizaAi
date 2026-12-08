import {
  parseCollectiveReviewPage,
  verifiedReviewSortParam,
  getVerifiedCollectiveReviews,
} from './collectiveVerifiedReviews';

const base = 'https://backend.stage.darzeeapp.com';
const valid = {
  id: 321,
  rating: 5,
  review_text: 'Exactly what I wanted!',
  created_at: '2026-10-17T12:00:00',
  business_username: 'barbershop',
  business_name: 'Local Barber',
  reviewer_name: 'Priya S.',
  reviewer_avatar_url: null,
  item_name: 'Custom haircut',
  catalog_item_type: 'service',
  catalog_item_id: 190,
  media: [
    { id: 7, type: 'PHOTO', url: '/customer/commerce/reviews/media/7' },
    { id: 8, type: 'VIDEO', url: '/customer/commerce/reviews/media/8' },
  ],
};

describe('Verified review feed is public, media-safe and single-sourced', () => {
  it('requests distinct global review sorts without changing the public media contract', () => {
    expect(verifiedReviewSortParam('latest')).toBe('latest');
    expect(verifiedReviewSortParam('popular')).toBe('popular');
  });
  it('asks the server for Popular page 1 before displaying its reviews', async () => {
    const originalFetch = global.fetch;
    const previousUrl = process.env.REACT_APP_BASE_API_URL;
    process.env.REACT_APP_BASE_API_URL = 'https://backend.stage.darzeeapp.com';
    (global as any).fetch = jest.fn(async () => ({
      ok: true,
      json: async () => ({ content: [], number: 1, last: true, totalElements: 0 }),
    }));
    try {
      const result = await getVerifiedCollectiveReviews(false, 1, 'popular');
      expect(result.number).toBe(1);
      const [url] = (global.fetch as jest.Mock).mock.calls[0];
      expect(url).toContain('page=1&size=8&sortBy=popular');
      expect(url).toContain('videosOnly=false');
    } finally {
      global.fetch = originalFetch;

      if (previousUrl === undefined) {
        delete process.env.REACT_APP_BASE_API_URL;
      } else {
        process.env.REACT_APP_BASE_API_URL = previousUrl;
      }
    }
  });

  it('normalizes the same public review into verified photo and video views', () => {
    const page = parseCollectiveReviewPage(
      {
        content: [valid],
        number: 0,
        last: true,
        totalElements: 1,
      },
      base
    );
    expect(page.content).toHaveLength(1);
    expect(page.content[0].media.map((m) => m.type)).toEqual(['PHOTO', 'VIDEO']);
    expect(page.content[0].media[1].url).toBe(
      'https://backend.stage.darzeeapp.com/customer/commerce/reviews/media/8'
    );
    expect(page.content[0].catalogItemType).toBe('service');
    expect(page.content[0].reviewerName).toBe('Priya S.');
    expect(page.content[0].reviewerAvatarUrl).toBeUndefined();
  });

  it('rejects arbitrary origins, mismatched merchants, unapproved URL shapes', () => {
    const page = parseCollectiveReviewPage(
      {
        content: [
          {
            ...valid,
            media: [{ id: 8, type: 'VIDEO', url: 'https://attacker.example/video.mp4' }],
          },
          {
            ...valid,
            id: 322,
            media: [{ id: 8, type: 'VIDEO', url: '/customer/commerce/other/reviews/media/8' }],
          },
          { ...valid, id: 323, business_username: '../secret' },
          valid,
        ],
      },
      base
    );
    expect(page.content).toHaveLength(1);
    expect(page.content[0].id).toBe(321);
  });

  it('never promotes item reviews without currently public media', () => {
    expect(
      parseCollectiveReviewPage(
        {
          content: [
            { ...valid, media: [] },
            { ...valid, id: 322, media: [{ id: 42, type: 'PROCESSING', url: 'x' }] },
          ],
        },
        base
      ).content
    ).toHaveLength(0);
  });
});
