import { describe, expect, it } from 'vitest';
import { addDays } from '../domain/calendar';
import { sampleData } from '../domain/sampleData';
import { initialProfile, isProfileState, planProfileMutation, type ProfileCommand, type ProfileState } from './profileModel';

const begin = Date.UTC(2026, 11, 19, 10);
const start: ProfileCommand = {
  kind: 'start-focus', id: 'run-1', epochMs: begin, config: { mode: 'countdown', minutes: 25 },
  subject: 'Maths', topic: 'Algebra',
};
const finish: ProfileCommand = {
  kind: 'advance-focus', id: start.id, revision: 0, action: { type: 'tick' },
  reading: { kind: 'recovery', epochMs: begin + 33 * 60_000 },
};
const sampleIds = [
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222222',
  '33333333-3333-4333-8333-333333333333',
] as const;
const loadSample: ProfileCommand = {
  kind: 'load-sample',
  today: '2026-12-19',
  createdAt: begin,
  ids: sampleIds,
};

const add: ProfileCommand = {
  kind: 'add-session',
  session: { id: 'e145ee37-881d-4263-93f9-2af31ce54c87', createdAt: begin, studyDate: '2026-12-19',
    subject: 'Science', minutes: 30, confidence: 4 },
};

function change(state: ProfileState, token: string, command: ProfileCommand) {
  const result = planProfileMutation(state, { token, expected: state.stamp, command });
  if (result.kind !== 'put') throw new Error(result.reason);
  expect(isProfileState(result.next)).toBe(true);
  return result.next;
}

