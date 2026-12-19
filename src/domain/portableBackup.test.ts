import { describe, expect, test } from 'vitest';
import { inspectPortableBackup, preparePortableBackup, type PortableBackupObservation } from './portableBackup';

const now = new Date(2026, 11, 19, 10, 30, 45);
const anchor = { profile: 'fictional-local-profile', revision: 'fictional-revision' };
const id = (n: number) => `00000000-0000-4000-8000-${n.toString(16).padStart(12, '0')}`;
const row = { id: id(1), studyDate: '2026-12-18', createdAt: 40, subject: 'भौतिक विज्ञान', topic: 'e\u0301 🧪', minutes: 30, confidence: 4 };
const primary = {
  schemaVersion: 1, sessions: [row, { ...row, id: id(2), internal: 'strip' }],
  exams: [{ id: id(3), name: 'Exam', subject: '', examDate: '2026-12-01' }],
  goalMinutes: 600, theme: 'dark', timer: { state: 'do not export' },
  activeUndo: { id: 'private internal id' }, lastBackupStartedAt: 345,
};
const focus = { schemaVersion: 1, settings: null, pendingReviews: [], presets: [] };

const ready = (): PortableBackupObservation => ({
  source: { kind: 'atomic-authoritative', anchor },
  gate: 'settled', timer: 'paused',
  primary: { anchor, witness: 'study-witness', value: primary },
  focus: { anchor, witness: 'focus-witness', value: focus },
});

const exportBoth = (a: PortableBackupObservation, b = a) => preparePortableBackup(a, b, now, '1.2.1');

describe('whole portable JSON candidate with known-empty Focus', () => {
  test('exports selected fields, original IDs/order and UTF-8, with no source details', () => {
    const draft = exportBoth(ready());
    expect(draft).toMatchObject({ kind: 'ready', filename: 'tally-backup-2026-12-19-103045.json', excludedTimer: 'paused' });
    if (draft.kind !== 'ready') throw Error('Expected fixture to qualify');
    const reopened = inspectPortableBackup(new TextEncoder().encode(draft.text));
    expect(reopened).toMatchObject({
      kind: 'empty-focus-candidate', envelope: { appVersion: '1.2.1', exportedAt: now.toISOString(),
        format: 'tally-backup', formatVersion: 1, focus, data: {
          schemaVersion: 1, sessions: [row, { ...row, id: id(2) }], exams: primary.exams,
          goalMinutes: 600, theme: 'dark',
        },
      },
    });
    for (const excluded of ['witness', 'fictional-local-profile', 'private internal id', 'lastBackupStartedAt', 'do not export', '"internal"']) {
      expect(draft.text).not.toContain(excluded);
    }
  });

  test.each([
    { patch: { source: { kind: 'independent-reads' } }, reason: 'independent-reads' },
    { patch: { gate: 'pending' }, reason: 'pending' },
    { patch: { focus: undefined }, reason: 'unverified' },
    { patch: { timer: 'unknown' }, reason: 'unverified' },
    { patch: { focus: { anchor: { ...anchor, profile: 'different-profile' }, witness: 'bound-elsewhere', value: focus } }, reason: 'unverified' },
  ] as const)('refuses $reason before deriving portable content', ({ patch, reason }) => {
    expect(exportBoth({ ...ready(), ...patch })).toEqual({ kind: 'blocked', reason });
  });

  test('does not replace a changed selected immutable snapshot or reuse another request', () => {
    const observed = ready();
    const before: PortableBackupObservation = {
      ...observed, source: { kind: 'sealed-immutable', anchor, id: 'first', seal: 'sealed-a', selectedRequest: 'gesture-1' },
    };
    expect(exportBoth(before).kind).toBe('ready');
    if (before.source.kind !== 'sealed-immutable') throw Error('Expected fixture to be selected');
    for (const patch of [{ id: 'second' }, { seal: 'changed' }, { selectedRequest: 'gesture-2' }]) {
      expect(exportBoth(before, { ...before, source: { ...before.source, ...patch } }))
        .toEqual({ kind: 'blocked', reason: 'source-changed' });
    }
  });

  test('does not authorize a changed witness, timer, or allowed payload even at same revision', () => {
    const before = ready();
    for (const patch of [
      { timer: 'running' },
      { primary: { ...before.primary!, witness: 'change' } },
      { primary: { ...before.primary!, value: { ...primary, goalMinutes: 606 } } },
    ] as const) {
      expect(exportBoth(before, { ...before, ...patch })).toEqual({ kind: 'blocked', reason: 'payload-changed' });
    }
  });

  test('never converts unknown Focus or nonempty unreviewed nested data to an empty wire payload', () => {
    const before = ready();
    for (const value of [null, { schemaVersion: 1 }, { ...focus, presets: [{ name: 'future preset' }] },
      { ...focus, pendingReviews: [{ draftId: 'private' }] }, { ...focus, settings: {} }, { ...focus, timer: {} }]) {
      expect(exportBoth({ ...before, focus: { ...before.focus!, value } })).toEqual({ kind: 'blocked', reason: 'unsupported-focus' });
    }
  });

  test('does not project away an operation or compatibility floor, duplicate IDs, or daily overage', () => {
    const before = ready();
    for (const patch of [{ minWriter: '2.0' }, { pendingImport: {} }, { pendingUndo: null }, { resetPending: undefined },
      { sessions: [row, row] }, { sessions: [{ ...row, minutes: 1440 }, { ...row, id: id(2) }] }]) {
      expect(exportBoth({ ...before, primary: { ...before.primary!, value: { ...primary, ...patch } } }))
        .toEqual({ kind: 'blocked', reason: 'invalid-primary' });
    }
  });

  test('refuses invalid metadata and over-limit UTF-8, independently of JavaScript character count', () => {
    const before = ready();
    expect(preparePortableBackup(before, before, new Date(NaN), '1.2.1')).toEqual({ kind: 'blocked', reason: 'invalid-metadata' });
    expect(preparePortableBackup(before, before, now, 'unstated')).toEqual({ kind: 'blocked', reason: 'invalid-metadata' });
    const sessions = Array.from({ length: 9000 }, (_, i) => ({
      ...row, id: id(i + 1), studyDate: `2026-12-${String(Math.floor(i / 1000) + 1).padStart(2, '0')}`,
      minutes: 1, topic: '🧪'.repeat(120),
    }));
    expect(exportBoth({ ...before, primary: { ...before.primary!, value: { ...primary, sessions } } }))
      .toEqual({ kind: 'blocked', reason: 'too-large' });
  });

  test('file inspection refuses malformed metadata, future versions, and the fictional fixture marker', () => {
    const current = { format: 'tally-backup', formatVersion: 1, appVersion: '1.2.1', exportedAt: now.toISOString(), data: primary, focus };
    const inspect = (delta: Record<string, unknown>) => inspectPortableBackup(new TextEncoder().encode(JSON.stringify({ ...current, ...delta })));
    expect(inspect({ formatVersion: 2 })).toEqual({ kind: 'blocked', reason: 'newer-version' });
    expect(inspect({ exportedAt: '2026-02-30T01:02:03.000Z' })).toEqual({ kind: 'blocked', reason: 'invalid-metadata' });
    expect(inspect({ focus: { qaFixture: 'known-empty' } })).toEqual({ kind: 'blocked', reason: 'unsupported-focus' });
  });
});
