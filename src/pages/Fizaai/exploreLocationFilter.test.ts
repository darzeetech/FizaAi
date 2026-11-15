import { matchesExploreLocation } from './exploreLocationFilter';

test('matches partial city and country names without case sensitivity', () => {
  expect(matchesExploreLocation('New York', 'yOr')).toBe(true);
  expect(matchesExploreLocation('United States', 'states')).toBe(true);
  expect(matchesExploreLocation('Patiala', 'boston')).toBe(false);
  expect(matchesExploreLocation(null, '')).toBe(true);
  expect(matchesExploreLocation(null, 'boston')).toBe(false);
});
