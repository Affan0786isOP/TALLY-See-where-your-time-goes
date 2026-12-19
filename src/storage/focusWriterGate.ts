export const TALLY_WRITE_LOCK = 'tally.study-writes';
export const STUDY_DATA_KEY = 'tally.data';
export const SHARED_FOCUS_KEY = 'tally.focus';

type ReadPort = Pick<Storage, 'getItem'>;
type JsonObject = Record<string, unknown>;
type Compatible = { status: 'ok'; primaryRaw: string | null; focusRaw: string | null };
type Blocked = { status: 'newer-writer' | 'unreadable' | 'reset-pending' | 'uncoordinated' };
export type FocusWriterGate = Compatible | Blocked;

function parseRecord(raw: string): JsonObject | null {
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === 'object' && !Array.isArray(value) ? value as JsonObject : null;
  } catch {
    return null;
  }
}

function writerFloor(record: JsonObject, required = false): 'newer-writer' | 'unreadable' | null {
  if (!Object.hasOwn(record, 'minWriter')) return required ? 'unreadable' : null;
  const floor = record.minWriter;
  if (typeof floor !== 'string' || floor.trim() !== floor || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(floor)) return 'unreadable';
  const [major = NaN, minor = NaN] = floor.split('.').map(Number);
  if (!Number.isSafeInteger(major) || !Number.isSafeInteger(minor)) return 'unreadable';
  return major > 1 || (major === 1 && minor > 3) ? 'newer-writer' : null;
}

/**
 * Prototype fence for existing localStorage data and reserved legacy Focus entries.
 * Call inside the writer's acquired lock. This does not guarantee localStorage
 * freshness; the Firefox S0 result means a positive fence alone is insufficient.
 * A pending reset is never resumed or cleaned up by this helper.
 */
export function checkFocusWriter(port: ReadPort): FocusWriterGate {
  try {
    const focusRaw = port.getItem(SHARED_FOCUS_KEY);
    if (focusRaw !== null) {
      const focus = parseRecord(focusRaw);
      if (!focus || focus.schemaVersion !== 1) return { status: 'unreadable' };
      const floor = writerFloor(focus);
      if (floor) return { status: floor };
      if (Object.hasOwn(focus, 'resetPending')) {
        const reset = focus.resetPending;
        if (!reset || typeof reset !== 'object' || Array.isArray(reset)) return { status: 'unreadable' };
        const marker = reset as JsonObject;
        const floor = writerFloor(marker, true);
        if (floor) return { status: floor };
        if (marker.schemaVersion !== 1) return { status: 'unreadable' };
        return { status: 'reset-pending' };
      }
    }
    const primaryRaw = port.getItem(STUDY_DATA_KEY);
    if (primaryRaw !== null) {
      const primary = parseRecord(primaryRaw);
      if (!primary) return { status: 'unreadable' };
      const floor = writerFloor(primary);
      if (floor) return { status: floor };
      // Recognise the current and legacy envelope rather than trusting an absent floor blindly.
      if ((primary.schemaVersion !== undefined && primary.schemaVersion !== 1)
        || !Array.isArray(primary.sessions)) return { status: 'unreadable' };
    }
    return { status: 'ok', primaryRaw, focusRaw };
  } catch {
    return { status: 'unreadable' };
  }
}

/** Tests and callers may inject a LockManager. There is no unlocked shared-write fallback. */
export async function underFocusWriterLock<T>(
  locks: Pick<LockManager, 'request'> | undefined,
  port: ReadPort,
  perform: (snapshot: Compatible) => T,
): Promise<Blocked | { status: 'done'; value: Awaited<T> } | { status: 'uncertain' }> {
  if (!locks) return { status: 'uncoordinated' };
  try {
    return await locks.request(TALLY_WRITE_LOCK, { mode: 'exclusive' }, async () => {
      const gate = checkFocusWriter(port);
      if (gate.status !== 'ok') return gate;
      // A thrown operation can still have committed some writes. Never retry it here.
      return { status: 'done', value: await perform(gate) } as const;
    });
  } catch {
    return { status: 'uncertain' };
  }
}
