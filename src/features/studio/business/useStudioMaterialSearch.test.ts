import { studioMaterialSearchPath } from './useStudioMaterialSearch';

test('uses the existing public merchant query with one-based pagination', () => {
  const path = studioMaterialSearchPath('my shop', 'red & blue', 2);
  expect(path).toContain('public/commerce/my%20shop/catalog?');
  expect(path).toContain('page_count=2');
  expect(path).toContain('query=red%20%26%20blue');
});
