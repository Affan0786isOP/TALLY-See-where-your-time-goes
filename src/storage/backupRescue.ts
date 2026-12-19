import { projectCurrentBackupPrimary } from '../domain/backupPrimary';
import { toDateKey } from '../domain/calendar';

const keys = { primary: 'tally.data', recovery: 'tally.recovery' } as const;
type Source = keyof typeof keys;
type Port = Pick<Storage, 'getItem'>;
type Access = () => Port;
type Available = { kind: 'available'; classification: 'unrestorable' | 'newer-version'; text: string };
type Observation = Available | { kind: 'unavailable' } | { kind: 'empty' } | { kind: 'not-needed' };
type Inspection = Record<Source, Observation>;
type Prepared =
  | { kind: 'ready'; filename: string; text: string; mime: 'text/plain;charset=utf-8' }
  | { kind: 'blocked'; reason: 'not-available' | 'source-changed' | 'invalid-date' };

const defaultAccess = () => window.localStorage;

function inspectOne(source: Source, access: Access): Observation {
  let text: string | null;
  try {
    text = access().getItem(keys[source]);
  } catch {
    return { kind: 'unavailable' };
  }
  if (text === null || !text.trim()) return { kind: 'empty' };

  try {
    const parsed: unknown = JSON.parse(text);
    const version = parsed && typeof parsed === 'object' && 'schemaVersion' in parsed ? parsed.schemaVersion : null;
    if (typeof version === 'number' && Number.isSafeInteger(version) && version > 1) {
      return { kind: 'available', classification: 'newer-version', text };
    }
    if (source === 'primary' && projectCurrentBackupPrimary(parsed).kind === 'current-primary-candidate') {
      return { kind: 'not-needed' };
    }
  } catch {
    // Keep exact readable raw text even when its structure cannot be interpreted.
  }
  return { kind: 'available', classification: 'unrestorable', text };
}

/** Read both keys independently, without invoking normal load/repair. */
export function inspectStudyRescue(access: Access = defaultAccess): Inspection {
  return { primary: inspectOne('primary', access), recovery: inspectOne('recovery', access) };
}

/** Compare the intended key's exact preview text before allowing safekeeping. */
export function prepareStudyRescueDownload(
  shown: Inspection, source: Source, when: Date, access: Access = defaultAccess,
): Prepared {
  const original = shown[source];
  if (original.kind !== 'available') return { kind: 'blocked', reason: 'not-available' };
  const checked = inspectOne(source, access);
  if (checked.kind !== 'available' || checked.text !== original.text || checked.classification !== original.classification) {
    return { kind: 'blocked', reason: 'source-changed' };
  }
  if (!Number.isFinite(when.getTime()) || when.getFullYear() < 1000 || when.getFullYear() > 9999) {
    return { kind: 'blocked', reason: 'invalid-date' };
  }
  const time = [when.getHours(), when.getMinutes(), when.getSeconds()].map((part) => String(part).padStart(2, '0')).join('');
  // Blob USVString conversion replaces loose UTF-16 surrogates with U+FFFD.
  return { kind: 'ready', filename: `tally-rescue-${source}-${toDateKey(when)}-${time}.txt`, text: checked.text, mime: 'text/plain;charset=utf-8' };
}
