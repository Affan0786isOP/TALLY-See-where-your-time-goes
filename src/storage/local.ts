import { hasConflict, isSession, whole, type Session } from '../domain/session';

type Theme = 'system' | 'light' | 'dark';
type Port = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Data = { sessions: Session[]; goalMinutes: number; theme: Theme };
type Envelope = Data & { schemaVersion: 1; exams?: unknown[]; timer?: unknown };
type Snapshot = Data & { writable: boolean; notice: string | null; loadFailed: boolean };
const primary = 'tally.data';
const backup = 'tally.recovery';
const fresh = (): Envelope => ({
  schemaVersion: 1, sessions: [], goalMinutes: 600, theme: 'system', exams: [], timer: null,
});
const validTheme = (value: unknown): value is Theme =>
  value === 'system' || value === 'light' || value === 'dark';

export function createLocalStorage(access: () => Port = () => window.localStorage) {
  let raw: string | null = null;
  let data = fresh();
  let snapshot: Snapshot | undefined;
  let pendingBackup: string | null = null;

  function publish(writable: boolean, notice: string | null, loadFailed = false): Snapshot {
    snapshot = { sessions: data.sessions, goalMinutes: data.goalMinutes, theme: data.theme, writable, notice, loadFailed };
    return snapshot;
  }

  function recover(): Snapshot {
    let io: Port;
    try {
      io = access();
      raw = io.getItem(primary);
      if (raw === null) {
        pendingBackup = io.getItem(backup);
        return publish(true, pendingBackup === null ? null : 'A recovery backup is stored on this device.');
      }
    } catch {
      return publish(false, 'Storage is unavailable. Your saved data could not be loaded.', true);
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
    const source: Record<string, unknown> = parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? parsed as Record<string, unknown> : {};
    if ('schemaVersion' in source && source.schemaVersion !== 1) {
      return publish(false, 'This data version is unsupported. Storage is read-only.', true);
    }
    const rows: unknown[] = Array.isArray(source.sessions) ? source.sessions : [];
    const sessions = rows.filter(isSession);
    const skipped = rows.length - sessions.length;
    data = {
      ...source, schemaVersion: 1, sessions,
      goalMinutes: whole(source.goalMinutes, 10080) ? source.goalMinutes : 600,
      theme: validTheme(source.theme) ? source.theme : 'system',
    };
    if (hasConflict(sessions)) {
      return publish(false, 'Conflicting session IDs or daily totals. Storage is read-only.');
    }
    if (source.schemaVersion === 1 && Array.isArray(source.sessions) && !skipped
      && source.goalMinutes === data.goalMinutes && source.theme === data.theme) {
      return publish(true, null);
    }

    const counts = 'Sessions: ' + sessions.length + ' recovered, ' + skipped + ' skipped.';
    try {
      if (io.getItem(backup) !== null) {
        return publish(false, counts + ' A backup already exists. Storage is read-only.', true);
      }
      io.setItem(backup, raw);
      if (io.getItem(backup) !== raw) {
        return publish(false, counts + ' Backup verification failed. Storage is read-only.', true);
      }
      if (io.getItem(primary) !== raw) {
        data = fresh();
        return recover();
      }
      const repaired = JSON.stringify(data);
      io.setItem(primary, repaired);
      raw = repaired;
      return publish(true, counts + ' The original data was backed up.', !Array.isArray(source.sessions) || skipped > 0);
    } catch {
      return publish(false, counts + ' Recovery could not finish. Storage is read-only.', true);
    }
  }

  // Keep the startup notice through React Strict Mode's repeated initializers.
  function load() {
    return snapshot ?? recover();
  }

  function save(next: Data): boolean {
    if (!load().writable || !validTheme(next.theme) || !whole(next.goalMinutes, 10080)
      || !next.sessions.every(isSession) || hasConflict(next.sessions)) return false;
    const proposal = { ...data, sessions: next.sessions, goalMinutes: next.goalMinutes, theme: next.theme };
    try {
      const io = access();
      const encoded = JSON.stringify(proposal);
      if (io.getItem(primary) !== raw) {
        publish(false, 'Saved data changed. Reload to review it before trying again.');
        return false;
      }
      io.setItem(primary, encoded);
      pendingBackup = null;
      raw = encoded;
      data = proposal;
      publish(true, null);
      return true;
    } catch {
      return false;
    }
  }

  function retryBackupRemoval(): boolean {
    if (pendingBackup === null) return false;
    try {
      const io = access();
      if (io.getItem(primary) !== null || io.getItem(backup) !== pendingBackup) {
        pendingBackup = null;
        publish(false, 'Stored data changed. Reload before removing a backup.');
        return false;
      }
      io.removeItem(backup);
      pendingBackup = null;
      publish(true, null);
      return true;
    } catch {
      publish(true, 'Backup removal incomplete. Retry removing the backup.');
      return false;
    }
  }

  function resetConfirmed(): boolean {
    let originalBackup: string | null;
    try {
      const io = access();
      originalBackup = io.getItem(backup);
      io.removeItem(primary);
    } catch {
      return false;
    }
    data = fresh();
    raw = null;
    pendingBackup = originalBackup;
    publish(true, null);
    if (pendingBackup === null || retryBackupRemoval()) return true;
    if (pendingBackup !== null) publish(true, 'Reset incomplete. A recovery backup remains. Retry removing the backup.');
    return false;
  }

  return { load, save, saveTheme: (theme: Theme) => save({ ...load(), theme }), resetConfirmed, retryBackupRemoval };
}
