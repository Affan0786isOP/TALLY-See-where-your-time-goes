import { describe, expect, it } from 'vitest';
import { toDateKey } from './calendar';
import { latestStudyReturn, type StudyReturnSource } from './studyReturn';

const today = '2026-12-19';
const confirmed = (dates: readonly string[]): StudyReturnSource => ({ status: 'confirmed', dates });

describe('private study return recap', () => {
  it('counts only dates between the logs: Dec 12 → Dec 16 has three, not four', () => {
    expect(latestStudyReturn(confirmed(['2026-12-12', '2026-12-16']), today))
      .toEqual({ returnedOn: '2026-12-16', daysWithoutLog: 3 });
    expect(latestStudyReturn(confirmed(['2026-12-13', '2026-12-16']), today)).toBeNull();
  });

  it('finds the latest eligible return even if there is a newer adjacent log', () => {
    expect(latestStudyReturn(confirmed(['2026-12-02', '2026-12-08', '2026-12-16', '2026-12-17']), today))
      .toEqual({ returnedOn: '2026-12-16', daysWithoutLog: 7 });
  });

  it('uses the immediate prior distinct date, not an older date that makes a bigger gap', () => {
    expect(latestStudyReturn(confirmed(['2026-12-02', '2026-12-08', '2026-12-15', '2026-12-16']), today))
      .toEqual({ returnedOn: '2026-12-15', daysWithoutLog: 6 });
  });

  it('includes today and the 30th date, while the previous log can be older than the window', () => {
    expect(latestStudyReturn(confirmed(['2026-10-31', '2026-11-20']), today))
      .toEqual({ returnedOn: '2026-11-20', daysWithoutLog: 19 });
    expect(latestStudyReturn(confirmed(['2026-10-31', '2026-11-19']), today)).toBeNull();
    expect(latestStudyReturn(confirmed(['2026-12-15', today]), today))
      .toEqual({ returnedOn: today, daysWithoutLog: 3 });
  });

  it('lets a candidate enter and leave the window using the device local midnight', () => {
    const beforeReturn = toDateKey(new Date(2026, 10, 18, 23, 59));
    const atReturn = toDateKey(new Date(2026, 10, 19, 0, 0));
    const beforeExpiry = toDateKey(new Date(2026, 11, 18, 23, 59));
    const atExpiry = toDateKey(new Date(2026, 11, 19, 0, 0));
    const dates = confirmed(['2026-11-15', '2026-11-19']);
    const result = { returnedOn: '2026-11-19', daysWithoutLog: 3 };
    expect(latestStudyReturn(dates, beforeReturn)).toBeNull();
    expect(latestStudyReturn(dates, atReturn)).toEqual(result);
    expect(latestStudyReturn(dates, beforeExpiry)).toEqual(result);
    expect(latestStudyReturn(dates, atExpiry)).toBeNull();
  });

  it('ignores duplicates, unordered input, and future dates without changing the input', () => {
    const dates = Object.freeze(['2027-01-02', '2026-12-16', '2026-12-12', '2026-12-16']);
    expect(latestStudyReturn(confirmed(dates), today))
      .toEqual({ returnedOn: '2026-12-16', daysWithoutLog: 3 });
    expect(dates).toEqual(['2027-01-02', '2026-12-16', '2026-12-12', '2026-12-16']);
  });

  it('does not present a first-ever date, duplicate-only, or future-only records as a return', () => {
    for (const dates of [[], [today], [today, today], ['2026-12-20', '2026-12-25']]) {
      expect(latestStudyReturn(confirmed(dates), today)).toBeNull();
    }
  });

  it('fails closed on a malformed today or an invalid confirmed date', () => {
    const dates = confirmed(['2026-12-12', '2026-12-16']);
    expect(latestStudyReturn(dates, '2026-02-30')).toBeNull();
    expect(latestStudyReturn(dates, 'not a date')).toBeNull();
    expect(latestStudyReturn(confirmed(['2026-12-12', '2026-12-16', '2026-02-30']), today)).toBeNull();
    expect(latestStudyReturn(confirmed(['2026-12-12', '2026-12-16', '2026-12-15T00:00:00Z']), today)).toBeNull();
  });

  it.each(['unavailable', 'partial', 'stale'] as const)('returns no recap for %s data', status => {
    expect(latestStudyReturn({ status }, today)).toBeNull();
  });

  it('recalculates after deleting a prior or resulting log; nothing is cached', () => {
    const dates = ['2026-12-08', '2026-12-12', '2026-12-16'];
    expect(latestStudyReturn(confirmed(dates), today))
      .toEqual({ returnedOn: '2026-12-16', daysWithoutLog: 3 });
    expect(latestStudyReturn(confirmed(dates.filter(date => date !== '2026-12-12')), today))
      .toEqual({ returnedOn: '2026-12-16', daysWithoutLog: 7 });
    expect(latestStudyReturn(confirmed(dates.slice(0, 2)), today))
      .toEqual({ returnedOn: '2026-12-12', daysWithoutLog: 3 });
    expect(latestStudyReturn(confirmed(dates.slice(0, 1)), today)).toBeNull();
  });
});
