import {
  collectiveMaterialReviewStatus,
  revalidateCollectiveOptions,
} from './collectiveDesignSafety';

const groups = [
  {
    pieceId: 'shirt',
    groupIndex: 0,
    group: {
      id: 'collar',
      type: 'SINGLE_SELECT',
      values: [{ id: 'point' }, { id: 'spread' }],
    },
  },
  {
    pieceId: 'shirt',
    groupIndex: 1,
    group: {
      id: 'extras',
      type: 'MULTI_SELECT',
      values: [{ id: 'cuff' }, { id: 'pocket' }],
    },
  },
  {
    pieceId: 'shirt',
    groupIndex: 2,
    group: {
      id: 'notes',
      type: 'TEXT',
      values: [],
    },
  },
];

describe('Collective design option revalidation', () => {
  it('restores only saved real fixed-choice IDs', () => {
    expect(
      revalidateCollectiveOptions(
        {
          'shirt:collar': 'point',
          'shirt:extras': ['cuff', 'pocket'],
        },
        groups
      )
    ).toEqual({
      options: {
        'shirt:collar': 'point',
        'shirt:extras': ['cuff', 'pocket'],
      },
      unavailable: [],
    });
  });

  it('does not silently drop or substitute removed merchant choices', () => {
    const result = revalidateCollectiveOptions(
      {
        'shirt:collar': 'old-collar',
        'shirt:extras': ['cuff', 'no-longer-listed'],
        'shirt:missing': 'x',
        'shirt:notes': 'private text',
      },
      groups
    );
    expect(result.options).toEqual({});
    expect(result.unavailable).toEqual([
      'shirt:collar',
      'shirt:extras',
      'shirt:missing',
      'shirt:notes',
    ]);
  });

  it('does not turn missing materials or insufficient stock into exact design', () => {
    expect(collectiveMaterialReviewStatus(2, 1, 1)).toHaveLength(2);
    expect(collectiveMaterialReviewStatus(2, 2, 0)).toEqual([]);
  });
});
