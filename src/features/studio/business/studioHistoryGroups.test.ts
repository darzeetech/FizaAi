import { splitStudioHistoryChildren } from './studioHistoryGroups';

describe('Studio global sidebar subversions', () => {
  const root = 210;
  const child = (id: number, key: string, label: string) => ({
    id,
    parentId: root,
    imageUrl: 'https://cdn.example.test/' + id + '.jpg',
    data: JSON.stringify({ studioView: { schema: 1, key, label } }),
  });

  it('groups Back B1/B2 separately from piece P1/P2', () => {
    const result = splitStudioHistoryChildren(root, [
      child(211, 'back', 'Back'),
      child(212, 'piece:31', 'Women Pants'),
      child(213, 'back', 'Back'),
      child(214, 'piece:31', 'Women Pants'),
    ]);
    expect(result.legacyChildren).toHaveLength(0);
    expect(result.viewGroups.map((group) => group.versions.length)).toEqual([2, 2]);
    expect(result.viewGroups[0].versions.map((version) => version.ordinal)).toEqual([1, 2]);
  });

  it('preserves untagged legacy edits and rejects a wrong parent', () => {
    const untagged = { ...child(215, 'back', 'Back'), data: '{invalid' };
    const unrelated = { ...child(216, 'back', 'Back'), parentId: 999 };
    const result = splitStudioHistoryChildren(root, [
      child(211, 'back', 'Back'),
      untagged,
      unrelated,
    ]);
    expect(result.viewGroups).toHaveLength(1);
    expect(result.legacyChildren).toHaveLength(2);
  });
});
