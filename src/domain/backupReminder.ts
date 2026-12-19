// §1.3d uses elapsed time. Treat one elapsed day as 24 hours, independent of
// local calendar boundaries, time zones, and daylight-saving changes.
const REQUIRED_ELAPSED_MS = 30 * 24 * 60 * 60 * 1000;
const REQUIRED_NEW_SESSIONS = 10;

type Uncertain = { kind: 'unavailable' } | { kind: 'ambiguous' };
type Observation<T> = { kind: 'verified'; value: T } | Uncertain;
type ReminderBaseline = { source: 'first-use' | 'json-backup-start'; timeMs: number };

export type BackupReminderEvidence = {
  enabled: Observation<boolean>;
  baseline: Observation<ReminderBaseline>;
  /** Count accepted new sessions since the same verified baseline, not current rows. */
  newSessions: Observation<number>;
  /** null means a verified absence of a snooze, not an unavailable read. */
  snoozeUntilMs: Observation<number | null>;
  nowMs: number;
};

type EvidenceField = Exclude<keyof BackupReminderEvidence, 'nowMs'>;
type BlockReason = 'disabled' | 'invalid-clock' | 'invalid-baseline' | 'clock-before-baseline'
  | 'invalid-session-count' | 'invalid-snooze' | 'snoozed';

type Decision =
  | { kind: 'eligible-candidate' }
  | { kind: 'blocked'; reason: BlockReason }
  | { kind: 'blocked'; reason: 'evidence-unavailable' | 'evidence-ambiguous'; evidence: EvidenceField }
  | { kind: 'blocked'; reason: 'thresholds-not-met'; sessionThresholdMet: boolean; elapsedThresholdMet: boolean };

const block = (reason: BlockReason): Decision => ({ kind: 'blocked', reason });
const uncertain = (evidence: EvidenceField, observation: Uncertain): Decision => ({
  kind: 'blocked', reason: observation.kind === 'unavailable' ? 'evidence-unavailable' : 'evidence-ambiguous', evidence,
});
const validNonnegativeInteger = (value: number) => Number.isSafeInteger(value) && value >= 0;

/**
 * Evaluate an inline backup reminder candidate. The caller owns baseline,
 * counting, clock, and snooze evidence; this helper does not infer or store
 * any of those values, display anything, or schedule a recheck.
 */
export function evaluateBackupReminder({
  enabled, baseline, newSessions, snoozeUntilMs, nowMs,
}: BackupReminderEvidence): Decision {
  if (enabled.kind !== 'verified') return uncertain('enabled', enabled);
  if (enabled.value !== true) return block('disabled');
  if (!validNonnegativeInteger(nowMs)) return block('invalid-clock');

  if (baseline.kind !== 'verified') return uncertain('baseline', baseline);
  const { source, timeMs } = baseline.value;
  if ((source !== 'first-use' && source !== 'json-backup-start') || !validNonnegativeInteger(timeMs)) {
    return block('invalid-baseline');
  }
  if (nowMs < timeMs) return block('clock-before-baseline');

  if (newSessions.kind !== 'verified') return uncertain('newSessions', newSessions);
  if (!validNonnegativeInteger(newSessions.value)) return block('invalid-session-count');

  if (snoozeUntilMs.kind !== 'verified') return uncertain('snoozeUntilMs', snoozeUntilMs);
  const snooze = snoozeUntilMs.value;
  if (snooze !== null) {
    if (!validNonnegativeInteger(snooze)) return block('invalid-snooze');
    if (nowMs < snooze) return block('snoozed');
  }

  const sessionThresholdMet = newSessions.value >= REQUIRED_NEW_SESSIONS;
  const elapsedThresholdMet = nowMs - timeMs >= REQUIRED_ELAPSED_MS;
  if (!sessionThresholdMet || !elapsedThresholdMet) {
    return { kind: 'blocked', reason: 'thresholds-not-met', sessionThresholdMet, elapsedThresholdMet };
  }
  return { kind: 'eligible-candidate' };
}
