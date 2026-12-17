import { acceptTimelineUpdates, reconcileTimeline, seedTimeline } from './collectiveTimeline';

const d = (key: string, date: string) => ({ key, date });

describe('stable mixed Collective timeline', () => {
  it('seeds Latest by date, including different content sources and deterministic ties', () => {
    const records = [
      d('review:2', '2026-10-18T18:45:00'),
      d('design:8', '2026-10-19T11:30:00'),
      d('design:7', '2026-10-18T18:45:00'),
    ];
    expect(seedTimeline('latest:All', records, 'latest').items.map((x) => x.key)).toEqual([
      'design:8',
      'design:7',
      'review:2',
    ]);
  });

  it('appends older pages without reshuffling posts that are already visible', () => {
    const first = seedTimeline(
      'latest:All',
      [d('design:8', '2026-10-19T11:30:00'), d('review:2', '2026-10-18T18:45:00')],
      'latest'
    );
    const next = reconcileTimeline(
      first,
      'latest:All',
      [
        d('design:8', '2026-10-19T11:30:00'),
        d('review:2', '2026-10-18T18:45:00'),
        d('design:6', '2026-10-18T12:20:00'),
        d('design:5', '2026-10-18T13:20:00'),
        d('review:2', '2026-10-18T18:45:00'),
      ],
      'latest'
    );
    expect(next.items.map((x) => x.key)).toEqual(['design:8', 'review:2', 'design:5', 'design:6']);
    expect(next.pending).toHaveLength(0);
  });

  it('holds newer replies and posts behind explicit user refresh', () => {
    const first = seedTimeline('latest:All', [d('design:8', '2026-10-19T11:30:00')], 'latest');
    const later = reconcileTimeline(
      first,
      'latest:All',
      [d('design:8', '2026-10-19T11:30:00'), d('review:9', '2026-10-19T12:30:00')],
      'latest'
    );
    expect(later.items.map((x) => x.key)).toEqual(['design:8']);
    expect(later.pending.map((x) => x.key)).toEqual(['review:9']);
    const refreshed = acceptTimelineUpdates(later, 'latest');
    expect(refreshed.items.map((x) => x.key)).toEqual(['review:9', 'design:8']);
    expect(refreshed.pending).toHaveLength(0);
  });

  it('preserves latest session entries during a first-page refresh or short network outage', () => {
    const first = seedTimeline(
      'latest:All',
      [d('design:8', '2026-10-19T11:30:00'), d('design:7', '2026-10-18T11:30:00')],
      'latest'
    );
    const partial = reconcileTimeline(
      first,
      'latest:All',
      [d('design:8', '2026-10-19T11:30:00')],
      'latest'
    );
    expect(partial.items.map((x) => x.key)).toEqual(['design:8', 'design:7']);
  });

  it('resets only for a requested sort or filter scope change', () => {
    const first = seedTimeline('latest:All', [d('design:2', '2026-10-18')], 'latest');
    expect(
      reconcileTimeline(
        first,
        'popular:All',
        [d('design:4', '2026-10-17'), d('design:5', '2026-10-19')],
        'popular'
      ).items.map((x) => x.key)
    ).toEqual(['design:4', 'design:5']);
  });

  it('keeps Popular in backend ranked order and deduplicates overlapping pages', () => {
    const first = seedTimeline('popular:All', [d('design:1', ''), d('review:2', '')], 'popular');
    const second = reconcileTimeline(
      first,
      'popular:All',
      [d('design:1', ''), d('review:2', ''), d('design:3', ''), d('design:3', '')],
      'popular'
    );
    expect(second.items.map((x) => x.key)).toEqual(['design:1', 'review:2', 'design:3']);
  });
});

it('keeps first-ready posts stationary when the other source arrives later', () => {
  const early = seedTimeline('latest:All', [d('review:2', '2026-10-18')], 'latest');
  const merged = reconcileTimeline(
    early,
    'latest:All',
    [d('design:8', '2026-10-19'), d('review:2', '2026-10-18'), d('design:5', '2026-10-17')],
    'latest'
  );

  expect(merged.items.map((item) => item.key)).toEqual(['review:2', 'design:5']);
  expect(merged.pending.map((item) => item.key)).toEqual(['design:8']);
  expect(acceptTimelineUpdates(merged, 'latest').items.map((item) => item.key)).toEqual([
    'design:8',
    'review:2',
    'design:5',
  ]);
});
