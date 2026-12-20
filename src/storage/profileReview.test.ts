import { describe, expect, it } from 'vitest';
import type { Session } from '../domain/session';
import { initialProfile, isProfileState, planProfileMutation, type ProfileCommand, type ProfileState } from './profileModel';

const begin = Date.UTC(2026, 11, 19, 10);
const start1: ProfileCommand = {
  kind: 'start-focus', id: 'run-1', epochMs: begin, config: { mode: 'countdown', minutes: 25 },
  subject: 'Maths', topic: 'Algebra',
};
const finish1: ProfileCommand = {
  kind: 'advance-focus', id: start1.id, revision: 0, action: { type: 'tick' },
  reading: { kind: 'recovery', epochMs: begin + 33 * 60_000 },
};
const start2: ProfileCommand = {
  kind: 'start-focus', id: 'run-2', epochMs: begin + 60 * 60_000, config: { mode: 'countdown', minutes: 25 },
  subject: 'Science', topic: 'Physics',
};
const finish2: ProfileCommand = {
  kind: 'advance-focus', id: start2.id, revision: 0, action: { type: 'tick' },
  reading: { kind: 'recovery', epochMs: begin + 93 * 60_000 },
};

const entry1: Session = {
  id: 'e145ee37-881d-4263-93f9-2af31ce54c87',
  studyDate: '2026-12-19',
  createdAt: begin + 33 * 60_000,
  subject: 'Maths',
  topic: 'Algebra',
  minutes: 25,
  confidence: 4,
};

it('reserves IDs, rechecks daily capacity and releases only the batch on explicit reopening', () => {
  const finished = change(change(initialProfile('fictional')!, 'start', start1), 'end', finish1);
  const prepared = change(finished, 'freeze', {
    kind: 'prepare-review', id: start1.id, view: 'separate', excluded: [], entries: [entry1],
  });
  const batch = prepared.focus.pending[0]!.batch!;
  const altered = structuredClone(prepared);
  altered.focus.pending[0]!.batch!.generation = 'different';
  expect(isProfileState(altered)).toBe(false);
  expect(planProfileMutation(prepared, { expected: prepared.stamp, token: 'manual',
    command: { kind: 'add-session', session: { ...entry1, id: entry1.id.toUpperCase() } } }).kind).toBe('blocked');
  const full = change(prepared, 'other', { kind: 'add-session', session: {
    ...entry1, id: '31c1eff8-012d-4300-b38d-3c335f594b7c', minutes: 1440,
  } });
  expect(planProfileMutation(full, { expected: full.stamp, token: 'save',
    command: { kind: 'confirm-review', id: start1.id, confirm: true } }).kind).toBe('blocked');
  expect(full.focus.pending[0]!.batch).toEqual(batch);
  const edited = change(full, 'edit', { kind: 'reopen-review', id: start1.id });
  expect(edited.focus).toEqual(finished.focus);
  expect(edited.data).toEqual(full.data);
});

function change(state: ProfileState, token: string, command: ProfileCommand) {
  const result = planProfileMutation(state, { token, expected: state.stamp, command });
  if (result.kind !== 'put') throw new Error(result.reason);
  expect(isProfileState(result.next)).toBe(true);
  return result.next;
}

