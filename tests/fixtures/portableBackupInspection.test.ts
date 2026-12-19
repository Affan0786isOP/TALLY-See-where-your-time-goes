import { describe, expect, it } from 'vitest';
import { inspectFictionalBackupSource, type FictionalBackupObservation } from './portableBackupInspection';

const anchor = { profile: 'fixture-profile', revision: 'fixture-rev-4' } as const;
const atomic = {
  source: { kind: 'atomic-authoritative', anchor },
  settlement: 'committed',
  compatibility: 'supported',
  study: { state: 'verified-present', anchor, witness: 'study-4' },
  focus: { state: 'verified-empty', anchor, witness: 'focus-4' },
} as const satisfies FictionalBackupObservation;
const sealed = {
  ...atomic,
  source: {
    kind: 'sealed-immutable', anchor, snapshot: 'fixture-file-A', seal: 'fictional-seal-A',
    selection: { state: 'selected', request: 'fixture-request-1', snapshot: 'fixture-file-A', seal: 'fictional-seal-A' },
  },
} as const satisfies FictionalBackupObservation;
const stop = (reason: string) => ({ kind: 'blocked', reason });
const inspectOnly = { kind: 'matches-for-inspection' };

describe('QA-only read evidence for a complete portable backup', () => {
  it('returns inspection only when independent objects attest the same committed atomic revision and positively empty Focus', () => {
    expect(inspectFictionalBackupSource(atomic, structuredClone(atomic))).toEqual(inspectOnly);
  });

  it('returns inspection only for the same explicitly selected immutable snapshot and seal', () => {
    const present = { ...sealed, focus: { ...sealed.focus, state: 'verified-present' as const } };
    expect(inspectFictionalBackupSource(present, structuredClone(present))).toEqual(inspectOnly);
  });

  it('accepts explicit verified empty study and Focus without inventing records', () => {
    const empty = { ...sealed, study: { ...sealed.study, state: 'verified-empty' as const } };
    expect(inspectFictionalBackupSource(empty, structuredClone(empty))).toEqual(inspectOnly);
  });

  it.each(['missing', 'unknown', 'partial', 'unsupported', 'unconfirmed'] as const)(
    '%s is not verified empty for either Study or Focus',
    state => {
      for (const slice of ['study', 'focus'] as const) {
        const uncertain = { ...atomic, [slice]: { state } };
        expect(inspectFictionalBackupSource(atomic, uncertain)).toEqual(stop(state));
        expect(inspectFictionalBackupSource(uncertain, atomic)).toEqual(stop(state));
      }
    },
  );

  it.each(['pending', 'unconfirmed', 'unknown'] as const)('refuses %s source settlement', settlement => {
    expect(inspectFictionalBackupSource(atomic, { ...atomic, settlement })).toEqual(stop(settlement));
  });

  it.each(['unsupported', 'unknown'] as const)('refuses %s source compatibility', compatibility => {
    expect(inspectFictionalBackupSource(sealed, { ...sealed, compatibility })).toEqual(stop(compatibility));
  });

  it('refuses independent reads even with identical generation/revision and evidence tokens', () => {
    const independent = { ...atomic, source: { kind: 'independent-reads' as const, anchor } };
    expect(inspectFictionalBackupSource(independent, independent)).toEqual(stop('independent-reads'));
    expect(inspectFictionalBackupSource(atomic, independent)).toEqual(stop('independent-reads'));
  });

  it.each([{ ...anchor, revision: 'fixture-rev-5' }, { ...anchor, profile: 'other-fixture' }])(
    'refuses evidence mixed within the same claimed source: %o',
    other => {
      for (const slice of ['study', 'focus'] as const) {
        expect(inspectFictionalBackupSource(atomic, { ...atomic, [slice]: { ...atomic[slice], anchor: other } }))
          .toEqual(stop('mixed-evidence'));
      }
    },
  );

  it.each([{ ...anchor, revision: 'fixture-rev-5' }, { ...anchor, profile: 'other-fixture' }])(
    'refuses if the complete atomic revision or profile changes after inspection: %o',
    other => {
      expect(inspectFictionalBackupSource(atomic, {
        ...atomic,
        source: { ...atomic.source, anchor: other },
        study: { ...atomic.study, anchor: other },
        focus: { ...atomic.focus, anchor: other },
      })).toEqual(stop('source-changed'));
    },
  );

  it('does not switch between an atomic revision and a sealed snapshot, even with matching anchors', () => {
    expect(inspectFictionalBackupSource(atomic, sealed)).toEqual(stop('source-changed'));
    expect(inspectFictionalBackupSource(sealed, atomic)).toEqual(stop('source-changed'));
  });

  it('refuses changed witness or a present/empty flip even when the source tokens are unchanged', () => {
    expect(inspectFictionalBackupSource(atomic, { ...atomic, study: { ...atomic.study, witness: 'different' } }))
      .toEqual(stop('evidence-changed'));
    expect(inspectFictionalBackupSource(atomic, { ...atomic, focus: { ...atomic.focus, state: 'verified-present' } }))
      .toEqual(stop('evidence-changed'));
  });

  it.each(['unselected', 'unknown'] as const)('does not treat %s sealed evidence as explicit selection', state => {
    expect(inspectFictionalBackupSource(sealed, { ...sealed, source: { ...sealed.source, selection: { state } } }))
      .toEqual(stop('selection-required'));
  });

  it.each([{ request: 'other-request' }, { seal: 'changed-seal' }, { snapshot: 'other-file' }])(
    'refuses the changed selection or file even with the same profile and revision: %o',
    changed => {
      const selection = { ...sealed.source.selection, ...changed };
      const mismatch = { ...sealed, source: { ...sealed.source, selection } };
      expect(inspectFictionalBackupSource(sealed, mismatch)).toEqual(stop('selection-changed'));
      const coherentButDifferent = {
        ...mismatch, source: { ...mismatch.source, snapshot: selection.snapshot, seal: selection.seal },
      };
      expect(inspectFictionalBackupSource(sealed, coherentButDifferent)).toEqual(stop('selection-changed'));
    },
  );
});
