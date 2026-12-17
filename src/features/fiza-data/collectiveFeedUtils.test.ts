import {
  collectiveSourceReadiness,
  collectiveSortParams,
  collectiveContentScope,
  mergeCollectivePage,
  shouldShowCollectiveDesignSkeleton,
  collectiveSearchText,
  matchLoadedCollective,
} from './collectiveFeedUtils';

describe('Collective feed controls', () => {
  it('requests global latest or popular order from API rather than local-page resort', () => {
    expect(collectiveSortParams('latest')).toBe('sortBy=id&sortDir=DESC');
    expect(collectiveSortParams('popular')).toBe('sortBy=likeCount&sortDir=DESC');
  });
  it('requests selected content before backend pagination', () => {
    expect(collectiveContentScope('All')).toBe('DESIGNS');
    expect(collectiveContentScope('AI Creations')).toBe('AI');
    expect(collectiveContentScope('Brought to Life')).toBe('BROUGHT_TO_LIFE');
    expect(collectiveContentScope('Shop')).toBeNull();
    expect(collectiveContentScope('Reviews')).toBeNull();
  });
  it('never renders a design loading placeholder above independently loaded Shop', () => {
    expect(shouldShowCollectiveDesignSkeleton('Shop', true, 0)).toBe(false);
    expect(shouldShowCollectiveDesignSkeleton('Shop', false, 0)).toBe(false);
    expect(shouldShowCollectiveDesignSkeleton('Reviews', true, 0)).toBe(false);
    expect(shouldShowCollectiveDesignSkeleton('All', true, 0)).toBe(true);
    expect(shouldShowCollectiveDesignSkeleton('AI Creations', true, 0)).toBe(true);
    expect(shouldShowCollectiveDesignSkeleton('Brought to Life', true, 1)).toBe(false);
  });
  it('deduplicates overlapping pages while preserving server order', () => {
    expect(mergeCollectivePage([{ id: 5 }, { id: 4 }], [{ id: 4 }, { id: 3 }])).toEqual([
      { id: 5 },
      { id: 4 },
      { id: 3 },
    ]);
  });
  it('searches loaded public design metadata, not private prompts', () => {
    const post = {
      id: 1,
      catalogName: '3 Piece Mens Suit',
      data: JSON.stringify({
        businessStudio: { serviceName: '3 Piece Mens Suit', username: 'backend12345' },
        specialInstructions: 'private customer data',
      }),
    };
    expect(collectiveSearchText(post)).toContain('backend12345');
    expect(collectiveSearchText(post)).not.toContain('private customer data');
    expect(matchLoadedCollective([post], 'mens suit')).toHaveLength(1);
    expect(matchLoadedCollective([post], 'private customer')).toHaveLength(0);
  });
});

describe('Independent Collective sources', () => {
  it('renders settled designs without waiting for reviews', () => {
    expect(collectiveSourceReadiness('All', 'latest', true, false)).toEqual({
      designs: true,
      reviews: false,
      canRender: true,
      allSettled: false,
    });
  });

  it('can show Latest reviews first without presenting a false empty state', () => {
    expect(collectiveSourceReadiness('All', 'latest', false, true)).toEqual({
      designs: false,
      reviews: true,
      canRender: true,
      allSettled: false,
    });
  });

  it('waits for the ranked design source before seeding Popular with reviews', () => {
    expect(collectiveSourceReadiness('All', 'popular', false, true).canRender).toBe(false);
    expect(collectiveSourceReadiness('All', 'popular', true, false).canRender).toBe(true);
    expect(collectiveSourceReadiness('All', 'popular', true, true).allSettled).toBe(true);
  });

  it('does not mix sources on dedicated tabs or before either source settles', () => {
    for (const filter of ['Reviews', 'Shop', 'AI Creations', 'Brought to Life'] as const) {
      expect(collectiveSourceReadiness(filter, 'latest', true, true).canRender).toBe(false);
    }
    expect(collectiveSourceReadiness('All', 'latest', false, false).canRender).toBe(false);
  });
});
