import { isDarzeePreferred } from './darzeePreferred';

/** docs/fiza-darzee-preferred-discovery-qa-v1.md — badge fail-closed contract. */
describe('Darzee Preferred public display rule', () => {
  it('shows only an explicit backend true', () => {
    expect(isDarzeePreferred({ darzeePreferred: true })).toBe(true);
    expect(isDarzeePreferred({ darzee_preferred: true })).toBe(true);
    expect(isDarzeePreferred({ darzeePreferred: false })).toBe(false);
    expect(isDarzeePreferred({ darzeePreferred: 'true' })).toBe(false);
  });

  it('never infers Preferred from subscription or visibility', () => {
    expect(isDarzeePreferred({ activeSuscription: true, commerce: { enabled: true } })).toBe(
      false
    );
    expect(isDarzeePreferred(null, { darzeePreferred: true })).toBe(true);
    expect(isDarzeePreferred(undefined, {})).toBe(false);
  });
});
