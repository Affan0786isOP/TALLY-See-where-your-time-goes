import { describe, expect, it } from 'vitest';
import { version as appVersion } from '../../package.json';
import { MAX_TALLY_BACKUP_BYTES } from '../domain/backupEnvelope';
import type { FocusPreset } from '../domain/focusPresets';
import type { Session } from '../domain/session';
import { inspectProfileBackup, prepareProfileBackup } from './profileBackup';
import { initialProfile, isProfileState, planProfileMutation, type ProfileCommand, type ProfileState } from './profileModel';
import { generationFor } from './profileReview';

const begin = Date.UTC(2026, 11, 19, 10, 0, 0);
const exportWhen = new Date(Date.UTC(2026, 11, 19, 12, 34, 56, 789));

const start1: ProfileCommand = {
  kind: 'start-focus',
  id: 'run-1',
  epochMs: begin,
  config: { mode: 'countdown', minutes: 25 },
  subject: 'Maths',
  topic: 'Algebra',
};

const finish1: ProfileCommand = {
  kind: 'advance-focus',
  id: start1.id,
  revision: 0,
  action: { type: 'tick' },
  reading: { kind: 'recovery', epochMs: begin + 33 * 60_000 },
};

const start2: ProfileCommand = {
  kind: 'start-focus',
  id: 'run-2',
  epochMs: begin + 60 * 60_000,
  config: { mode: 'countdown', minutes: 25 },
  subject: 'Science',
  topic: 'Physics',
};

const finish2: ProfileCommand = {
  kind: 'advance-focus',
  id: start2.id,
  revision: 0,
  action: { type: 'tick' },
  reading: { kind: 'recovery', epochMs: begin + 90 * 60_000 },
};

const session1: Session = {
  id: 'e145ee37-881d-4263-93f9-2af31ce54c87',
  studyDate: '2026-12-19',
  createdAt: begin + 33 * 60_000,
  subject: 'Maths',
  topic: 'Algebra',
  minutes: 25,
  confidence: 4,
};

const session2: Session = {
  id: '31c1eff8-012d-4300-b38d-3c335f594b7c',
  studyDate: '2026-12-18',
  createdAt: begin - 24 * 60 * 60_000,
  subject: 'History',
  minutes: 40,
  confidence: 5,
};

const batchEntry1: Session = {
  id: 'a1111111-1111-4111-8111-111111111111',
  studyDate: '2026-12-19',
  createdAt: begin + 33 * 60_000,
  subject: 'Maths',
  topic: 'Algebra',
  minutes: 25,
  confidence: 4,
};

const batchEntry2: Session = {
  id: 'b2222222-2222-4222-8222-222222222222',
  studyDate: '2026-12-19',
  createdAt: begin + 90 * 60_000,
  subject: 'Science',
  topic: 'Physics',
  minutes: 30,
  confidence: 3,
};

const presetsFixture: FocusPreset[] = [
  { id: 'p-1', name: 'Deep Work', subject: 'Maths', config: { mode: 'countdown', minutes: 45 } },
  {
    id: 'p-2',
    name: 'Pomodoro',
    subject: 'Science',
    config: {
      mode: 'pomodoro',
      transitions: 'manual',
      timing: { focusMinutes: 25, shortBreakMinutes: 5, longBreakMinutes: 15, rounds: 4 },
    },
  },
  { id: 'p-3', name: 'Open Sprint', subject: '', config: { mode: 'stopwatch' } },
  { id: 'p-4', name: 'Quick Review', subject: 'History', config: { mode: 'countdown', minutes: 15 } },
];

function change(state: ProfileState, token: string, command: ProfileCommand): ProfileState {
  const result = planProfileMutation(state, { token, expected: state.stamp, command });
  if (result.kind !== 'put') throw new Error(result.reason);
  expect(isProfileState(result.next)).toBe(true);
  return result.next;
}

