import { describe, expect, test, vi } from 'vitest';
import { inspectStudyRescue, prepareStudyRescueDownload } from './backupRescue';

const blank = JSON.stringify({ schemaVersion: 1, sessions: [], goalMinutes: 600, theme: 'system' });
const when = new Date(2026, 11, 19, 10, 30, 45);

function read(primary: string | null, recovery: string | null) {
  return { getItem: vi.fn((key: string) => key === 'tally.data' ? primary : recovery) };
}

describe('read-only study rescue safekeeping', () => {
  test('offers both independent raw values, labels newer versions, and preserves text', () => {
    const broken = '  { study "विज्ञान" \r\n';
    const advanced = '{"schemaVersion": 9, "subject":"Imaginary"}';
    const io = read(advanced, broken);
    const access = () => io;
    const shown = inspectStudyRescue(access);
    expect(shown).toEqual({
      primary: { kind: 'available', classification: 'newer-version', text: advanced },
      recovery: { kind: 'available', classification: 'unrestorable', text: broken },
    });
    expect(prepareStudyRescueDownload(shown, 'recovery', when, access)).toEqual({
      kind: 'ready', filename: 'tally-rescue-recovery-2026-12-19-103045.txt',
      mime: 'text/plain;charset=utf-8', text: broken,
    });
    expect(io.getItem.mock.calls).toEqual([['tally.data'], ['tally.recovery'], ['tally.recovery']]);
  });

  test('distinguishes a validated normal primary, empty whitespace, and inaccessible source', () => {
    const access = () => ({ getItem: (key: string) => {
      if (key === 'tally.data') throw Error('denied');
      return ' \n\t';
    } });
    expect(inspectStudyRescue(access)).toEqual({ primary: { kind: 'unavailable' }, recovery: { kind: 'empty' } });
    expect(inspectStudyRescue(() => read(blank, null))).toEqual({ primary: { kind: 'not-needed' }, recovery: { kind: 'empty' } });
    expect(inspectStudyRescue(() => ({ getItem: (key) => {
      if (key === 'tally.data') throw Error('denied');
      return 'readable recovery';
    } })).recovery).toMatchObject({ kind: 'available', text: 'readable recovery' });
  });

  test('fails closed on changed, missing, failed, or initially unoffered read', () => {
    const shown = inspectStudyRescue(() => read('damaged', 'previous'));
    for (const access of [() => read(null, 'previous'), () => read('damaged ', 'previous'), () => { throw Error('denied'); }]) {
      expect(prepareStudyRescueDownload(shown, 'primary', when, access)).toEqual({ kind: 'blocked', reason: 'source-changed' });
    }
    const empty = inspectStudyRescue(() => read(null, null));
    expect(prepareStudyRescueDownload(empty, 'primary', when, () => read('another value', null)))
      .toEqual({ kind: 'blocked', reason: 'not-available' });
  });

  test('requires a valid local filename timestamp', () => {
    const access = () => read('bad', null);
    const shown = inspectStudyRescue(access);
    expect(prepareStudyRescueDownload(shown, 'primary', new Date(NaN), access))
      .toEqual({ kind: 'blocked', reason: 'invalid-date' });
  });
});