describe('unified profile', () => {
  it('serializes a manual Add and a recovered timer against the same revision', () => {
    const active = change(initialProfile('fictional')!, 'start', start);
    const logged = change(active, 'manual', add);
    expect(planProfileMutation(logged, { token: 'finish', expected: active.stamp, command: finish }))
      .toEqual({ kind: 'blocked', reason: 'stale' });
    const done = change(logged, 'finish', finish);
    expect(done.focus.run).toBeNull();
    expect(done.focus.pending).toMatchObject([{ review: { runId: start.id, rounds: [{ activeMs: 25 * 60_000 }] } }]);
    expect(done.data.sessions).toEqual([add.session]);
    expect(done.receipts.map(item => item.effect)).toEqual(['start-focus', 'add-session', 'advance-focus']);
    expect(planProfileMutation(done, { token: 'again', expected: done.stamp, command: finish }).kind).toBe('blocked');
  });

  it('keeps pending reviews separate from later runs and clears both on an explicit reset', () => {
    const first = change(change(initialProfile('fictional')!, 'start', start), 'finish', finish);
    const active = change(first, 'next', { ...start, id: 'run-2' });
    const reset = change(active, 'reset', { kind: 'reset', confirmation: 'clear-entire-profile' });
    expect(reset.focus).toEqual({ run: null, pending: [] });
    expect(reset.stamp).toEqual({ profile: 'fictional', epoch: 1, revision: 0 });
    expect(reset.receipts.map(item => item.token)).toEqual(['reset']);
    expect(isProfileState({ ...reset, focus: active.focus })).toBe(false);
    expect(planProfileMutation(reset, { expected: active.stamp, token: 'late', command: add }).kind).toBe('blocked');
    expect(change(reset, 'manual', add).data.sessions).toEqual([add.session]);
    const discarded = change(active, 'discard', { kind: 'discard-review', id: start.id, confirm: true });
    expect(discarded.focus.pending).toEqual([]);
    expect(discarded.focus.run?.id).toBe('run-2');
  });

  it('rejects unknown, incomplete, duplicated or cross-profile evidence', () => {
    const first = change(change(initialProfile('fictional')!, 'start', start), 'finish', finish);
    expect(isProfileState({ ...first, version: 3 })).toBe(false);
    expect(isProfileState({ ...first, focus: undefined })).toBe(false);
    expect(isProfileState({ ...first, focus: { run: null, pending: [...first.focus.pending, ...first.focus.pending] } })).toBe(false);
    expect(isProfileState({ ...first, stamp: { ...first.stamp, profile: 'other' } })).toBe(false);
    expect(isProfileState({ ...first, receipts: first.receipts.slice(1) })).toBe(false);
  });

  it('loads sample data atomically while preserving theme and blocking races and replays', () => {
    const themed = change(initialProfile('fictional')!, 'theme', { kind: 'set-theme', theme: 'dark' });
    const loaded = change(themed, 'sample', loadSample);
    expect(loaded.data.theme).toBe('dark');
    expect(loaded.data.goalMinutes).toBe(600);
    expect(loaded.data.exams).toEqual([]);
    expect(loaded.focus).toEqual({ run: null, pending: [] });
    expect(loaded.data.sessions).toEqual(sampleData.map(({ daysAgo, ...entry }, i) => ({
      ...entry,
      id: sampleIds[i],
      createdAt: begin,
      studyDate: addDays('2026-12-19', -daysAgo),
    })));
    expect(loaded.receipts.map(item => item.effect)).toEqual(['set-theme', 'load-sample']);
    expect(isProfileState(JSON.parse(JSON.stringify(loaded)))).toBe(true);

    // Replay: duplicate token and stale stamp are both blocked.
    expect(planProfileMutation(loaded, { token: 'sample', expected: loaded.stamp, command: loadSample }))
      .toEqual({ kind: 'blocked', reason: 'duplicate-token' });
    expect(planProfileMutation(loaded, { token: 'sample-2', expected: themed.stamp, command: loadSample }))
      .toEqual({ kind: 'blocked', reason: 'stale' });

    // Stale manual Add race against load-sample, and stale load-sample race against manual Add.
    expect(planProfileMutation(loaded, { token: 'manual-race', expected: themed.stamp, command: add }))
      .toEqual({ kind: 'blocked', reason: 'stale' });
    const manualFirst = change(themed, 'manual', add);
    expect(planProfileMutation(manualFirst, { token: 'sample-race', expected: themed.stamp, command: loadSample }))
      .toEqual({ kind: 'blocked', reason: 'stale' });
    expect(planProfileMutation(manualFirst, { token: 'sample-after', expected: manualFirst.stamp, command: loadSample }))
      .toEqual({ kind: 'blocked', reason: 'invalid-command' });
  });

  it('rejects load-sample on non-default goal, non-empty state, or invalid inputs', () => {
    const base = initialProfile('fictional')!;

    const customGoal = change(base, 'goal', { kind: 'set-goal', minutes: 480 });
    expect(planProfileMutation(customGoal, { token: 'sample', expected: customGoal.stamp, command: loadSample }))
      .toEqual({ kind: 'blocked', reason: 'invalid-command' });

    const withExam = change(base, 'exam', {
      kind: 'add-exam',
      exam: { id: '44444444-4444-4444-8444-444444444444', name: 'Finals', subject: 'Maths', examDate: '2026-12-25' },
    });
    expect(planProfileMutation(withExam, { token: 'sample', expected: withExam.stamp, command: loadSample }))
      .toEqual({ kind: 'blocked', reason: 'invalid-command' });

    const activeRun = change(base, 'start', start);
    expect(planProfileMutation(activeRun, { token: 'sample', expected: activeRun.stamp, command: loadSample }))
      .toEqual({ kind: 'blocked', reason: 'invalid-command' });

    const pendingReview = change(activeRun, 'finish', finish);
    expect(planProfileMutation(pendingReview, { token: 'sample', expected: pendingReview.stamp, command: loadSample }))
      .toEqual({ kind: 'blocked', reason: 'invalid-command' });

    expect(planProfileMutation(base, { token: 'bad-date', expected: base.stamp, command: { ...loadSample, today: 'not-a-date' } }))
      .toEqual({ kind: 'blocked', reason: 'invalid-command' });
    expect(planProfileMutation(base, { token: 'too-early', expected: base.stamp, command: { ...loadSample, today: '2000-01-01' } }))
      .toEqual({ kind: 'blocked', reason: 'invalid-command' });
    expect(planProfileMutation(base, { token: 'bad-time', expected: base.stamp, command: { ...loadSample, createdAt: -1 } }))
      .toEqual({ kind: 'blocked', reason: 'invalid-command' });
    expect(planProfileMutation(base, { token: 'short-ids', expected: base.stamp, command: { ...loadSample, ids: sampleIds.slice(0, 2) } }))
      .toEqual({ kind: 'blocked', reason: 'invalid-command' });
    expect(planProfileMutation(base, { token: 'bad-uuid', expected: base.stamp, command: { ...loadSample, ids: ['bad-id', sampleIds[1], sampleIds[2]] } }))
      .toEqual({ kind: 'blocked', reason: 'invalid-command' });
    expect(planProfileMutation(base, { token: 'dup-uuid', expected: base.stamp, command: { ...loadSample, ids: [sampleIds[0], sampleIds[0].toUpperCase(), sampleIds[2]] } }))
      .toEqual({ kind: 'blocked', reason: 'invalid-command' });
  });
});

