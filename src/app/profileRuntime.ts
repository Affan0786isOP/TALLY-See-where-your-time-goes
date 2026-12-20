import { createElement, type ComponentProps } from 'react';
import { FocusWriteAborted } from '../storage/profileFocus';
import { progressStreak } from '../domain/engagement';
import { revisionThresholdDays } from '../domain/preferences';
import { WorkspaceTools } from '../features/tools/WorkspaceTools';
import { applyLayout } from '../features/personalization/layout';
import { ProfileBackup } from '../features/dataProtection/ProfileBackup';
import { ProfileTimer } from '../features/focus/ProfileTimer';
import type { App } from './App';
import type { ShellStorage } from './state';
import { toDateKey } from '../domain/calendar';
import { sampleData } from '../domain/sampleData';
import { createProfileDatabase } from '../storage/profileDatabase';
import type { ProfileCommand, ProfileState } from '../storage/profileModel';
import { sameAuthorityStamp } from '../storage/studyAuthorityModel';
import { selectionKey } from '../storage/profileSelection';

const changeKey = 'tally.profile.changed';
const conflict = 'This profile changed or could not be verified. Keep a copy of your draft and reload before saving.';
const refused = { status: 'refused' } as const;

export async function openProfile(id: string): Promise<ComponentProps<typeof App>> {
  const db = createProfileDatabase(indexedDB);
  const first = await db.read();
  if (first.status !== 'committed' || first.value.stamp.profile !== id || localStorage.getItem(selectionKey) !== id) {
    throw new Error('The selected profile could not be verified.');
  }
  let current = first.value;
  let expiredCopy: 'clock' | 'expired' | undefined;
  applyLayout(current.workspace?.preferences?.layout ?? 'standard');
  const listeners = new Set<() => void>();
  const sample = () => ({ epochMs: Date.now(), monotonicMs: performance.now() });
  let observed = { ...sample(), recovered: true };
  const timer = {
    observed: () => observed,
    read: () => current,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    submit: write,
    async confirmIdle(before: ProfileState) {
      return await verify() && current === before && !current.focus.run;
    },
  };
  let stale = false;
  let pending = false;
  let settled = Promise.resolve();
  let themeSave: Promise<boolean> | undefined;

  function invalidate(event?: StorageEvent) {
    if (event && (event.key === changeKey || event.key === selectionKey || event.key === null)) stale = true;
    return stale;
  }

  async function verify() {
    if (themeSave) await themeSave;
    if (stale || pending) return false;
    const before = current;
    const fresh = await db.read();
    if (pending || before !== current) return false;
    if (fresh.status !== 'committed' || !sameAuthorityStamp(fresh.value.stamp, before.stamp)
      || localStorage.getItem(selectionKey) !== id) stale = true;
    return !stale;
  }

  async function write(command: ProfileCommand, reviewed?: ProfileState['stamp']): Promise<ProfileState | null> {
    // A local theme change cannot change the records under an open editor.
    // Wait only for that operation. Never queue edits behind other edits.
    if (themeSave) await themeSave;
    if (stale || pending || (reviewed && !sameAuthorityStamp(reviewed, current.stamp))) return null;
    pending = true;
    let finish!: () => void;
    settled = new Promise<void>(resolve => { finish = resolve; });
    try {
      if (localStorage.getItem(selectionKey) !== id) { stale = true; return null; }
      const result = await db.mutate({ nowMs: Date.now(), token: crypto.randomUUID(), expected: current.stamp, command });
      if (result.status === 'committed') {
        const before = current.focus.run;
        if (command.kind === 'discard-undo' && current.undo) {
          const now = Date.now();
          expiredCopy = now < current.undo.createdAt ? 'clock' : now >= current.undo.expiresAt ? 'expired' : undefined;
        } else if (command.kind === 'restore' || command.kind === 'reset') expiredCopy = undefined;
        current = result.value;
        applyLayout(current.workspace?.preferences?.layout ?? 'standard');
        // The shell still displays the old records until the verified reload.
        if (command.kind === 'restore' || command.kind === 'undo-restore') stale = true;
        if (before?.id !== current.focus.run?.id || before?.revision !== current.focus.run?.revision) {
          observed = { ...sample(), recovered: false };
        }
        // Do not unmount the confirming control before its verified reload.
        // Publishing the replacement here would mix new profile tools with old shell rows.
        if (!stale) listeners.forEach(listener => listener());
        // Best effort only. Every write is fenced inside IndexedDB, even when
        // another tab is suspended or this signal cannot be delivered.
        try { localStorage.setItem(changeKey, JSON.stringify(current.stamp)); } catch { /* quota */ }
        return current;
      }
      // Only a definite abort can lead to temporary consent. An uncertain
      // acknowledgement may belong to an already running saved timer.
      if ((command.kind === 'start-focus' || command.kind === 'advance-focus') && result.status === 'transaction-failed') {
        throw new FocusWriteAborted();
      }
      if (result.status === 'blocked' && result.reason === 'invalid-command') return null;
      stale = true;
      if (result.status === 'uncertain') throw new Error(conflict);
      return null;
    } finally { pending = false; finish(); }
  }

  async function verifyWorkspace() {
    // A rejected local edit need not trigger a profile change. Recheck once
    // the writer has released the transaction even in that case.
    do {
      await settled;
      if (await verify()) return true;
    } while (pending && !stale);
    return false;
  }

  async function readForBackup() {
    if (stale || pending) return null;
    const before = current;
    const result = await db.read();
    if (result.status !== 'committed' || before !== current || pending || stale
      || localStorage.getItem(selectionKey) !== id
      || JSON.stringify(result.value) !== JSON.stringify(before)) return null;
    return result.value;
  }

  // Run before mounting any route, including direct links to History or Focus.
  // A selection change, competing writer or uncertain read must never authorize
  // deleting the snapshot of a different restore.
  let expiryNotice: string | null = null;
  const undo = current.undo;
  const openedAt = Date.now();
  if (undo && (openedAt < undo.createdAt || openedAt >= undo.expiresAt)) {
    const reason = openedAt < undo.createdAt
      ? 'The device clock moved before the restore time.'
      : 'The seven-day Undo period has ended.';
    const cleaned = await write({ kind: 'discard-undo', id: undo.id, confirm: true }, current.stamp)
      .catch(() => null);
    if (!cleaned) stale = true;
    expiryNotice = reason + (cleaned
      ? ' The Undo copy was discarded.'
      : ' Removal of the Undo copy could not be verified. Reload before editing.');
  }

  const storage: ShellStorage = {
    readFormats: () => current.workspace?.preferences?.formats,
    dashboardOptions(today) {
      const { progress, preferences } = current.workspace ?? {};
      return {
        revisionDays: preferences ? revisionThresholdDays(preferences) : undefined,
        streak: progress?.streaks ? progressStreak(current.data.sessions, today, progress.restDates) : null,
      };
    },
    WorkspaceTools: props => createElement(WorkspaceTools, {
      ...props, source: timer, verify: verifyWorkspace,
      submit: async (command, stamp) => !!await write(command, stamp),
    }),
    subscribeTheme: fn => {
      let theme = current.data.theme;
      return timer.subscribe(() => {
        if (theme !== current.data.theme) fn(theme = current.data.theme);
      });
    },
    Backup: () => createElement(ProfileBackup, {
      read: readForBackup, source: timer, expiredCopy: () => expiredCopy,
      submit: async (command, reviewed) => !!await write(command, reviewed),
    }),
    Focus: props => createElement(ProfileTimer, { ...props, timer }),
    load: () => ({
      ...current.data, sessions: [...current.data.sessions], exams: [...current.data.exams],
      writable: !stale, notice: stale && !current.undo ? conflict : expiryNotice ?? (stale ? conflict : null),
      hasStudyToolsData: !!(current.data.exams.length || current.presets?.items.length || current.focus.run || current.focus.pending.length),
    }),
    profileSummary() {
      const reviewed = current.stamp;
      const count = (n: number, label: string) => n + ' ' + label + (n === 1 ? '' : 's');
      const plan = current.workspace?.plan;
      const description = [
        count(current.presets?.items.length ?? 0, 'preset'),
        count(current.data.sessions.length, 'session'), count(current.data.exams.length, 'exam'),
        count(current.focus.pending.length, 'pending review'), current.focus.run ? 'one timer' : 'no timer',
        ...(current.credits?.length ? [count(current.credits.length, 'confirmed Focus link')] : []),
        ...(plan ? [count(plan.subjectGoals.length, 'subject goal'), count(plan.examTargets.length, 'exam target'),
          count(plan.timetable.length, 'weekly block'), count(plan.timetableOverrides.length, 'schedule change'),
          count(plan.reviewDates.length, 'manual review date')] : []),
        ...(current.workspace?.progress ? ['progress choices', count(current.workspace.progress.restDates.length, 'rest day')] : []),
        ...(current.workspace?.preferences ? ['personal preferences'] : []),
        ...(current.settings ? ['Focus preferences'] : []),
        ...(current.undo ? ['one restore Undo copy'] : []),
        ...(current.activity ? ['backup history and reminders'] : []),
      ].join(', ');
      return {
        description,
        confirm: async () => !!await write({ kind: 'reset', confirmation: 'clear-entire-profile' }, reviewed),
      };
    },
    readProfileTheme: () => current.data.theme,
    saveProfileTheme: theme => {
      const result = write({ kind: 'set-theme', theme }).then(Boolean, () => false);
      themeSave = result;
      void result.then(() => { if (themeSave === result) themeSave = undefined; });
      return result;
    },
    loadProfileSample: async now => !!await write({
      kind: 'load-sample', today: toDateKey(now), createdAt: now.getTime(), ids: sampleData.map(() => crypto.randomUUID()),
    }),
    observePrimaryChange: invalidate, observeComparisonChange: invalidate,
    verifyCsvSnapshot: event => !invalidate(event),
    verifyProfileExport: verify,
    verifyComparisonSnapshot: rows => !stale && rows.length === current.data.sessions.length
      && rows.every((row, i) => JSON.stringify(row) === JSON.stringify(current.data.sessions[i])),
    // Never fall back to a synchronous whole-list replacement.
    saveSessions: () => false, saveGoal: () => false, saveExams: () => false, saveTheme: () => false,
  };

  async function sessionChange(command: ProfileCommand) {
    const saved = await write(command);
    return saved ? { status: 'committed' as const, sessions: saved.data.sessions } : refused;
  }
  async function examChange(command: ProfileCommand) {
    const saved = await write(command);
    return saved ? { status: 'committed' as const, exams: saved.data.exams } : refused;
  }
  return {
    storage,
    guardedAddSession: session => sessionChange({ kind: 'add-session', session }),
    guardedChangeSession: intent => sessionChange(intent.kind === 'edit'
      ? { kind: 'edit-session', session: intent.next } : { kind: 'delete-session', id: intent.previous.id }),
    guardedAddExam: exam => examChange({ kind: 'add-exam', exam }),
    guardedChangeExam: intent => examChange(intent.kind === 'edit'
      ? { kind: 'edit-exam', exam: intent.next } : { kind: 'delete-exam', id: intent.previous.id }),
    guardedGoal: async ({ previous, next }) => {
      if (previous !== current.data.goalMinutes) return refused;
      const saved = await write({ kind: 'set-goal', minutes: next });
      return saved ? { status: 'committed', goalMinutes: saved.data.goalMinutes } : refused;
    },
  };
}
