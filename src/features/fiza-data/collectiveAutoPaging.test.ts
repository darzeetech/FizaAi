import { canAutoPageCollective } from './collectiveAutoPaging';

const input = {
  visibleCount: 8,
  scrollTop: 500,
  scrollHeight: 1800,
  clientHeight: 700,
  page: 4,
};

describe('Collective infinite-scroll demand guard', () => {
  it('does not fetch another page when an AI or location filter has no visible posts', () => {
    expect(canAutoPageCollective({ ...input, visibleCount: 0 })).toBe(false);
  });

  it('does not preload the entire backend from the initial empty viewport', () => {
    expect(canAutoPageCollective({ ...input, scrollTop: 0 })).toBe(false);
    expect(canAutoPageCollective({ ...input, scrollHeight: 600 })).toBe(false);
  });

  it('allows normal scrolling when there are visible posts and real scroll', () => {
    expect(canAutoPageCollective(input)).toBe(true);
  });

  it('stops automatic chaining when a loaded page adds zero visible matches', () => {
    expect(
      canAutoPageCollective({
        ...input,
        previousAutoRequest: { page: 3, visibleCount: 8 },
      })
    ).toBe(false);
  });

  it('allows another page when visible matches grew after the previous request', () => {
    expect(
      canAutoPageCollective({
        ...input,
        previousAutoRequest: { page: 3, visibleCount: 6 },
      })
    ).toBe(true);
  });
});