describe('profile review commands', () => {
  it('freezes a validated batch without automatic credit and confirms atomically for matching pending only', () => {
    const first = change(change(initialProfile('fictional')!, 'start-1', start1), 'finish-1', finish1);
    expect(first.data.sessions).toEqual([]);

    const both = change(change(first, 'start-2', start2), 'finish-2', finish2);
    expect(both.data.sessions).toEqual([]);
    expect(both.focus.pending.map(item => item.review.runId)).toEqual(['run-1', 'run-2']);

    const prepared = change(both, 'prep-1', {
      kind: 'prepare-review', id: 'run-1', view: 'grouped', excluded: [], entries: [entry1],
    });
    expect(prepared.data.sessions).toEqual([]);
    expect(prepared.focus.pending[0]).toMatchObject({
      review: { runId: 'run-1' },
      batch: { entries: [entry1] },
    });
    expect(isProfileState(JSON.parse(JSON.stringify(prepared)))).toBe(true);

    const confirmed = change(prepared, 'confirm-1', {
      kind: 'confirm-review', id: 'run-1', confirm: true,
    });
    expect(confirmed.data.sessions).toEqual([entry1]);
    expect(confirmed.focus.pending.map(item => item.review.runId)).toEqual(['run-2']);
    expect(isProfileState(JSON.parse(JSON.stringify(confirmed)))).toBe(true);
  });

  it('enforces exactly-once confirmation and rejects stale stamps or duplicate tokens', () => {
    const finished = change(change(initialProfile('fictional')!, 'start-1', start1), 'finish-1', finish1);
    const prepared = change(finished, 'prep-1', {
      kind: 'prepare-review', id: 'run-1', view: 'grouped', excluded: [], entries: [entry1],
    });
    const confirmed = change(prepared, 'confirm-1', {
      kind: 'confirm-review', id: 'run-1', confirm: true,
    });

    expect(planProfileMutation(prepared, {
      token: 'prep-1', expected: prepared.stamp,
      command: { kind: 'prepare-review', id: 'run-1', view: 'grouped', excluded: [], entries: [entry1] },
    })).toEqual({ kind: 'blocked', reason: 'duplicate-token' });

    expect(planProfileMutation(prepared, {
      token: 'prep-stale', expected: finished.stamp,
      command: { kind: 'prepare-review', id: 'run-1', view: 'grouped', excluded: [], entries: [entry1] },
    })).toEqual({ kind: 'blocked', reason: 'stale' });

    expect(planProfileMutation(confirmed, {
      token: 'confirm-1', expected: confirmed.stamp,
      command: { kind: 'confirm-review', id: 'run-1', confirm: true },
    })).toEqual({ kind: 'blocked', reason: 'duplicate-token' });

    expect(planProfileMutation(confirmed, {
      token: 'confirm-stale', expected: prepared.stamp,
      command: { kind: 'confirm-review', id: 'run-1', confirm: true },
    })).toEqual({ kind: 'blocked', reason: 'stale' });

    expect(planProfileMutation(confirmed, {
      token: 'confirm-again', expected: confirmed.stamp,
      command: { kind: 'confirm-review', id: 'run-1', confirm: true },
    })).toEqual({ kind: 'blocked', reason: 'invalid-command' });
  });

  it('refuses prepare-review when over cap, duplicate, missing, empty, sole round excluded, or confidence invalid', () => {
    const finished = change(change(initialProfile('fictional')!, 'start-1', start1), 'finish-1', finish1);

    const nearCap = change(finished, 'near-cap', {
      kind: 'add-session',
      session: {
        id: 'f245ee37-881d-4263-93f9-2af31ce54c88',
        studyDate: '2026-12-19',
        createdAt: begin,
        subject: 'History',
        minutes: 1420,
        confidence: 3,
      },
    });
    expect(planProfileMutation(nearCap, {
      token: 'prep-cap', expected: nearCap.stamp,
      command: { kind: 'prepare-review', id: 'run-1', view: 'grouped', excluded: [], entries: [entry1] },
    })).toEqual({ kind: 'blocked', reason: 'invalid-command' });

    const duplicate = change(finished, 'dup-id', { kind: 'add-session', session: entry1 });
    expect(planProfileMutation(duplicate, {
      token: 'prep-dup', expected: duplicate.stamp,
      command: { kind: 'prepare-review', id: 'run-1', view: 'grouped', excluded: [], entries: [entry1] },
    })).toEqual({ kind: 'blocked', reason: 'invalid-command' });

    expect(planProfileMutation(finished, {
      token: 'prep-missing', expected: finished.stamp,
      command: { kind: 'prepare-review', id: 'missing-run', view: 'grouped', excluded: [], entries: [entry1] },
    })).toEqual({ kind: 'blocked', reason: 'invalid-command' });

    expect(planProfileMutation(finished, {
      token: 'prep-empty', expected: finished.stamp,
      command: { kind: 'prepare-review', id: 'run-1', view: 'grouped', excluded: [], entries: [] },
    })).toEqual({ kind: 'blocked', reason: 'invalid-command' });

    expect(planProfileMutation(finished, {
      token: 'prep-excluded', expected: finished.stamp,
      command: { kind: 'prepare-review', id: 'run-1', view: 'grouped', excluded: [1], entries: [entry1] },
    })).toEqual({ kind: 'blocked', reason: 'invalid-command' });

    expect(planProfileMutation(finished, {
      token: 'prep-conf-low', expected: finished.stamp,
      command: { kind: 'prepare-review', id: 'run-1', view: 'grouped', excluded: [], entries: [{ ...entry1, confidence: 0 }] },
    })).toEqual({ kind: 'blocked', reason: 'invalid-command' });

    expect(planProfileMutation(finished, {
      token: 'prep-conf-high', expected: finished.stamp,
      command: { kind: 'prepare-review', id: 'run-1', view: 'grouped', excluded: [], entries: [{ ...entry1, confidence: 6 }] },
    })).toEqual({ kind: 'blocked', reason: 'invalid-command' });
  });
});

it('stores incomplete review fields without credit and rejects foreign round keys and invalid exclusions', () => {
  const finished = change(change(initialProfile('fictional')!, 'start', start1), 'end', finish1);
  const row = { subject: 'Draft', minutes: '', topic: '', confidence: '', studyDate: '' };
  const draft = { view: 'grouped' as const, excluded: [1], edits: { 'grouped:1': row } };
  const saved = change(finished, 'keep', { kind: 'keep-review', id: start1.id, draft });
  expect(saved.data.sessions).toEqual([]);
  expect(saved.focus.pending[0]?.draft).toEqual(draft);
  expect(isProfileState(JSON.parse(JSON.stringify(saved)))).toBe(true);
  for (const broken of [{ ...draft, excluded: [2] }, { ...draft, excluded: [1, 1] },
    { ...draft, edits: { 'grouped:99': row } }, { ...draft, edits: { 'grouped:1': { ...row, confidence: '7' } } }]) {
    expect(planProfileMutation(saved, { expected: saved.stamp, token: 'broken',
      command: { kind: 'keep-review', id: start1.id, draft: broken } }).kind).toBe('blocked');
  }
});
