import { describe, expect, it } from 'vitest';
import {
  backupReminderDue,
  isBackupActivity,
  updateBackupActivity,
  type ActivityCommand,
  type BackupActivity,
} from './backupActivity';

const start = 1_700_000_000_000;
const thirtyDays = 30 * 24 * 60 * 60 * 1000;
const dueNow = start + thirtyDays;

const makeActivity = (overrides: Partial<BackupActivity> = {}): BackupActivity => ({
  baselineMs: start,
  started: false,
  enabled: true,
  newSessions: 10,
  snoozeUntilMs: null,
  ...overrides,
});

describe('backupActivity', () => {
  it('initializes device-local activity on first observed change and counts sessions toward thresholds', () => {
    const first = updateBackupActivity(undefined, start, 1);
    expect(first).toEqual({
      baselineMs: start,
      started: false,
      enabled: true,
      newSessions: 1,
      snoozeUntilMs: null,
    });

    const nine = updateBackupActivity(first!, start + 1_000, 8);
    expect(nine?.newSessions).toBe(9);
    expect(backupReminderDue(nine!, dueNow)).toBe(false);

    const ten = updateBackupActivity(nine!, dueNow - 1, 1);
    expect(ten?.newSessions).toBe(10);
    expect(backupReminderDue(ten!, dueNow - 1)).toBe(false);
    expect(backupReminderDue(ten!, dueNow)).toBe(true);
  });

  it('supports reloading persisted activity across JSON serialization and rejects malformed state', () => {
    const original = makeActivity({ started: true, newSessions: 4, snoozeUntilMs: dueNow + 60_000 });
    const reloaded: unknown = JSON.parse(JSON.stringify(original));

    expect(isBackupActivity(reloaded)).toBe(true);
    if (!isBackupActivity(reloaded)) throw new Error('Expected valid reloaded BackupActivity');

    const incremented = updateBackupActivity(reloaded, dueNow + 60_000, 6);
    expect(incremented).toEqual({
      baselineMs: start,
      started: true,
      enabled: true,
      newSessions: 10,
      snoozeUntilMs: dueNow + 60_000,
    });
    expect(backupReminderDue(incremented!, dueNow + 60_000)).toBe(true);

    expect(isBackupActivity(makeActivity({ baselineMs: 0, newSessions: 0, snoozeUntilMs: 0 }))).toBe(true);
  });

  it('rejects malformed objects, wrong shapes, and invalid numbers in isBackupActivity', () => {
    const invalidValues: unknown[] = [
      null,
      undefined,
      'activity',
      42,
      [],
      { ...makeActivity(), extra: 1 },
      { baselineMs: start, started: false, enabled: true, newSessions: 0 },
      { ...makeActivity(), started: 'false' },
      { ...makeActivity(), enabled: 1 },
      { ...makeActivity(), snoozeUntilMs: undefined },
      { ...makeActivity(), newSessions: -1 },
      { ...makeActivity(), newSessions: 1.5 },
      { ...makeActivity(), newSessions: Number.MAX_SAFE_INTEGER + 1 },
    ];

    for (const candidate of invalidValues) {
      expect(isBackupActivity(candidate)).toBe(false);
    }

    for (const badTime of [-1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, 8_640_000_000_000_001]) {
      expect(isBackupActivity(makeActivity({ baselineMs: badTime }))).toBe(false);
      expect(isBackupActivity(makeActivity({ snoozeUntilMs: badTime }))).toBe(false);
    }
  });

  it('toggles reminder preferences while preserving baseline, sessions, and snooze state', () => {
    const initial = updateBackupActivity(undefined, start, { kind: 'backup-reminders', enabled: false });
    expect(initial).toEqual({
      baselineMs: start,
      started: false,
      enabled: false,
      newSessions: 0,
      snoozeUntilMs: null,
    });

    const withSessions = updateBackupActivity(initial!, start + 1_000, 10)!;
    expect(backupReminderDue(withSessions, dueNow)).toBe(false);

    const reenabled = updateBackupActivity(withSessions, dueNow, { kind: 'backup-reminders', enabled: true });
    expect(reenabled).toEqual({
      baselineMs: start,
      started: false,
      enabled: true,
      newSessions: 10,
      snoozeUntilMs: null,
    });
    expect(backupReminderDue(reenabled!, dueNow)).toBe(true);
  });

  it('resets baseline, session count, and snooze on backup-start while preserving enabled preference', () => {
    const existing = makeActivity({ enabled: false, newSessions: 12, snoozeUntilMs: dueNow + 10_000 });
    const backupAt = dueNow + 5_000;
    const restarted = updateBackupActivity(existing, backupAt + 1_000, {
      kind: 'backup-start',
      timeMs: backupAt,
    });

    expect(restarted).toEqual({
      baselineMs: backupAt,
      started: true,
      enabled: false,
      newSessions: 0,
      snoozeUntilMs: null,
    });

    // Without previous activity, backup-start can record a baseline earlier than nowMs.
    const fromFresh = updateBackupActivity(undefined, dueNow, {
      kind: 'backup-start',
      timeMs: start,
    });
    expect(fromFresh).toEqual({
      baselineMs: start,
      started: true,
      enabled: true,
      newSessions: 0,
      snoozeUntilMs: null,
    });
  });

  it('snoozes only when a reminder is due and re-enables after snooze expiry', () => {
    const due = makeActivity();
    const snoozeUntil = dueNow + 7 * 24 * 60 * 60 * 1000;

    const snoozed = updateBackupActivity(due, dueNow, { kind: 'backup-snooze', untilMs: snoozeUntil });
    expect(snoozed).toEqual({ ...due, snoozeUntilMs: snoozeUntil });
    expect(backupReminderDue(snoozed!, snoozeUntil - 1)).toBe(false);
    expect(backupReminderDue(snoozed!, snoozeUntil)).toBe(true);

    // Cannot snooze again while already snoozed, when disabled, or before thresholds are met.
    expect(updateBackupActivity(snoozed!, snoozeUntil - 1, { kind: 'backup-snooze', untilMs: snoozeUntil + 1_000 })).toBeNull();
    expect(updateBackupActivity(makeActivity({ enabled: false }), dueNow, { kind: 'backup-snooze', untilMs: snoozeUntil })).toBeNull();
    expect(updateBackupActivity(makeActivity({ newSessions: 9 }), dueNow, { kind: 'backup-snooze', untilMs: snoozeUntil })).toBeNull();
    expect(updateBackupActivity(due, dueNow - 1, { kind: 'backup-snooze', untilMs: snoozeUntil })).toBeNull();

    // Once snooze expires, another snooze is accepted.
    const resnoozed = updateBackupActivity(snoozed!, snoozeUntil, { kind: 'backup-snooze', untilMs: snoozeUntil + 60_000 });
    expect(resnoozed?.snoozeUntilMs).toBe(snoozeUntil + 60_000);
  });

  it('rejects malformed update commands, invalid clocks, and out-of-bounds transitions', () => {
    const base = makeActivity({ newSessions: 5 });

    for (const badNow of [-1, 1.5, NaN, Infinity, 8_640_000_000_000_001]) {
      expect(updateBackupActivity(base, badNow, 1)).toBeNull();
    }

    for (const badDelta of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER]) {
      expect(updateBackupActivity(base, dueNow, badDelta)).toBeNull();
    }

    expect(updateBackupActivity(base, dueNow, { kind: 'backup-start', timeMs: dueNow + 1 })).toBeNull();
    expect(updateBackupActivity(base, dueNow, { kind: 'backup-start', timeMs: start - 1 })).toBeNull();
    expect(updateBackupActivity(base, dueNow, { kind: 'backup-start', timeMs: NaN })).toBeNull();

    expect(
      updateBackupActivity(base, dueNow, { kind: 'backup-reminders', enabled: 'true' } as unknown as ActivityCommand),
    ).toBeNull();

    expect(updateBackupActivity(makeActivity(), dueNow, { kind: 'backup-snooze', untilMs: dueNow })).toBeNull();
    expect(updateBackupActivity(makeActivity(), dueNow, { kind: 'backup-snooze', untilMs: dueNow - 1 })).toBeNull();
    expect(
      updateBackupActivity(makeActivity(), dueNow, { kind: 'backup-snooze', untilMs: 8_640_000_000_000_001 }),
    ).toBeNull();
  });
});
