import { describe, expect, it, vi } from 'vitest';
import { peekFocusDatabase } from './focusDatabasePeek';
import { prepareLegacyCopy } from './legacyCopy';
import { createCopyCandidate } from './copyCandidate';
import { initialProfile } from './profileModel';

vi.mock('./focusDatabasePeek');
vi.mock('./copyCandidate');

function setup() {
  const profile = initialProfile('candidate')!;
  const raw = JSON.stringify(profile.data);
  const source = new Map([['tally.data', raw]]);
  const legacy = {
    getItem: vi.fn((key: string) => source.get(key) ?? null),
    setItem: vi.fn(),
    removeItem: vi.fn(),
    clear: vi.fn(),
  };
  function expectUntouched() {
    expect(source.get('tally.data')).toBe(raw);
    expect(legacy.setItem).not.toHaveBeenCalled();
    expect(legacy.removeItem).not.toHaveBeenCalled();
    expect(legacy.clear).not.toHaveBeenCalled();
  }
  type Database = ReturnType<typeof createCopyCandidate>;
  const read = vi.fn<Database['read']>().mockResolvedValue({ status: 'uninitialized' });
  const initialize = vi.fn<Database['initialize']>();
  vi.mocked(createCopyCandidate).mockReturnValue({ read, initialize, inspect: vi.fn(), seal: vi.fn() });
  vi.mocked(peekFocusDatabase).mockResolvedValue({ status: 'absent' });
  const copy = prepareLegacyCopy(undefined, legacy, () => 'candidate');
  return { copy, source, legacy, read, initialize, profile, expectUntouched };
}

describe('legacy copy with a reserved tally.focus key', () => {
  it.each(['', 'unknown'])('refuses preview for value %j even when the database is absent', async value => {
    const { copy, source, read, initialize, expectUntouched } = setup();
    source.set('tally.focus', value);
    expect(await copy.preview()).toEqual({ status: 'refused', reason: 'legacy-focus-unverified' });
    expect(read).not.toHaveBeenCalled();
    expect(initialize).not.toHaveBeenCalled();
    expectUntouched();
  });

  it('refuses preview when access to the key is denied', async () => {
    const { copy, legacy, source, initialize, expectUntouched } = setup();
    legacy.getItem.mockImplementation(key => {
      if (key === 'tally.focus') throw new DOMException('Denied', 'SecurityError');
      return source.get(key) ?? null;
    });
    expect(await copy.preview()).toEqual({ status: 'refused', reason: 'legacy-focus-unverified' });
    expect(initialize).not.toHaveBeenCalled();
    expectUntouched();
  });

  it('rechecks the key after the destination check and before initializing', async () => {
    const { copy, source, read, initialize, expectUntouched } = setup();
    expect(await copy.preview()).toMatchObject({ status: 'preview', id: 'candidate' });
    read.mockImplementationOnce(async () => {
      source.set('tally.focus', 'pending');
      return { status: 'uninitialized' };
    });
    expect(await copy.confirm('candidate', 'COPY')).toEqual({ status: 'refused', reason: 'source-unavailable' });
    expect(initialize).not.toHaveBeenCalled();
    expectUntouched();
  });

  it('refuses success if the key appears after initialization despite an exact readback', async () => {
    const { copy, source, read, initialize, profile, expectUntouched } = setup();
    expect(await copy.preview()).toMatchObject({ status: 'preview', id: 'candidate' });
    const committed = { status: 'committed' as const, value: profile };
    initialize.mockImplementationOnce(async () => {
      read.mockImplementationOnce(async () => {
        source.set('tally.focus', 'pending');
        return committed;
      });
      return committed;
    });
    expect(await copy.confirm('candidate', 'COPY')).toEqual({ status: 'refused', reason: 'source-changed-after-write' });
    expect(initialize).toHaveBeenCalledExactlyOnceWith('candidate', profile.data);
    expectUntouched();
  });
});