function encodeJson(value: unknown): Uint8Array {
  return new TextEncoder().encode(JSON.stringify(value));
}

function makeEnvelope(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    format: 'tally-backup',
    formatVersion: 1,
    appVersion,
    exportedAt: exportWhen.toISOString(),
    data: {
      schemaVersion: 1,
      sessions: [session1],
      goalMinutes: 600,
      exams: [],
      theme: 'system',
    },
    focus: {
      schemaVersion: 1,
      presets: [],
      pendingReviews: [],
      settings: null,
    },
    ...overrides,
  };
}

describe('profileBackup', () => {
  it('excludes active and paused focus runs while preserving study data and metadata', () => {
    let state = change(initialProfile('device-a')!, 'add-1', { kind: 'add-session', session: session1 });
    state = change(state, 'goal', { kind: 'set-goal', minutes: 480 });
    state = change(state, 'theme', { kind: 'set-theme', theme: 'dark' });

    const active = change(state, 'start-active', start1);
    const activeBackup = prepareProfileBackup(active, exportWhen);
    expect(activeBackup).not.toBeNull();
    expect(activeBackup!.mime).toBe('application/json;charset=utf-8');
    expect(activeBackup!.filename).toMatch(/^tally-backup-\d{4}-\d{2}-\d{2}-\d{6}\.json$/);

    const activeParsed = JSON.parse(activeBackup!.text);
    expect(activeParsed.focus).not.toHaveProperty('run');

    const activeRestored = inspectProfileBackup(new TextEncoder().encode(activeBackup!.text));
    expect(activeRestored.kind).toBe('validated');
    if (activeRestored.kind === 'validated') {
      expect(activeRestored.profile.focus.run).toBeNull();
      expect(activeRestored.profile.data).toEqual(active.data);
    }

    const paused = change(active, 'pause-run', {
      kind: 'advance-focus',
      id: start1.id,
      revision: 0,
      action: { type: 'pause' },
      reading: { kind: 'recovery', epochMs: begin + 5 * 60_000 },
    });
    expect(paused.focus.run?.phase.resumedAt).toBeNull();

    const pausedBackup = prepareProfileBackup(paused, exportWhen);
    expect(pausedBackup).not.toBeNull();
    const pausedRestored = inspectProfileBackup(new TextEncoder().encode(pausedBackup!.text));
    expect(pausedRestored.kind).toBe('validated');
    if (pausedRestored.kind === 'validated') {
      expect(pausedRestored.profile.focus.run).toBeNull();
      expect(pausedRestored.profile.data).toEqual(paused.data);
    }
  });

  it('returns null from prepareProfileBackup for invalid profiles or invalid dates', () => {
    const base = initialProfile('device-a')!;
    expect(prepareProfileBackup(base, new Date(Number.NaN))).toBeNull();
    expect(prepareProfileBackup({ ...base, version: 3 as unknown as 2 }, exportWhen)).toBeNull();
    expect(prepareProfileBackup({ ...base, stamp: { ...base.stamp, profile: 'BAD!' } }, exportWhen)).toBeNull();
  });

  it('round-trips presets including pins and preserves pin order without settings', () => {
    let state = initialProfile('device-a')!;
    for (const [index, preset] of presetsFixture.entries()) {
      state = change(state, `save-${index}`, { kind: 'save-preset', preset, replace: false });
    }
    state = change(state, 'pin-1', { kind: 'pin-preset', id: 'p-3' });
    state = change(state, 'pin-2', { kind: 'pin-preset', id: 'p-1' });
    state = change(state, 'pin-3', { kind: 'pin-preset', id: 'p-2' });

    const prepared = prepareProfileBackup(state, exportWhen);
    expect(prepared).not.toBeNull();
    const parsed = JSON.parse(prepared!.text);
    expect(parsed.focus.settings).toEqual({ preferences: null, pins: ['p-3', 'p-1', 'p-2'] });

    const restored = inspectProfileBackup(new TextEncoder().encode(prepared!.text));
    expect(restored.kind).toBe('validated');
    if (restored.kind === 'validated') {
      expect(restored.profile.presets).toEqual({
        items: presetsFixture,
        pins: ['p-3', 'p-1', 'p-2'],
      });
      expect(restored.profile.settings).toBeUndefined();
    }
  });

  it('round-trips presets with no pins and omits focus.settings when preferences are absent', () => {
    const state = change(initialProfile('device-a')!, 'save-1', {
      kind: 'save-preset',
      preset: presetsFixture[0]!,
      replace: false,
    });
    const prepared = prepareProfileBackup(state, exportWhen);
    expect(prepared).not.toBeNull();
    const parsed = JSON.parse(prepared!.text);
    expect(parsed.focus.settings).toBeNull();

    const restored = inspectProfileBackup(new TextEncoder().encode(prepared!.text));
    expect(restored.kind).toBe('validated');
    if (restored.kind === 'validated') {
      expect(restored.profile.presets).toEqual({ items: [presetsFixture[0]], pins: [] });
      expect(restored.profile.settings).toBeUndefined();
    }
  });

  it('round-trips focus settings across destinations with and without presets', () => {
    for (const destination of ['focus', 'mini', 'fullscreen'] as const) {
      let state = change(initialProfile('device-a')!, `prefs-${destination}`, {
        kind: 'focus-settings',
        settings: { sound: destination !== 'mini', destination, ...(destination === 'mini' ? { timing: { focusMinutes: 45, shortBreakMinutes: 7, longBreakMinutes: 17, rounds: 3 } } : {}) },
      });
      if (destination === 'fullscreen') {
        state = change(state, 'save-p', { kind: 'save-preset', preset: presetsFixture[0]!, replace: false });
        state = change(state, 'pin-p', { kind: 'pin-preset', id: 'p-1' });
      }
      const prepared = prepareProfileBackup(state, exportWhen);
      expect(prepared).not.toBeNull();
      const restored = inspectProfileBackup(new TextEncoder().encode(prepared!.text));
      expect(restored.kind).toBe('validated');
      if (restored.kind === 'validated') {
        expect(restored.profile.settings).toEqual({ sound: destination !== 'mini', destination, ...(destination === 'mini' ? { timing: { focusMinutes: 45, shortBreakMinutes: 7, longBreakMinutes: 17, rounds: 3 } } : {}) });
        if (destination === 'fullscreen') {
          expect(restored.profile.presets).toEqual({ items: [presetsFixture[0]], pins: ['p-1'] });
        } else {
          expect(restored.profile.presets).toEqual({ items: [], pins: [] });
        }
      }
    }
  });

  it('round-trips pending draft and frozen batch while stripping and rebinding generation', () => {
    let state = change(initialProfile('device-a')!, 's1', start1);
    state = change(state, 'f1', finish1);
    state = change(state, 'keep-1', {
      kind: 'keep-review',
      id: start1.id,
      draft: {
        view: 'grouped',
        excluded: [],
        edits: {
          'grouped:1': {
            subject: 'Maths Draft',
            topic: 'Linear',
            minutes: '25',
            studyDate: '2026-12-19',
            confidence: '4',
          },
        },
      },
    });

    state = change(state, 's2', start2);
    state = change(state, 'f2', finish2);
    state = change(state, 'prep-2', {
      kind: 'prepare-review',
      id: start2.id,
      view: 'grouped',
      excluded: [],
      entries: [batchEntry2],
    });

    const prepared = prepareProfileBackup(state, exportWhen);
    expect(prepared).not.toBeNull();
    const parsed = JSON.parse(prepared!.text);
    expect(parsed.focus.pendingReviews).toHaveLength(2);
    expect(parsed.focus.pendingReviews[0].draft).toBeDefined();
    expect(parsed.focus.pendingReviews[1].batch).not.toHaveProperty('generation');

    const restored = inspectProfileBackup(new TextEncoder().encode(prepared!.text));
    expect(restored.kind).toBe('validated');
    if (restored.kind === 'validated') {
      expect(restored.profile.focus.pending).toHaveLength(2);
      expect(restored.profile.focus.pending[0]!.draft).toEqual(state.focus.pending[0]!.draft);
      expect(restored.profile.focus.pending[1]!.batch).toEqual({
        view: 'grouped',
        excluded: [],
        entries: [batchEntry2],
        generation: generationFor({ profile: 'portable', epoch: 0, revision: 0 }),
      });

      const confirmed = change(restored.profile, 'confirm-restored', {
        kind: 'confirm-review',
        id: start2.id,
        confirm: true,
      });
      expect(confirmed.data.sessions).toEqual([batchEntry2]);
    }
  });

  it('expires internal stamp, receipts, and source generation on export and restore', () => {
    let state = change(initialProfile('secret-device-id')!, 's1', { kind: 'add-session', session: session1 });
    state = change(state, 'reset-1', { kind: 'reset', confirmation: 'clear-entire-profile' });
    state = change(state, 's2', { kind: 'add-session', session: session2 });

    const prepared = prepareProfileBackup(state, exportWhen);
    expect(prepared).not.toBeNull();
    const parsed = JSON.parse(prepared!.text);
    expect(parsed).not.toHaveProperty('stamp');
    expect(parsed).not.toHaveProperty('receipts');
    expect(parsed).not.toHaveProperty('version');
    expect(prepared!.text).not.toContain('secret-device-id');

    const restored = inspectProfileBackup(new TextEncoder().encode(prepared!.text));
    expect(restored.kind).toBe('validated');
    if (restored.kind === 'validated') {
      expect(restored.profile.stamp).toEqual({ profile: 'portable', epoch: 0, revision: 0 });
      expect(restored.profile.receipts).toEqual([]);
      expect(restored.appVersion).toBe(appVersion);
      expect(restored.exportedAt).toBe(exportWhen.toISOString());
    }
  });

  it('handles formatVersion, focus.schemaVersion, data.schemaVersion, and appVersion checks', () => {
    expect(inspectProfileBackup(encodeJson(makeEnvelope({ formatVersion: 2 })))).toEqual({ kind: 'newer-version' });
    expect(inspectProfileBackup(encodeJson(makeEnvelope({ formatVersion: 0 })))).toEqual({ kind: 'unsupported-version' });
    for (const badVersion of [-1, 1.5, '1', null]) {
      expect(inspectProfileBackup(encodeJson(makeEnvelope({ formatVersion: badVersion }))))
        .toEqual({ kind: 'invalid-envelope' });
    }

    for (const badFocusVersion of [0, 2, '1', null]) {
      const env = makeEnvelope();
      (env.focus as Record<string, unknown>).schemaVersion = badFocusVersion;
      expect(inspectProfileBackup(encodeJson(env))).toEqual({ kind: 'invalid-envelope' });
    }

    const badDataVersion = makeEnvelope();
    (badDataVersion.data as Record<string, unknown>).schemaVersion = 2;
    expect(inspectProfileBackup(encodeJson(badDataVersion))).toEqual({ kind: 'invalid-profile' });

    const preRelease = makeEnvelope({ appVersion: '1.3.0-rc.1+build.42' });
    expect(inspectProfileBackup(encodeJson(preRelease)).kind).toBe('validated');

    for (const badAppVersion of ['', 'v1.3.0', '1.3', '1.3.0 ', '1'.repeat(101), 130]) {
      expect(inspectProfileBackup(encodeJson(makeEnvelope({ appVersion: badAppVersion }))))
        .toEqual({ kind: 'invalid-envelope' });
    }
  });

  it('rejects corrupt framing, envelope fields, settings, review batches, and profile data', () => {
    expect(inspectProfileBackup(new Uint8Array(MAX_TALLY_BACKUP_BYTES + 1))).toEqual({ kind: 'too-large' });
    expect(inspectProfileBackup(new Uint8Array([0xff, 0xfe]))).toEqual({ kind: 'invalid-encoding' });
    expect(inspectProfileBackup(new TextEncoder().encode('   \n\t  '))).toEqual({ kind: 'empty' });
    expect(inspectProfileBackup(new TextEncoder().encode('{broken'))).toEqual({ kind: 'invalid-json' });
    expect(inspectProfileBackup(encodeJson({ format: 'other', formatVersion: 1 }))).toEqual({ kind: 'not-tally' });
    expect(inspectProfileBackup(encodeJson([1, 2, 3]))).toEqual({ kind: 'not-tally' });

    // Missing required top-level field
    const missingAppVersion = makeEnvelope();
    delete missingAppVersion.appVersion;
    expect(inspectProfileBackup(encodeJson(missingAppVersion))).toEqual({ kind: 'invalid-envelope' });

    // Non-canonical or invalid exportedAt
    for (const badDate of ['not-a-date', '2026-12-19T12:34:56+00:00', 123456]) {
      expect(inspectProfileBackup(encodeJson(makeEnvelope({ exportedAt: badDate }))))
        .toEqual({ kind: 'invalid-envelope' });
    }

    // Corrupt focus container
    expect(inspectProfileBackup(encodeJson(makeEnvelope({ focus: { schemaVersion: 1, presets: [], pendingReviews: [], settings: null, run: null } }))))
      .toEqual({ kind: 'invalid-envelope' });
    expect(inspectProfileBackup(encodeJson(makeEnvelope({ focus: { schemaVersion: 1, presets: {}, pendingReviews: [], settings: null } }))))
      .toEqual({ kind: 'invalid-envelope' });

    // Corrupt focus.settings
    for (const badSettings of [[], 'bad', { preferences: null }, { preferences: null, pins: [], extra: 1 }]) {
      const env = makeEnvelope();
      (env.focus as Record<string, unknown>).settings = badSettings;
      expect(inspectProfileBackup(encodeJson(env))).toEqual({ kind: 'invalid-settings' });
    }

    // Corrupt preferences inside focus.settings
    for (const badPrefs of [
      { sound: 'yes', destination: 'focus' },
      { sound: true, destination: 'popup' },
      { sound: true },
      { sound: true, destination: 'focus', extra: true },
    ]) {
      const env = makeEnvelope();
      (env.focus as Record<string, unknown>).settings = { preferences: badPrefs, pins: [] };
      expect(inspectProfileBackup(encodeJson(env))).toEqual({ kind: 'invalid-profile' });
    }

    // Corrupt review batch (missing fields or leaked generation)
    const finished = change(change(initialProfile('device-a')!, 's1', start1), 'f1', finish1);
    const pendingItem = finished.focus.pending[0]!;
    for (const badBatch of [
      null,
      [],
      { view: 'grouped', excluded: [] },
      { view: 'grouped', excluded: [], entries: [batchEntry1], generation: '["device-a",0]' },
    ]) {
      const env = makeEnvelope();
      (env.focus as Record<string, unknown>).pendingReviews = [{ ...pendingItem, batch: badBatch }];
      expect(inspectProfileBackup(encodeJson(env))).toEqual({ kind: 'invalid-review' });
    }

    // Both draft and batch on the same pending review
    const bothDraftAndBatch = makeEnvelope();
    (bothDraftAndBatch.focus as Record<string, unknown>).pendingReviews = [{
      ...pendingItem,
      draft: { view: 'grouped', excluded: [], edits: {} },
      batch: { view: 'grouped', excluded: [], entries: [batchEntry1] },
    }];
    expect(inspectProfileBackup(encodeJson(bothDraftAndBatch))).toEqual({ kind: 'invalid-profile' });

    // Corrupt data fields
    const badData = makeEnvelope();
    (badData.data as Record<string, unknown>).goalMinutes = -5;
    expect(inspectProfileBackup(encodeJson(badData))).toEqual({ kind: 'invalid-profile' });
  });

  it('rejects duplicate IDs across sessions, exams, presets, pins, and pending reviews', () => {
    // Duplicate session IDs (exact)
    const dupSessions = makeEnvelope();
    (dupSessions.data as Record<string, unknown>).sessions = [session1, session1];
    expect(inspectProfileBackup(encodeJson(dupSessions))).toEqual({ kind: 'invalid-profile' });
    expect(inspectProfileBackup(encodeJson({ ...dupSessions, stamp: 'injected' }))).toEqual({ kind: 'invalid-envelope' });

    // Duplicate exam IDs
    const dupExams = makeEnvelope();
    (dupExams.data as Record<string, unknown>).exams = [
      { id: 'ex-1', name: 'Midterm', subject: 'Maths', examDate: '2026-12-25' },
      { id: 'ex-1', name: 'Final', subject: 'Maths', examDate: '2026-12-30' },
    ];
    expect(inspectProfileBackup(encodeJson(dupExams))).toEqual({ kind: 'invalid-profile' });

    // Duplicate preset IDs
    const dupPresets = makeEnvelope();
    (dupPresets.focus as Record<string, unknown>).presets = [presetsFixture[0], presetsFixture[0]];
    expect(inspectProfileBackup(encodeJson(dupPresets))).toEqual({ kind: 'invalid-profile' });

    // Dangling pin or >3 pins
    const danglingPin = makeEnvelope();
    (danglingPin.focus as Record<string, unknown>).presets = [presetsFixture[0]];
    (danglingPin.focus as Record<string, unknown>).settings = { preferences: null, pins: ['missing-id'] };
    expect(inspectProfileBackup(encodeJson(danglingPin))).toEqual({ kind: 'invalid-profile' });

    const tooManyPins = makeEnvelope();
    (tooManyPins.focus as Record<string, unknown>).presets = presetsFixture;
    (tooManyPins.focus as Record<string, unknown>).settings = { preferences: null, pins: ['p-1', 'p-2', 'p-3', 'p-4'] };
    expect(inspectProfileBackup(encodeJson(tooManyPins))).toEqual({ kind: 'invalid-profile' });

    // Duplicate pending review runId
    const finished = change(change(initialProfile('device-a')!, 's1', start1), 'f1', finish1);
    const pendingItem = finished.focus.pending[0]!;
    const dupPending = makeEnvelope();
    (dupPending.focus as Record<string, unknown>).pendingReviews = [pendingItem, pendingItem];
    expect(inspectProfileBackup(encodeJson(dupPending))).toEqual({ kind: 'invalid-profile' });

    // Batch entry ID colliding with existing session ID (case-insensitive)
    const batchCollidesSession = makeEnvelope();
    (batchCollidesSession.focus as Record<string, unknown>).pendingReviews = [{
      ...pendingItem,
      batch: { view: 'grouped', excluded: [], entries: [{ ...batchEntry1, id: session1.id.toUpperCase() }] },
    }];
    expect(inspectProfileBackup(encodeJson(batchCollidesSession))).toEqual({ kind: 'invalid-profile' });

    // Batch entry ID colliding with another frozen batch entry ID
    const finished2 = change(change(finished, 's2', start2), 'f2', finish2);
    const batchCollidesBatch = makeEnvelope();
    (batchCollidesBatch.focus as Record<string, unknown>).pendingReviews = [
      { ...finished2.focus.pending[0]!, batch: { view: 'grouped', excluded: [], entries: [batchEntry1] } },
      { ...finished2.focus.pending[1]!, batch: { view: 'grouped', excluded: [], entries: [{ ...batchEntry2, id: batchEntry1.id }] } },
    ];
    expect(inspectProfileBackup(encodeJson(batchCollidesBatch))).toEqual({ kind: 'invalid-profile' });
  });
});
