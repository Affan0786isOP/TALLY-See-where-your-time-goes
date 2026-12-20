import { useCallback, useSyncExternalStore, useEffect, useId, useRef, useState } from 'react';
import {
  backupReminderDue,
  type ActivityCommand,
  type BackupActivity,
} from '../../domain/backupActivity';
import './backup-summary.css';

const DAY_MS = 24 * 60 * 60 * 1000;
const THIRTY_DAYS_MS = 30 * DAY_MS;
const MAX_TIMEOUT_MS = 2_147_483_647;
const SNOOZE_OPTIONS = [1, 7, 30] as const;

export type BackupReminderProps = {
  activity?: BackupActivity;
  preferredSnooze?: number;
  submit: (command: ActivityCommand) => Promise<boolean>;
  onBackUp: () => void;
};

function nextDueTimeMs(activity: BackupActivity): number | null {
  if (!activity.enabled || activity.newSessions < 10) return null;
  const thresholdMs = activity.baselineMs + THIRTY_DAYS_MS;
  const snoozeMs = activity.snoozeUntilMs ?? 0;
  const targetMs = Math.max(thresholdMs, snoozeMs);
  return Number.isSafeInteger(targetMs) ? targetMs : null;
}

export function BackupReminder({ activity, submit, onBackUp, preferredSnooze }: BackupReminderProps) {
  const headingId = useId();
  const settingsHintId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pendingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const subscribe = useCallback((notify: () => void) => {
    let timeout: number | undefined;
    function refresh() {
      window.clearTimeout(timeout);
      if (!activity || document.hidden) return;
      notify();
      const next = nextDueTimeMs(activity);
      const remaining = next === null ? 0 : next - Date.now();
      if (remaining > 0) timeout = window.setTimeout(refresh, Math.min(remaining, MAX_TIMEOUT_MS));
    }
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    refresh();
    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [activity]);
  const due = useSyncExternalStore(subscribe, () => !!activity && backupReminderDue(activity, Date.now()));

  async function runCommand(command: ActivityCommand) {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setError(null);
    try {
      const ok = await submit(command);
      if (!mountedRef.current) return;
      if (!ok) {
        setError('Your backup reminder setting could not be saved. Try again.');
      }
    } catch {
      if (mountedRef.current) {
        setError('Your backup reminder setting could not be saved. Try again.');
      }
    } finally {
      pendingRef.current = false;
      if (mountedRef.current) {
        setPending(false);
      }
    }
  }


  const enabled = activity?.enabled ?? true;

  return (
    <div className="backup-reminder" style={{ display: 'grid', gap: 'var(--space-2)' }}>
      {due && activity && (
        <section className="backup-summary" aria-labelledby={headingId}>
          <div className="backup-summary-warning">
            <h3 id={headingId}>Time to back up this device</h3>
            <p>
              {activity.started
                ? `You have ${activity.newSessions} new sessions and it has been at least 30 days since your last backup started.`
                : `You have ${activity.newSessions} new sessions and no backup has started on this device in at least 30 days.`}
            </p>
          </div>

          <div className="backup-summary-actions">
            <button type="button" className="primary-button" onClick={onBackUp}>
              Back up
            </button>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-1)' }} role="group" aria-label="Snooze backup reminder">
              {[...new Set(preferredSnooze ? [preferredSnooze, ...SNOOZE_OPTIONS] : SNOOZE_OPTIONS)].map((days) => (
                <button
                  key={days}
                  type="button"
                  className="text-button"
                  aria-disabled={pending || undefined}
                  onClick={() => { void runCommand({ kind: 'backup-snooze', untilMs: Date.now() + days * DAY_MS }); }}
                >
                  {days === 1 ? 'Snooze 1 day' : `Snooze ${days} days`}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      <details>
        <summary
          style={{
            cursor: 'pointer',
            minHeight: 'var(--target-min)',
            display: 'inline-flex',
            alignItems: 'center',
            fontWeight: 600,
          }}
        >
          Backup settings
        </summary>
        <div style={{ display: 'grid', gap: 'var(--space-2)', paddingBlock: 'var(--space-2)' }}>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              minHeight: 'var(--target-min)',
              cursor: pending ? 'wait' : 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={enabled}
              aria-disabled={pending || undefined}
              aria-describedby={settingsHintId}
              onChange={() => {
                if (pendingRef.current) return;
                void runCommand({ kind: 'backup-reminders', enabled: !enabled });
              }}
            />
            <span>Remind me to back up</span>
          </label>
          <p id={settingsHintId} className="muted" style={{ margin: 0 }}>
            {enabled
              ? 'Shows an inline reminder after 30 days and 10 new sessions.'
              : 'Backup reminders are turned off on this device.'}
          </p>
        </div>
      </details>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
