import { describe, expect, it } from 'vitest';
import { evaluateBackupReminder, type BackupReminderEvidence } from './backupReminder';

const verified = <T>(value: T) => ({ kind: 'verified', value }) as const;
const start = 1_700_000_000_000;
const thirtyDays = 2_592_000_000;
const now = start + thirtyDays;

const state: BackupReminderEvidence = {
  enabled: verified(true),
  baseline: verified({ source: 'json-backup-start', timeMs: start }),
  newSessions: verified(10),
  snoozeUntilMs: verified(null),
  nowMs: now,
};

const check = (changes: Partial<BackupReminderEvidence> = {}) => evaluateBackupReminder({ ...state, ...changes });

describe('backup reminder eligibility', () => {
  it.each(['first-use', 'json-backup-start'] as const)('allows a candidate at both exact thresholds since %s', (source) => {
    expect(check({ baseline: verified({ source, timeMs: start }) })).toEqual({ kind: 'eligible-candidate' });
    expect(check({ baseline: verified({ source, timeMs: start }), nowMs: now + 1, newSessions: verified(11) }))
      .toEqual({ kind: 'eligible-candidate' });
  });

  it('requires both independent thresholds, including the last elapsed millisecond and the tenth new session', () => {
    expect(check({ nowMs: now - 1 })).toEqual({
      kind: 'blocked', reason: 'thresholds-not-met', sessionThresholdMet: true, elapsedThresholdMet: false,
    });
    expect(check({ newSessions: verified(9) })).toEqual({
      kind: 'blocked', reason: 'thresholds-not-met', sessionThresholdMet: false, elapsedThresholdMet: true,
    });
    expect(check({ nowMs: now - 1, newSessions: verified(9) })).toEqual({
      kind: 'blocked', reason: 'thresholds-not-met', sessionThresholdMet: false, elapsedThresholdMet: false,
    });
  });

  it('suppresses a reminder until the exact snooze expiry, then rechecks both original gates', () => {
    expect(check({ snoozeUntilMs: verified(now + 1) })).toEqual({ kind: 'blocked', reason: 'snoozed' });
    expect(check({ snoozeUntilMs: verified(now) })).toEqual({ kind: 'eligible-candidate' });
    expect(check({ snoozeUntilMs: verified(now - 1) })).toEqual({ kind: 'eligible-candidate' });
    expect(check({ snoozeUntilMs: verified(now), newSessions: verified(0) }))
      .toMatchObject({ kind: 'blocked', reason: 'thresholds-not-met', sessionThresholdMet: false });
    expect(check({ snoozeUntilMs: verified(now - 1), baseline: verified({ source: 'json-backup-start', timeMs: now - 5 }) }))
      .toMatchObject({ kind: 'blocked', reason: 'thresholds-not-met', elapsedThresholdMet: false });
  });

  it('honors disabled regardless of missing evidence and keeps new state caller-owned', () => {
    expect(check({ enabled: verified(false), baseline: { kind: 'unavailable' }, nowMs: NaN }))
      .toEqual({ kind: 'blocked', reason: 'disabled' });
  });

  it.each(['enabled', 'baseline', 'newSessions', 'snoozeUntilMs'] as const)(
    'does not infer %s from unavailable or ambiguous evidence', (evidence) => {
      for (const kind of ['unavailable', 'ambiguous'] as const) {
        expect(check({ [evidence]: { kind } })).toEqual({ kind: 'blocked', reason: `evidence-${kind}`, evidence });
      }
    },
  );

  it('rejects a clock earlier than the backup or first-use baseline', () => {
    for (const source of ['first-use', 'json-backup-start'] as const) {
      expect(check({ nowMs: start - 1, baseline: verified({ source, timeMs: start }) }))
        .toEqual({ kind: 'blocked', reason: 'clock-before-baseline' });
    }
  });

  it.each([NaN, Infinity, -1, 1.5, Number.MAX_SAFE_INTEGER + 1])('rejects malformed number %s in each evidence role', (invalid) => {
    expect(check({ nowMs: invalid })).toEqual({ kind: 'blocked', reason: 'invalid-clock' });
    expect(check({ baseline: verified({ source: 'first-use', timeMs: invalid }) }))
      .toEqual({ kind: 'blocked', reason: 'invalid-baseline' });
    expect(check({ newSessions: verified(invalid) })).toEqual({ kind: 'blocked', reason: 'invalid-session-count' });
    expect(check({ snoozeUntilMs: verified(invalid) })).toEqual({ kind: 'blocked', reason: 'invalid-snooze' });
  });

  it('does not accept an export other than JSON backup start as the baseline', () => {
    const baseline = verified({ source: 'csv-export', timeMs: start }) as unknown as BackupReminderEvidence['baseline'];
    expect(check({ baseline })).toEqual({ kind: 'blocked', reason: 'invalid-baseline' });
  });
});
