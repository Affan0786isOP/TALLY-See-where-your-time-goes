import { useId } from 'react';
import type { ThemePref } from '../../app/theme';
import { formatDuration } from '../../domain/week';
import './backup-summary.css';

type BackupInventory =
  | { kind: 'unavailable' }
  | {
    kind: 'ready';
    sessionCount: number;
    examCount: number;
    pendingReviewCount: number;
    goalMinutes: number;
    theme: ThemePref;
    focusSettings: readonly { label: string; value: string }[];
    presetCount: number;
    excludedTimer: 'running' | 'paused' | null;
    filename: string;
  };

type LastBackupStart =
  | { kind: 'unavailable' }
  | { kind: 'none' }
  | { kind: 'known'; dateTime: string; dateLabel: string };

type BackupAttempt =
  | { kind: 'idle' }
  | { kind: 'starting' }
  | { kind: 'started'; filename: string }
  | { kind: 'failed' };

type Props = {
  inventory: BackupInventory;
  lastStart: LastBackupStart;
  attempt: BackupAttempt;
  /** Set starting synchronously before any asynchronous export preparation. */
  onDownload: () => void;
  /** Cancel pending preparation, close the panel and return focus to Back up. Wire Escape on the opener too. */
  onCancel: () => void;
};

const themeLabels: Record<ThemePref, string> = { system: 'System', light: 'Light', dark: 'Dark' };

export function BackupSummary({ inventory, lastStart, attempt, onDownload, onCancel }: Props) {
  const titleId = useId();
  const filenameId = useId();
  const privacyId = useId();

  return (
    <section
      className="backup-summary"
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        onCancel();
      }}
    >
      <h3 id={titleId}>Back up this device</h3>
      <p className="backup-summary-meta">
        {lastStart.kind === 'known'
          ? <>Last backup started on this device: <time dateTime={lastStart.dateTime}>{lastStart.dateLabel}</time></>
          : lastStart.kind === 'none' ? 'No backup started yet.' : 'Last backup start is unavailable.'}
      </p>

      {inventory.kind === 'ready' ? (
        <>
          <dl className="backup-summary-counts">
            <div><dt>Saved sessions</dt><dd>{inventory.sessionCount}</dd></div>
            <div><dt>Exams</dt><dd>{inventory.examCount}</dd></div>
            <div><dt>Waiting reviews</dt><dd>{inventory.pendingReviewCount}</dd></div>
            <div><dt>Weekly goal</dt><dd>{formatDuration(inventory.goalMinutes)}</dd></div>
            <div><dt>Theme</dt><dd>{themeLabels[inventory.theme]}</dd></div>
            <div><dt>Focus presets</dt><dd>{inventory.presetCount}</dd></div>
          </dl>
          {inventory.focusSettings.length > 0 ? (
            <div className="backup-summary-settings">
              <p><strong>Focus settings</strong></p>
              <dl className="backup-summary-counts">
                {inventory.focusSettings.map(({ label, value }) => (
                  <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                ))}
              </dl>
            </div>
          ) : <p>No saved Focus settings to include.</p>}
          <p>Waiting reviews stay unconfirmed. They do not count toward study time until you confirm them.</p>
          {inventory.excludedTimer && (
            <p className="backup-summary-warning">
              <strong>Not included:</strong>{' '}
              Your {inventory.excludedTimer} timer stays on this device.
            </p>
          )}
          <p>Running or paused timers, temporary or unsynced work, recovery copies, and Undo history are not included.</p>
          <p id={filenameId} className="backup-summary-filename"><strong>File:</strong> {inventory.filename}</p>
          <p id={privacyId}>Anyone you share this file with can read your subjects and topics.</p>
        </>
      ) : (
        <p>Backup contents are unavailable. No file can be downloaded until your saved data can be checked.</p>
      )}

      <div className="backup-summary-actions">
        {inventory.kind === 'ready' && (
          <button
            type="button"
            className="primary-button"
            aria-disabled={attempt.kind === 'starting' || undefined}
            onClick={() => { if (attempt.kind !== 'starting') onDownload(); }}
            aria-describedby={`${filenameId} ${privacyId}`}
          >
            Download
          </button>
        )}
        <button type="button" className="text-button" onClick={onCancel}>Cancel</button>
      </div>

      <div role="status">
        {attempt.kind === 'starting' && 'Preparing backup…'}
        {attempt.kind === 'started' && <>Backup started: {attempt.filename}</>}
      </div>
      {attempt.kind === 'failed' && (
        <p className="form-error" role="alert">The backup could not start. No new backup start was recorded.</p>
      )}
    </section>
  );
}
