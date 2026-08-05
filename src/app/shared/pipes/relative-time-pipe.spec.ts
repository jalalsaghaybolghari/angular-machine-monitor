import { RelativeTimePipe } from './relative-time-pipe';

describe('RelativeTimePipe', () => {
  const pipe = new RelativeTimePipe();
  const now = Date.parse('2026-08-05T12:00:00.000Z');

  it('returns empty for missing or unparseable input', () => {
    expect(pipe.transform(null, now)).toBe('');
    expect(pipe.transform(undefined, now)).toBe('');
    expect(pipe.transform('not-a-date', now)).toBe('');
  });

  it('formats seconds', () => {
    expect(pipe.transform('2026-08-05T11:59:30.000Z', now)).toContain('30');
    expect(pipe.transform('2026-08-05T11:59:30.000Z', now)).toContain('s ago');
  });

  it('formats minutes', () => {
    expect(pipe.transform('2026-08-05T11:45:00.000Z', now)).toContain('15');
    expect(pipe.transform('2026-08-05T11:45:00.000Z', now)).toContain('min ago');
  });

  it('formats hours', () => {
    expect(pipe.transform('2026-08-05T09:00:00.000Z', now)).toContain('3');
    expect(pipe.transform('2026-08-05T09:00:00.000Z', now)).toContain('h ago');
  });

  it('never returns a negative duration for a future timestamp', () => {
    expect(pipe.transform('2026-08-05T12:00:30.000Z', now)).toContain('0');
  });
});
