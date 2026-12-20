import { expect, it } from 'vitest';
import { DEFAULT_PROGRESS_OPTIONS } from '../domain/engagement';
import { defaultPreferences, revisionThresholdDays } from '../domain/preferences';
import { EMPTY_STUDY_PLAN } from '../domain/studyPlan';
import { inspectProfileBackup, prepareProfileBackup } from './profileBackup';
import { initialProfile, isProfileState, planProfileMutation, type ProfileCommand, type ProfileState } from './profileModel';

const nowMs = Date.UTC(2026, 11, 18);
const plan = { ...EMPTY_STUDY_PLAN, subjectGoals: [{ subject: 'Maths', minutes: 80 }] };
const preferences = { ...defaultPreferences(), theme: 'dark', layout: 'compact' } as const;
const progress = { ...DEFAULT_PROGRESS_OPTIONS, milestones: true, restDates: ['2026-12-20'] };
const blank = () => initialProfile('device')!;

function apply(profile: ProfileState, command: ProfileCommand) {
  const result = planProfileMutation(profile, {
    expected: profile.stamp, command, token: crypto.randomUUID(), nowMs,
  });
  if (result.kind !== 'put') throw new Error(result.reason);
  return result.next;
}

function populated() {
  let current = apply(blank(), { kind: 'preferences', value: preferences });
  current = apply(current, { kind: 'study-plan', value: plan });
  return apply(current, { kind: 'progress-options', value: progress });
}

it('persists independent changes, synchronizes theme and clears the whole workspace on reset', () => {
  const current = populated();
  expect(current.workspace).toEqual({ preferences, plan, progress });
  expect(current.data.theme).toBe('dark');
  expect(isProfileState(JSON.parse(JSON.stringify(current)))).toBe(true);
  const light = apply(current, { kind: 'set-theme', theme: 'light' });
  expect(light.workspace?.preferences?.theme).toBe('light');
  const muted = apply(light, { kind: 'backup-reminders', enabled: false });
  expect(muted.workspace?.preferences?.reminders.backupEnabled).toBe(false);
  const reset = apply(muted, { kind: 'reset', confirmation: 'clear-entire-profile' });
  expect(reset.workspace).toBeUndefined();
  expect(isProfileState({ ...reset, workspace: { progress } })).toBe(false);
  expect(planProfileMutation(muted, { expected: current.stamp, token: 'stale', nowMs,
    command: { kind: 'preferences', value: preferences } })).toMatchObject({ kind: 'blocked', reason: 'stale' });
});

it('projects all three options through portable restore and durable Undo', () => {
  const current = populated();
  const backup = prepareProfileBackup(current, new Date(nowMs))!;
  const inspected = inspectProfileBackup(new TextEncoder().encode(backup.text));
  if (inspected.kind !== 'validated') throw new Error(inspected.kind);
  const previous = apply(blank(), { kind: 'progress-options', value: DEFAULT_PROGRESS_OPTIONS });
  const replaced = apply(previous, { kind: 'restore', incoming: inspected.profile, confirm: true });
  expect(replaced.workspace).toEqual(current.workspace);
  const undone = apply(JSON.parse(JSON.stringify(replaced)), {
    kind: 'undo-restore', id: replaced.undo!.id, confirm: true,
  });
  expect(undone.workspace).toEqual(previous.workspace);
  expect(undone.data).toEqual(previous.data);
  expect(apply(replaced, { kind: 'study-plan', value: EMPTY_STUDY_PLAN }).undo).toBeUndefined();
});

