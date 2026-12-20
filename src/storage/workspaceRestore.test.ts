import { expect, it } from 'vitest';
import { DEFAULT_PROGRESS_OPTIONS } from '../domain/engagement';
import { defaultPreferences } from '../domain/preferences';
import { EMPTY_STUDY_PLAN } from '../domain/studyPlan';
import { inspectProfileBackup, prepareProfileBackup } from './profileBackup';
import { initialProfile, isProfileState, planProfileMutation, type ProfileCommand, type ProfileState } from './profileModel';

const nowMs = Date.UTC(2026, 11, 19);

function apply(state: ProfileState, command: ProfileCommand) {
  const token = `${command.kind}-${state.stamp.epoch}-${state.stamp.revision}`;
  const result = planProfileMutation(state, { expected: state.stamp, token, command, nowMs });
  if (result.kind !== 'put') throw new Error(`${command.kind} was blocked (${result.reason})`);
  return result.next;
}

function preferences(backupEnabled: boolean) {
  const defaults = defaultPreferences();
  return { ...defaults, theme: backupEnabled ? 'light' as const : 'dark' as const,
    reminders: { ...defaults.reminders, backupEnabled } };
}

function populated(backupEnabled: boolean) {
  const subject = backupEnabled ? 'History' : 'Maths';
  const commands: ProfileCommand[] = [
    { kind: 'preferences', value: preferences(backupEnabled) },
    { kind: 'study-plan', value: { ...EMPTY_STUDY_PLAN, subjectGoals: [{ subject, minutes: 90 }] } },
    { kind: 'progress-options', value: { ...DEFAULT_PROGRESS_OPTIONS, recap: backupEnabled, milestones: !backupEnabled } },
    { kind: 'focus-settings', settings: { sound: backupEnabled, destination: 'mini' } },
    { kind: 'save-preset', replace: false, preset: { id: subject, name: subject, subject, config: { mode: 'stopwatch' } } },
    { kind: 'add-session', session: {
      id: backupEnabled ? '11111111-1111-4111-8111-111111111111' : '22222222-2222-4222-8222-222222222222',
      subject, studyDate: '2026-12-19', createdAt: nowMs, minutes: 30, confidence: 4,
    } },
  ];
  return commands.reduce(apply, initialProfile(backupEnabled ? 'destination' : 'source')!);
}

function portable(state: ProfileState) {
  const backup = prepareProfileBackup(state, new Date(nowMs));
  if (!backup) throw new Error('Backup preparation failed');
  const inspected = inspectProfileBackup(new TextEncoder().encode(backup.text));
  if (inspected.kind !== 'validated') throw new Error(`Backup validation failed (${inspected.kind})`);
  return inspected.profile;
}

it('round-trips a complete workspace with study records, Focus settings, presets and local reminder activity', () => {
  const source = apply(populated(false), { kind: 'backup-start', timeMs: nowMs });
  const destination = populated(true);
  const incoming = portable(source);
  expect(incoming.activity).toBeUndefined();
  const restored = apply(destination, { kind: 'restore', incoming, confirm: true });
  expect(restored).toMatchObject({
    workspace: source.workspace, data: source.data, presets: source.presets, settings: source.settings,
    activity: { ...destination.activity, enabled: false },
  });
  const loaded: unknown = JSON.parse(JSON.stringify(restored));
  if (!isProfileState(loaded) || !loaded.undo) throw new Error('The saved Undo state did not reload');
  const undone = apply(loaded, { kind: 'undo-restore', id: loaded.undo.id, confirm: true });
  expect(undone).toMatchObject({
    workspace: destination.workspace, data: destination.data, presets: destination.presets,
    settings: destination.settings, activity: destination.activity,
  });
  expect(undone.undo).toBeUndefined();

  const reset = apply(loaded, { kind: 'reset', confirmation: 'clear-entire-profile' });
  expect(reset).toEqual({ ...initialProfile('destination'), stamp: reset.stamp, receipts: reset.receipts });
  expect(reset.receipts.map(receipt => receipt.effect)).toEqual(['reset']);
});

it.each([true, false])('recovers a legacy destination reminder setting of %s after Undo', enabled => {
  const blank = initialProfile('legacy')!;
  const destination = enabled ? blank : apply(blank, { kind: 'backup-reminders', enabled });
  const restored = apply(destination, { kind: 'restore', incoming: portable(populated(!enabled)), confirm: true });
  expect(restored.activity?.enabled).toBe(!enabled);
  expect(restored.workspace?.preferences?.reminders.backupEnabled).toBe(!enabled);

  const loaded: unknown = JSON.parse(JSON.stringify(restored));
  if (!isProfileState(loaded) || !loaded.undo) throw new Error('The saved Undo state did not reload');
  expect(loaded.undo.previousBackupEnabled).toBe(enabled);
  const previousUndo = { ...loaded.undo };
  delete previousUndo.previousBackupEnabled;
  expect(isProfileState({ ...loaded, undo: previousUndo })).toBe(true);
  expect(isProfileState({ ...loaded, undo: { ...previousUndo, previousBackupEnabled: 'yes' } })).toBe(false);
  const undone = apply(loaded, { kind: 'undo-restore', id: loaded.undo.id, confirm: true });
  expect(undone.workspace).toBeUndefined();
  expect(undone.data).toEqual(destination.data);
  expect(undone.activity?.enabled ?? true).toBe(enabled);
});

it('rejects a live profile whose reminder preference differs from its saved activity', () => {
  const current = populated(false);
  expect(isProfileState({ ...current, activity: { ...current.activity, enabled: true } })).toBe(false);
  const withoutActivity = { ...current };
  delete withoutActivity.activity;
  expect(isProfileState(withoutActivity)).toBe(false);
  expect(portable(current).workspace?.preferences?.reminders.backupEnabled).toBe(false);
});

it('blocks malformed settings, progress and plan commands before replacing saved workspace values', () => {
  const current = populated(true);
  const invalidPreferences = { ...preferences(false), formats: { ...defaultPreferences().formats, seconds: true } };
  const invalidCommands: ProfileCommand[] = [
    { kind: 'preferences', value: invalidPreferences },
    { kind: 'progress-options', value: { ...DEFAULT_PROGRESS_OPTIONS, restDates: ['2026-12-19', '2026-12-19'] } },
    { kind: 'study-plan', value: { ...EMPTY_STUDY_PLAN, subjectGoals: [{ subject: 'Maths', minutes: 0 }] } },
  ];
  for (const command of invalidCommands) {
    expect(planProfileMutation(current, { expected: current.stamp, token: 'malformed', command, nowMs }))
      .toEqual({ kind: 'blocked', reason: 'invalid-command' });
  }
  expect(isProfileState(current)).toBe(true);
});
