import { describe, expect, it } from 'vitest';
import { evaluateRestorePreviewFreshness, type FreshRestoreObservations, type VerifiedRestorePreview } from './backupRestoreFreshness';

const verified = <T>(value: T) => ({ kind: 'verified', value }) as const;
const present = (stamp: string) => ({ kind: 'present', stamp }) as const;
const absent = { kind: 'absent' } as const;

const preview: VerifiedRestorePreview = {
  intent: { requestId: 'synthetic-request-1', sourceStamp: 'synthetic-source-a' },
  primary: absent,
  focus: present('synthetic-focus-1'),
  recovery: present('synthetic-recovery-1'),
  idleTimerStamp: 'synthetic-idle-1',
};

const observed: FreshRestoreObservations = {
  reset: verified('none'),
  operation: verified('none'),
  timer: verified({ mode: 'idle', stamp: preview.idleTimerStamp }),
  intent: verified(preview.intent),
  primary: verified(preview.primary),
  focus: verified(preview.focus),
  recovery: verified(preview.recovery),
};

const check = (changes: Partial<FreshRestoreObservations> = {}, candidate = preview) =>
  evaluateRestorePreviewFreshness(candidate, { ...observed, ...changes });

describe('restore preview freshness', () => {
  it('only matches a candidate when all observations agree, including verified primary absence', () => {
    expect(check()).toEqual({ kind: 'matching-candidate' });
    expect(check({ primary: verified(present('synthetic-primary')) }, { ...preview, primary: present('synthetic-primary') }))
      .toEqual({ kind: 'matching-candidate' });
  });

  it('rejects a different intended source even within the same request', () => {
    expect(check({ intent: verified({ ...preview.intent, sourceStamp: 'synthetic-source-b' }) }))
      .toEqual({ kind: 'blocked', reason: 'source-changed' });
  });

  it('rejects the old request even when the same file and state were selected again', () => {
    expect(check({ intent: verified({ ...preview.intent, requestId: 'synthetic-request-2' }) }))
      .toEqual({ kind: 'blocked', reason: 'request-superseded' });
  });

  it('distinguishes verified absence from a present stamp, even an empty string', () => {
    expect(check({ primary: verified(present('')) })).toEqual({ kind: 'blocked', reason: 'primary-changed' });
    expect(check({}, { ...preview, primary: present('') })).toEqual({ kind: 'blocked', reason: 'primary-changed' });
    expect(check({ primary: { kind: 'unavailable' } }))
      .toEqual({ kind: 'blocked', reason: 'evidence-unavailable', evidence: 'primary' });
  });

  it('rejects independent changes to stored rows, Focus, idle timer and recovery', () => {
    expect(check({ primary: verified(present('changed')) })).toMatchObject({ reason: 'primary-changed' });
    expect(check({ focus: verified(present('changed')) })).toMatchObject({ reason: 'focus-changed' });
    expect(check({ timer: verified({ mode: 'idle', stamp: 'changed' }) })).toMatchObject({ reason: 'timer-changed' });
    expect(check({ recovery: verified(absent) })).toMatchObject({ reason: 'recovery-changed' });
    expect(check({ recovery: verified(present('changed')) })).toMatchObject({ reason: 'recovery-changed' });
  });

  it.each(['running', 'paused'] as const)('prioritizes a %s timer over stale request or changed state', (mode) => {
    expect(check({
      timer: verified({ mode }),
      intent: verified({ ...preview.intent, requestId: 'superseded' }),
      primary: { kind: 'unavailable' },
    })).toEqual({ kind: 'blocked', reason: 'timer-in-use' });
  });

  it.each(['import', 'undo'] as const)('blocks pending %s before timer checks but after reset', (operation) => {
    const changes = { operation: verified(operation), timer: verified({ mode: 'paused' } as const) };
    expect(check(changes)).toEqual({ kind: 'blocked', reason: 'operation-pending' });
    expect(check({ ...changes, reset: verified('pending') })).toEqual({ kind: 'blocked', reason: 'reset-pending' });
  });

  it.each(['reset', 'operation', 'timer', 'intent', 'primary', 'focus', 'recovery'] as const)(
    'does not treat %s evidence that could not be verified as matching', (evidence) => {
      for (const kind of ['unavailable', 'ambiguous'] as const) {
        expect(check({ [evidence]: { kind } })).toEqual({
          kind: 'blocked', reason: `evidence-${kind}`, evidence,
        });
      }
    },
  );
});