it('keeps the revision threshold and snooze duration when reminders are disabled and re-enabled', () => {
  const reminders = { revisionEnabled: false, revisionAfterDays: 14, backupEnabled: false, snoozeDays: 7 } as const;
  const muted = apply(populated(), { kind: 'preferences', value: { ...preferences, reminders } });
  expect(muted.workspace?.preferences?.reminders).toEqual(reminders);
  expect(revisionThresholdDays(muted.workspace!.preferences!)).toBeNull();
  expect(muted.activity?.enabled).toBe(false);

  const resumed = apply(muted, { kind: 'backup-reminders', enabled: true });
  expect(resumed.workspace?.preferences?.reminders).toEqual({ ...reminders, backupEnabled: true });
  expect(resumed.activity?.enabled).toBe(true);
  const enabled = apply(resumed, { kind: 'preferences', value: {
    ...preferences, reminders: { ...reminders, backupEnabled: true, revisionEnabled: true },
  } });
  expect(revisionThresholdDays(enabled.workspace!.preferences!)).toBe(14);
  expect(enabled.workspace?.preferences?.reminders.snoozeDays).toBe(7);
});

it('restores reminder choices while keeping backup history and a later snooze on the receiving device through Undo', () => {
  const day = 86_400_000;
  const reminders = { revisionEnabled: true, revisionAfterDays: 21, backupEnabled: true, snoozeDays: 3 } as const;
  const source = apply(populated(), { kind: 'preferences', value: { ...preferences, reminders } });
  source.activity = {
    baselineMs: nowMs - 45 * day, started: true, enabled: true, newSessions: 23, snoozeUntilMs: nowMs + day,
  };
  const backup = prepareProfileBackup(source, new Date(nowMs))!;
  expect(JSON.parse(backup.text).workspace.preferences.reminders).toEqual(reminders);
  expect(backup.text).not.toMatch(/"(activity|baselineMs|newSessions|snoozeUntilMs)"/);
  const inspected = inspectProfileBackup(new TextEncoder().encode(backup.text));
  if (inspected.kind !== 'validated') throw new Error(inspected.kind);
  expect(inspected.profile.activity).toBeUndefined();

  const local = { revisionEnabled: false, revisionAfterDays: 7, backupEnabled: false, snoozeDays: 7 } as const;
  const previous = apply(blank(), { kind: 'preferences', value: { ...defaultPreferences(), reminders: local } });
  const history = {
    baselineMs: nowMs - 32 * day, started: false, enabled: false, newSessions: 12, snoozeUntilMs: null,
  };
  previous.activity = { ...history };
  const restored = apply(previous, { kind: 'restore', incoming: inspected.profile, confirm: true });
  expect(restored.workspace?.preferences?.reminders).toEqual(reminders);
  expect(revisionThresholdDays(restored.workspace!.preferences!)).toBe(21);
  expect(restored.activity).toEqual({ ...history, enabled: true });
  expect(restored.undo!.previous.activity).toBeUndefined();

  const untilMs = nowMs + restored.workspace!.preferences!.reminders.snoozeDays * day;
  const snoozed = apply(restored, { kind: 'backup-snooze', untilMs });
  expect(snoozed.activity).toEqual({ ...history, enabled: true, snoozeUntilMs: nowMs + 3 * day });
  const undone = apply(JSON.parse(JSON.stringify(snoozed)), {
    kind: 'undo-restore', id: restored.undo!.id, confirm: true,
  });
  expect(undone.workspace?.preferences?.reminders).toEqual(local);
  expect(revisionThresholdDays(undone.workspace!.preferences!)).toBeNull();
  expect(undone.activity).toEqual({ ...history, snoozeUntilMs: untilMs });
});

it('rejects unsupported keys, mismatched themes and malformed fields before preview', () => {
  const raw = JSON.parse(prepareProfileBackup(populated(), new Date(nowMs))!.text);
  for (const workspace of [null, {}, { anything: true }, { preferences: defaultPreferences() },
    { progress: { ...progress, restDates: ['yesterday'] } }, { plan: { ...plan, timetable: null } }]) {
    const bytes = new TextEncoder().encode(JSON.stringify({ ...raw, workspace }));
    expect(inspectProfileBackup(bytes).kind).toBe('invalid-profile');
  }
});
