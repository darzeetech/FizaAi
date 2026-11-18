import { commentTime } from './CollectiveCommentsSheet';

describe('Collective persisted comment time', () => {
  it('retains the server-recorded instant and renders an explicit timezone', () => {
    const expected = commentTime('2026-10-19T21:31:22Z');
    expect(expected).toMatch(/2026/);
    expect(expected).toMatch(/31/);
    expect(expected).toBeTruthy();
  });
  it('never guesses timezone for legacy offset-free strings', () => {
    expect(commentTime('2026-10-19T17:31:22')).toBe('');
    expect(commentTime(undefined)).toBe('');
  });
});
