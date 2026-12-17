import { exploreDirectoryUrl } from './exploreDirectoryRequest';

describe('Explore directory request identity', () => {
  afterEach(() => localStorage.removeItem('username'));

  test('opening a business cannot silently filter the directory', () => {
    localStorage.setItem('username', 'stylomenswear1');

    expect(exploreDirectoryUrl(0, 24, '')).toBe('portfolio/fetch-all?pageNo=0&pageSize=24');
    expect(exploreDirectoryUrl(1, 24, '')).toBe('portfolio/fetch-all?pageNo=1&pageSize=24');
  });

  test('explicit search is retained across all requested pages', () => {
    localStorage.setItem('username', 'another-business');

    for (const page of [0, 1, 2]) {
      expect(exploreDirectoryUrl(page, 24, '  New Delhi  ')).toBe(
        `portfolio/fetch-all?pageNo=${page}&pageSize=24&query=New%20Delhi`
      );
    }
  });
});