it('keeps preset pins through other writes, rejects stale commands and clears them on reset', () => {
  const base = initialProfile('fictional')!;
  const preset = { id: 'fictional-preset', name: 'Reading', subject: 'Books', config: start.config };
  const saved = change(base, 'saved', { kind: 'save-preset', preset, replace: false });
  const pinned = change(saved, 'pinned', { kind: 'pin-preset', id: preset.id });
  const manual = change(pinned, 'math', add);
  expect(manual.presets).toEqual({ items: [preset], pins: [preset.id] });
  expect(planProfileMutation(manual, { token: 'stale', expected: pinned.stamp,
    command: { kind: 'delete-preset', id: preset.id } })).toEqual({ kind: 'blocked', reason: 'stale' });
  const reset = change(manual, 'clear', { kind: 'reset', confirmation: 'clear-entire-profile' });
  expect(reset.presets).toBeUndefined();
  expect(isProfileState({ ...reset, presets: saved.presets })).toBe(false);
  expect(isProfileState({ ...manual, presets: { items: [], pins: [preset.id] } })).toBe(false);
});

it('persists Focus preferences without changing the timer and removes them on reset', () => {
  const active = change(initialProfile('fictional')!, 'start', start);
  const settings = { sound: true, destination: 'mini' as const };
  const next = change(active, 'adjust', { kind: 'focus-settings', settings });
  expect(next.focus).toEqual(active.focus);
  expect(next.settings).toEqual(settings);
  expect(isProfileState(JSON.parse(JSON.stringify(next)))).toBe(true);
  for (const invalid of [{ ...settings, extra: true }, { sound: true }, { ...settings, destination: 'unknown' }]) {
    expect(isProfileState({ ...next, settings: invalid })).toBe(false);
  }
  expect(change(next, 'clear', { kind: 'reset', confirmation: 'clear-entire-profile' }).settings).toBeUndefined();
});

it('changes the transition preference atomically without starting a waiting break', () => {
  const prefs = { destination: 'mini', sound: false, transitions: 'manual' } as const;
  const selected = change(initialProfile('practice')!, 'remember', { kind: 'focus-settings', settings: prefs });
  expect(isProfileState({ ...selected, settings: { ...prefs, transitions: 'unknown' } })).toBe(false);
  const active = change(selected, 'start', {
    ...start, kind: 'start-focus', config: { mode: 'pomodoro', transitions: 'manual',
      timing: { focusMinutes: 1, shortBreakMinutes: 1, longBreakMinutes: 2, rounds: 2 } },
  });
  const waiting = change(active, 'wait', { ...finish, kind: 'advance-focus',
    reading: { kind: 'recovery', epochMs: begin + 61_000 } });
  expect(waiting.focus.run?.phase.resumedAt).toBeNull();
  const updated = change(waiting, 'auto', { kind: 'advance-focus', revision: waiting.focus.run!.revision,
    id: 'run-1', action: { type: 'set-transitions', transitions: 'fully-automatic' },
    reading: { kind: 'recovery', epochMs: begin + 63_000 } });
  expect(updated.focus.run?.phase).toEqual(waiting.focus.run?.phase);
  expect(updated.focus.run?.config).toMatchObject({ transitions: 'fully-automatic' });
  expect(updated.settings).toEqual({ ...prefs, transitions: 'fully-automatic' });
  expect(isProfileState(JSON.parse(JSON.stringify(updated)))).toBe(true);
});
