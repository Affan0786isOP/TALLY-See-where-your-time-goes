import { parseExams, type Exam } from '../domain/exam';
import { hasConflict, isSession, whole, type Session } from '../domain/session';

type Theme = 'system' | 'light' | 'dark';
type Port = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
type Data = { sessions: Session[]; goalMinutes: number; theme: Theme };
type Envelope = Data & { schemaVersion: 1; exams?: unknown[]; timer?: unknown };
type Snapshot = Data & {
  writable: boolean;
  notice: string | null;
  loadFailed: boolean;
  exams: Exam[];
  examsReadable: boolean;
  hasStudyToolsData: boolean;
  backupPending: boolean;
};
const primary = 'tally.data';
const backup = 'tally.recovery';
const savedDataChanged = 'Saved data changed. Reload to review it before trying again.';
const resetDataChanged = 'Stored data changed. Reload before clearing data.';
const backupDataChanged = 'Stored data changed. Reload before removing a backup.';
const fresh = (): Envelope => ({
  schemaVersion: 1, sessions: [], goalMinutes: 600, theme: 'system', exams: [], timer: null,
});
const validTheme = (value: unknown): value is Theme =>
  value === 'system' || value === 'light' || value === 'dark';

// Public entry must never trigger the app's backup and recovery writes.
export function readEntry() {
  try {
    const data = JSON.parse(localStorage.getItem(primary) ?? 'null');
    if (data && (data.schemaVersion === undefined || data.schemaVersion === 1)) {
      return {
        theme: validTheme(data.theme) ? data.theme : 'system' as const,
        hasRecords: Boolean((Array.isArray(data.sessions) && data.sessions.some(isSession))
          || parseExams(data.exams)?.length),
      };
    }
  } catch {
    // Leave invalid or inaccessible data for the Dashboard recovery flow.
  }
  return { theme: 'system' as const, hasRecords: false };
}

