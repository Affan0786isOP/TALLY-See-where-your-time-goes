import { evaluateBackupReminder } from './backupReminder';

export type BackupActivity = {
  baselineMs: number;
  started: boolean;
  enabled: boolean;
  newSessions: number;
  snoozeUntilMs: number | null;
};

export type ActivityCommand =
  | { kind: 'backup-start'; timeMs: number }
  | { kind: 'backup-reminders'; enabled: boolean }
  | { kind: 'backup-snooze'; untilMs: number };

function time(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
    && Number.isFinite(new Date(value).getTime());
}

export function isBackupActivity(value: unknown): value is BackupActivity {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Reflect.ownKeys(value).length !== 5) return false;
  return 'baselineMs' in value && time(value.baselineMs)
    && 'started' in value && typeof value.started === 'boolean'
    && 'enabled' in value && typeof value.enabled === 'boolean'
    && 'newSessions' in value && typeof value.newSessions === 'number'
    && Number.isSafeInteger(value.newSessions) && value.newSessions >= 0
    && 'snoozeUntilMs' in value && (value.snoozeUntilMs === null || time(value.snoozeUntilMs));
}

export function backupReminderDue(activity: BackupActivity, nowMs: number) {
  return evaluateBackupReminder({
    enabled: { kind: 'verified', value: activity.enabled },
    baseline: { kind: 'verified', value: {
      source: activity.started ? 'json-backup-start' : 'first-use', timeMs: activity.baselineMs,
    } },
    newSessions: { kind: 'verified', value: activity.newSessions },
    snoozeUntilMs: { kind: 'verified', value: activity.snoozeUntilMs },
    nowMs,
  }).kind === 'eligible-candidate';
}

// A legacy profile has no trustworthy record of how many sessions have been
// added since first use. Begin counting from the first observed change.
export function updateBackupActivity(previous: BackupActivity | undefined,
  nowMs: number, change: ActivityCommand | number): BackupActivity | null {
  if (!time(nowMs)) return null;
  const activity = previous ?? {
    baselineMs: nowMs, enabled: true, newSessions: 0, started: false, snoozeUntilMs: null,
  };
  if (typeof change === 'number') {
    const total = activity.newSessions + change;
    return Number.isSafeInteger(change) && change > 0 && Number.isSafeInteger(total)
      ? { ...activity, newSessions: total } : null;
  }
  switch (change.kind) {
    case 'backup-start':
      if (!time(change.timeMs) || change.timeMs > nowMs || (previous && change.timeMs < activity.baselineMs)) return null;
      return { ...activity, started: true, baselineMs: change.timeMs, newSessions: 0, snoozeUntilMs: null };
    case 'backup-reminders':
      return typeof change.enabled === 'boolean' ? { ...activity, enabled: change.enabled } : null;
    case 'backup-snooze':
      return time(change.untilMs) && change.untilMs > nowMs && backupReminderDue(activity, nowMs)
        ? { ...activity, snoozeUntilMs: change.untilMs } : null;
  }
}
