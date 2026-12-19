import { expect, it } from 'vitest';
import { DEFAULT_PROGRESS_OPTIONS } from '../domain/engagement';
import { defaultPreferences } from '../domain/preferences';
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

it('rejects unsupported keys, mismatched themes and malformed fields before preview', () => {
  const raw = JSON.parse(prepareProfileBackup(populated(), new Date(nowMs))!.text);
  for (const workspace of [null, {}, { anything: true }, { preferences: defaultPreferences() },
    { progress: { ...progress, restDates: ['yesterday'] } }, { plan: { ...plan, timetable: null } }]) {
    const bytes = new TextEncoder().encode(JSON.stringify({ ...raw, workspace }));
    expect(inspectProfileBackup(bytes).kind).toBe('invalid-profile');
  }
});