export function createLocalStorage(access: () => Port = () => window.localStorage) {
  let raw: string | null = null;
  let data = fresh();
  let snapshot: Snapshot | undefined;
  let pendingBackup: string | null = null;
  // Sticky only in this adapter/tab. Observing a CSV conflict never changes stores.
  let exportStale = false;
  let comparisonStale = false;
  let observedPrimaryChange = false;
  let observedPendingBackupChange = false;

  function setPendingBackup(value: string | null) {
    if (value !== pendingBackup) observedPendingBackupChange = false;
    pendingBackup = value;
  }

  // The legacy comparison can read old bytes. A delivered trusted peer
  // event is separate evidence for primary saves/reset and pending backup
  // retry; it does not serialize writes or cover unobserved events.
  function observePrimaryChange(event: StorageEvent): boolean {
    if (!event.isTrusted) return false;
    const watchPrimary = snapshot?.writable && !snapshot.loadFailed && (event.key === primary || event.key === null);
    const watchBackup = pendingBackup !== null && snapshot?.backupPending
      && (event.key === null || (event.key === backup && event.oldValue !== event.newValue));
    if (!watchPrimary && !watchBackup) return false;
    try {
      if (event.storageArea !== access()) return false;
    } catch {
      return false; // Each operation retains its existing read/compare failure path.
    }
    const primaryChanged = Boolean(watchPrimary && event.newValue !== raw);
    if (primaryChanged) observedPrimaryChange = true;
    if (watchBackup) observedPendingBackupChange = true;
    return primaryChanged;
  }

  function refusesObservedConflict(current: Snapshot): boolean {
    if (!observedPrimaryChange) return false;
    // This ordinary-save check must not repair, rebase, or write on detection.
    snapshot = { ...current, notice: savedDataChanged };
    return true;
  }

  // Best-effort comparison: it does not serialize the download with a different
  // tab's write, and a missing event plus a byte-identical change is undetectable.
  function verifyCsvSnapshot(event?: StorageEvent): boolean {
    if (event && event.key !== null && event.key !== primary) return true;
    if (exportStale) return false;
    try {
      const io = access();
      if (event && event.storageArea !== io) return true;
      const matches = (saved: string | null) => {
        if (saved === raw) return true;
        if (saved === null) return false;
        const current: unknown = JSON.parse(saved);
        if (!current || typeof current !== 'object') return false;
        const next = current as Partial<Envelope>;
        return next.schemaVersion === 1 && Array.isArray(next.sessions) && next.sessions.every(isSession)
          && JSON.stringify(next.sessions) === JSON.stringify(data.sessions);
      };
      // Compare the event payload too: an observed clear or edit must not
      // disappear from this check if a later write has already arrived.
      exportStale = (event?.key === null && raw !== null)
        || (event?.key === primary && !matches(event.newValue))
        || !matches(io.getItem(primary));
    } catch {
      exportStale = true;
    }
    return !exportStale;
  }

  // A delivered peer change invalidates this view even if its bytes later revert.
  function observeComparisonChange(event: StorageEvent): boolean {
    if (!event.isTrusted || (event.key !== primary && event.key !== backup && event.key !== null)) return false;
    try {
      if (event.storageArea !== access()) return false;
    } catch {
      return false;
    }
    comparisonStale = true;
    return true;
  }

  // Read-only, best-effort verification, not a cross-tab transaction.
  function verifyComparisonSnapshot(shown: readonly Session[]): boolean {
    if (comparisonStale || !snapshot?.writable || snapshot.loadFailed) return false;
    if (shown.length !== data.sessions.length || !shown.every((row, index) => {
      const saved = data.sessions[index];
      return saved && row.id === saved.id && row.createdAt === saved.createdAt
        && row.studyDate === saved.studyDate && row.subject === saved.subject && row.topic === saved.topic
        && row.minutes === saved.minutes && row.confidence === saved.confidence;
    })) return false;
    try {
      const io = access();
      if (io.getItem(primary) !== raw) {
        comparisonStale = true;
        return false;
      }
      return io.getItem(backup) === null;
    } catch {
      return false;
    }
  }

  function publish(writable: boolean, notice: string | null, loadFailed = false, examSource: 'derive' | 'unavailable' = 'derive'): Snapshot {
    // Default/old in-memory data cannot establish that exams are empty when the
    // whole source could not be read. Known envelopes still validate exams on
    // their own, so partial session recovery can keep displaying valid exams.
    const exams = examSource === 'unavailable' ? null : data.exams === undefined ? [] : parseExams(data.exams);
    snapshot = {
      exams: exams ?? [], examsReadable: exams !== null,
      sessions: data.sessions, goalMinutes: data.goalMinutes, theme: data.theme, writable, notice, loadFailed,
      hasStudyToolsData: (data.exams != null && (!Array.isArray(data.exams) || data.exams.length > 0))
        || data.timer != null,
      backupPending: writable && pendingBackup !== null,
    };
    return snapshot;
  }

  function recover(allowRepair = true): Snapshot {
    let io: Port;
    try {
      io = access();
      raw = io.getItem(primary);
      if (raw === null) {
        setPendingBackup(io.getItem(backup));
        return publish(true, pendingBackup === null ? null : 'A recovery backup is stored on this device.');
      }
    } catch {
      return publish(false, 'Storage is unavailable. Your saved data could not be loaded.', true, 'unavailable');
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
      return publish(false, 'This data version is unsupported. Storage is read-only.', true, 'unavailable');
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

    if (!allowRepair) throw new Error('Open Dashboard to recover records before saving preferences.');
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

  function commit(patch: Partial<Envelope>): boolean {
    const proposal = { ...data, ...patch };
    try {
      const io = access();
      const encoded = JSON.stringify(proposal);
      if (io.getItem(primary) !== raw) {
        setPendingBackup(null);
        publish(false, savedDataChanged);
        return false;
      }
      io.setItem(primary, encoded);
      setPendingBackup(null);
      raw = encoded;
      data = proposal;
      publish(true, null);
      return true;
    } catch {
      return false;
    }
  }

  function save(next: Data): boolean {
    const current = load();
    if (!current.writable || !validTheme(next.theme) || !whole(next.goalMinutes, 10080)
      || !next.sessions.every(isSession) || hasConflict(next.sessions)) return false;
    return !refusesObservedConflict(current) && commit({ sessions: next.sessions, goalMinutes: next.goalMinutes, theme: next.theme });
  }

  function saveExams(exams: Exam[]): boolean {
    const current = load();
    if (!current.writable || !current.examsReadable || parseExams(exams) === null) return false;
    return !refusesObservedConflict(current) && commit({ exams });
  }

  function refuseChangedBackup(): false {
    // Retire the old removal intent; leave the live recovery bytes untouched.
    setPendingBackup(null);
    publish(false, backupDataChanged);
    return false;
  }

  function retryBackupRemoval(): boolean {
    if (pendingBackup === null) return false;
    if (observedPrimaryChange || observedPendingBackupChange) return refuseChangedBackup();
    try {
      const io = access();
      if (io.getItem(primary) !== null || io.getItem(backup) !== pendingBackup) return refuseChangedBackup();
      io.removeItem(backup);
      setPendingBackup(null);
      publish(true, null);
      return true;
    } catch {
      publish(true, 'Backup removal incomplete. Retry removing the backup.');
      return false;
    }
  }

  function resetConfirmed(): 'success' | 'incomplete' | 'failed' {
    if (!load().writable) return 'failed';
    // A delivered external change invalidates this tab's confirmation even
    // when the legacy byte comparison would still see its old snapshot.
    if (observedPrimaryChange) {
      publish(false, resetDataChanged);
      return 'failed';
    }
    let originalBackup: string | null;
    try {
      const io = access();
      originalBackup = io.getItem(backup);
      if (io.getItem(primary) !== raw || (raw === null && originalBackup !== pendingBackup)) {
        setPendingBackup(null);
        publish(false, resetDataChanged);
        return 'failed';
      }
      io.removeItem(primary);
    } catch {
      return 'failed';
    }
    data = fresh();
    raw = null;
    setPendingBackup(originalBackup);
    publish(true, null);
    if (pendingBackup === null || retryBackupRemoval()) return 'success';
    if (pendingBackup !== null) publish(true, 'Reset incomplete. A recovery backup remains. Retry removing the backup.');
    else publish(false, 'Reset incomplete. Stored data changed. Reload to review it before continuing.');
    return 'incomplete';
  }

  // A public preference change must not start recovery or discard a stale snapshot.
  function savePublicTheme(theme: Theme): boolean {
    try {
      const current = snapshot ?? recover(false);
      return current.writable && !observedPrimaryChange && commit({ theme });
    } catch {
      data = fresh();
      return false;
    }
  }

  return { load, save, verifyCsvSnapshot, observePrimaryChange, verifyComparisonSnapshot, observeComparisonChange, savePublicTheme, saveTheme: (theme: Theme) => save({ ...load(), theme }), saveExams, resetConfirmed, retryBackupRemoval };
}
