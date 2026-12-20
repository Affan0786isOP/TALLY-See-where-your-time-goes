import { createExplicitStudyAuthorityCopy, type CopySource } from './explicitStudyAuthorityCopy';
import { SHARED_FOCUS_KEY } from './focusWriterGate';
import { peekFocusDatabase } from './focusDatabasePeek';
import { createCopyCandidate } from './copyCandidate';
import type { ProfileState } from './profileModel';

type LegacySource = Pick<Storage, 'getItem'>;

// This key is independent of the IndexedDB database with the same name.
// Even an empty or unreadable value could represent unfinished reset work.
export function legacyFocusKeyClear(legacy: LegacySource): boolean {
  try { return legacy.getItem(SHARED_FOCUS_KEY) === null; }
  catch { return false; }
}

/** A prepared copy is not an active profile. The destination remains isolated
 * until a separate explicit selection, even if the source changes mid-copy. */
export function prepareLegacyCopy(factory: IDBFactory | undefined, legacy: LegacySource, newId: () => string, resume?: ProfileState) {
  const destination = createCopyCandidate(factory, resume);
  let checkedRaw: string | undefined;
  function observe(): CopySource {
    const raw = legacy.getItem('tally.data');
    if (raw === null || !legacyFocusKeyClear(legacy)) return { kind: 'unavailable' };
    checkedRaw = raw;
    return { kind: 'read', raw, recovery: legacy.getItem('tally.recovery') === null ? 'absent' : 'present' };
  }

  const copy = createExplicitStudyAuthorityCopy(observe, destination, () => resume?.stamp.profile ?? newId());
  let checking = false;
  let cancelled = false;
  async function noLegacyFocus() {
    const peek = await peekFocusDatabase(factory);
    return (peek.status === 'absent' || peek.status === 'empty') && legacyFocusKeyClear(legacy);
  }
  const blocked = (reason: 'legacy-focus-unverified' | 'operation-in-progress' | 'focus-changed-after-write') =>
    ({ status: 'refused' as const, reason });

  return {
    cancel() {
      cancelled = true;
      copy.cancel();
    },
    async preview() {
      if (checking) return blocked('operation-in-progress');
      checking = true;
      cancelled = false;
      copy.cancel();
      try {
        if (!await noLegacyFocus()) return blocked('legacy-focus-unverified');
        const result = await copy.preview();
        if (result.status === 'preview' && resume && JSON.stringify(result.snapshot) !== JSON.stringify(resume.data)) {
          copy.cancel();
          return { status: 'refused' as const, reason: 'source-changed' as const };
        }
        if (cancelled) {
          copy.cancel();
          return { status: 'refused' as const, reason: 'preview-required' as const };
        }
        return result;
      } finally { checking = false; }
    },
    async confirm(id: string, consent: string) {
      if (checking) return blocked('operation-in-progress');
      checking = true;
      try {
        if (!await noLegacyFocus()) {
          copy.cancel();
          return blocked('legacy-focus-unverified');
        }
        const result = await copy.confirm(id, consent);
        if (result.status !== 'copied') return result;
        if (!await noLegacyFocus()) return blocked('focus-changed-after-write');
        const expected = checkedRaw;
        const sealed = await destination.seal(() => {
          const fresh = observe();
          return fresh.kind === 'read' && fresh.recovery === 'absent' && fresh.raw === expected;
        });
        if (sealed === 'uncertain') return { status: 'refused' as const, reason: 'seal-uncertain' as const };
        return sealed === 'verified' ? result : { status: 'refused' as const, reason: 'copy-unconfirmed' as const };
      } finally { checking = false; }
    },
  };
}
