import { useCallback, useEffect, useRef, useState } from 'react';
import { addDays, toDateKey } from '../domain/calendar';
import type { Exam } from '../domain/exam';
import { sampleData } from '../domain/sampleData';
import type { Session } from '../domain/session';
import { type Route, type PublicRoute, AVAILABLE_ROUTES, readRoute } from './route';
import { type ThemePref, type ResolvedTheme, resolveTheme, systemPrefersDark } from './theme';

// Keep the shell independent of the browser storage adapter.
export type ShellStorage = {
  readFormats?(): import('../domain/preferences').PreferencesData['formats'] | undefined;
  dashboardOptions?(today: string): { revisionDays?: number | null; streak?: { current: number; longest: number } | null };
  WorkspaceTools?: import('react').ComponentType<{ today: string; onLogRevision?: (subject: string) => void }>;
  subscribeTheme?: (fn: (pref: ThemePref) => void) => () => void;
  Backup?: import('react').ComponentType;
  Focus?: import('react').ComponentType<{ active: boolean; pageLabel: string; publish: (sessions: Session[]) => void }>;
  readProfileTheme?(): ThemePref;
  saveProfileTheme?(theme: ThemePref): Promise<boolean>;
  loadProfileSample?(now: Date): Promise<boolean>;
  profileSummary?(): { description: string; confirm(): Promise<boolean> };
  load(): {
    theme: ThemePref; notice: string | null; sessions: Session[]; goalMinutes: number;
    loadFailed?: boolean; writable?: boolean; hasStudyToolsData?: boolean; backupPending?: boolean;
    exams?: Exam[]; examsReadable?: boolean;
  };
  verifyCsvSnapshot?(event?: StorageEvent): boolean;
  verifyProfileExport?(): Promise<boolean>;
  observePrimaryChange?(event: StorageEvent): boolean;
  verifyComparisonSnapshot?(shown: readonly Session[]): boolean;
  observeComparisonChange?(event: StorageEvent): boolean;
  resetConfirmed?(): 'success' | 'incomplete' | 'failed';
  retryBackupRemoval?(): boolean;
  savePublicTheme?(theme: ThemePref): boolean;
  saveTheme(theme: ThemePref): boolean;
  saveSessions(sessions: Session[]): boolean;
  saveGoal(goalMinutes: number): boolean;
  saveExams?(exams: Exam[]): boolean;
};

function sampleRestriction(data: ReturnType<ShellStorage['load']>) {
  if (!(data.writable ?? !data.loadFailed)) return 'Sample data is unavailable because storage cannot be updated.';
  if (!window.isSecureContext || typeof crypto.randomUUID !== 'function') return 'Sample data requires a secure browser connection with support for random IDs.';
  if (data.sessions.length || data.goalMinutes !== 600 || data.hasStudyToolsData) {
    return 'Sample data is available only with no sessions, exams or saved timer and the default 10-hour goal.';
  }
  return null;
}

// Undo a blocked traversal without overwriting either history entry.
export function useHashRoute(guard?: (resume: () => void) => boolean, available = AVAILABLE_ROUTES): Route | PublicRoute {
  const [route, setRoute] = useState(() => readRoute(location.hash, available));
  const guardRef = useRef(guard);
  useEffect(() => { guardRef.current = guard; });
  const shown = useRef(location.hash);
  useEffect(() => {
    let position = history.state?.tallyPosition ?? 0;
    const mark = () => history.replaceState({ ...history.state, tallyPosition: position }, '');
    mark();
    const sync = () => {
      const next = location.hash;
      const target = history.state?.tallyPosition ?? position + 1;
      const delta = target - position;
      if (next !== shown.current && delta && guardRef.current && !guardRef.current(() => history.go(delta))) {
        history.go(-delta);
        return;
      }
      position = target;
      if (history.state?.tallyPosition == null) mark();
      shown.current = next;
      setRoute(readRoute(next, available));
    };
    addEventListener('hashchange', sync);
    return () => removeEventListener('hashchange', sync);
  }, [available]);
  return route;
}

// Local date key that rolls over at local midnight and on return to the tab (5.3).
export function useToday(now: () => Date) {
  const [today, setToday] = useState(() => toDateKey(now()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timer);
      const t = now();
      setToday(toDateKey(t));
      timer = setTimeout(refresh, new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1).getTime() - t.getTime() + 50);
    };
    refresh();
    document.addEventListener('visibilitychange', refresh);
    addEventListener('focus', refresh);
    addEventListener('pageshow', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
      removeEventListener('focus', refresh);
      removeEventListener('pageshow', refresh);
    };
  }, [now]);
  function refreshToday() {
    const current = toDateKey(now());
    setToday(current);
    return current;
  }
  return { today, refreshToday };
}

export function useShell(storage: ShellStorage) {
  const [initial, setInitial] = useState(() => storage.load());
  const [pref, setPref] = useState<ThemePref>(initial.theme);
  useEffect(() => storage.subscribeTheme?.(setPref), [storage]);
  const [systemDark, setSystemDark] = useState(systemPrefersDark);
  const [themeNotice, setThemeNotice] = useState<string | null>(null);
  const themeAttempt = useRef(0);
  const [sessions, setSessions] = useState(initial.sessions);
  const [goalMinutes, setGoalMinutes] = useState(initial.goalMinutes);
  const [exams, setExams] = useState(initial.exams ?? []);
  const [writeNotice, setWriteNotice] = useState<string | null>(null);
  const [comparisonReadEpoch, setComparisonReadEpoch] = useState(0);
  const [csvReloadNeeded, setCsvReloadNeeded] = useState(() => storage.verifyCsvSnapshot?.() === false);
  const checkCsv = useCallback((event?: StorageEvent) => {
    const current = storage.verifyCsvSnapshot?.(event) ?? true;
    if (!current) setCsvReloadNeeded(true);
    return current;
  }, [storage]);

  useEffect(() => {
    if (!storage.verifyCsvSnapshot) return;
    const onStorage = (event: StorageEvent) => { checkCsv(event); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [storage, checkCsv]);

  // Device changes apply only in System (3.5.2).
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const query = matchMedia('(prefers-color-scheme: dark)');
    const sync = () => setSystemDark(query.matches);
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  const resolved = resolveTheme(pref, systemDark);

  const choose = useCallback(
    (next: ResolvedTheme) => {
      setPref(next);
      if (storage.saveProfileTheme) {
        const attempt = ++themeAttempt.current;
        setThemeNotice('Saving theme…');
        void storage.saveProfileTheme(next).catch(() => false).then(saved => {
          if (themeAttempt.current === attempt) {
            setThemeNotice(saved ? null : 'Tally could not verify your theme change. Reload to check the saved theme.');
          }
        });
        return;
      }
      // Keep the choice in memory when the write fails and say so.
      if (storage.saveTheme(next)) {
        setThemeNotice(null);
      } else {
        setComparisonReadEpoch(n => n + 1);
        const notice = storage.load().notice;
        setThemeNotice(notice && notice !== initial.notice
          ? notice
          : 'Your theme choice could not be saved. It applies until you close this tab.');
      }
    },
    [initial.notice, storage],
  );

  // Persist first; publish to the screen only once the write succeeded (6A: validate, propose, persist, publish).
  const saveSessions = useCallback(
    (next: Session[]) => {
      if (!storage.saveSessions(next)) {
        setComparisonReadEpoch(n => n + 1);
        const notice = storage.load().notice;
        setWriteNotice(notice && notice !== initial.notice ? notice : null);
        return false;
      }
      setWriteNotice(null);
      setSessions(next);
      return true;
    },
    [initial.notice, storage],
  );

  // Publish a verified snapshot without a second write through the legacy adapter.
  function publishGuardedSessions(next: Session[]) {
    setWriteNotice(null);
    setSessions(next);
  }

  // Present a goal proved by the isolated authority without writing through the default port.
  function publishGuardedGoal(next: number) {
    setWriteNotice(null);
    setGoalMinutes(next);
  }

  const saveGoal = useCallback(
    (next: number) => {
      if (!storage.saveGoal(next)) {
        setComparisonReadEpoch(n => n + 1);
        const notice = storage.load().notice;
        setWriteNotice(notice && notice !== initial.notice ? notice : null);
        return false;
      }
      setWriteNotice(null);
      setGoalMinutes(next);
      return true;
    },
    [initial.notice, storage],
  );

  // The isolated Add exam path has already verified its persisted list.
  function publishGuardedExams(next: Exam[]) {
    setWriteNotice(null);
    setExams(next);
  }

  const saveExams = useCallback(
    (next: Exam[]) => {
      if (!storage.saveExams?.(next)) {
        setComparisonReadEpoch(n => n + 1);
        const notice = storage.load().notice;
        setWriteNotice(notice && notice !== initial.notice ? notice : null);
        return false;
      }
      setWriteNotice(null);
      setExams(next);
      return true;
    },
    [initial.notice, storage],
  );

  // load() returns the adapter's cached snapshot, including conflicts detected on writes.
  const snapshot = storage.load();
  const sampleBlock = sampleRestriction({ ...snapshot, sessions, goalMinutes });

  function loadSample(now: Date) {
    if (sampleBlock || sampleRestriction(storage.load())) return false;
    if (storage.loadProfileSample) {
      return storage.loadProfileSample(now).then(ok => {
        if (ok) publishGuardedSessions(storage.load().sessions);
        return ok;
      }).catch(() => false);
    }
    const today = toDateKey(now);
    const records = sampleData.map(({ daysAgo, ...entry }) => ({
      ...entry, id: crypto.randomUUID(), createdAt: now.getTime(), studyDate: addDays(today, -daysAgo),
    }));
    return saveSessions(records);
  }

  function clearData(review?: ReturnType<NonNullable<ShellStorage['profileSummary']>>) {
    if (storage.profileSummary) {
      if (!review) return publishReset('failed');
      return review.confirm().catch(() => false).then(ok => publishReset(ok ? 'success' : 'failed'));
    }
    return publishReset(storage.resetConfirmed?.() ?? 'failed');
  }

  function publishReset(result: 'success' | 'incomplete' | 'failed') {
    setComparisonReadEpoch(n => n + 1);
    const next = storage.load();
    setInitial(next);
    if (result === 'failed') return result;
    setSessions(next.sessions);
    setGoalMinutes(next.goalMinutes);
    setExams(next.exams ?? []);
    setPref(next.theme);
    themeAttempt.current++;
    setThemeNotice(null);
    setWriteNotice(null);
    return result;
  }

  function retryBackup() {
    const removed = storage.retryBackupRemoval?.() ?? false;
    setComparisonReadEpoch(n => n + 1);
    setInitial(storage.load());
    return removed;
  }

  return {
    pref, resolved, choose, sessions, goalMinutes, saveSessions, publishGuardedSessions, saveGoal, publishGuardedGoal, exams, saveExams, publishGuardedExams,
    examsReadable: snapshot.examsReadable ?? true,
    sampleBlock, loadSample, clearData, retryBackup, comparisonReadEpoch, backupPending: snapshot.backupPending ?? false,
    loadFailed: initial.loadFailed ?? false,
    studyWritable: !initial.loadFailed && !snapshot.loadFailed && snapshot.writable !== false,
    // A partially recovered view can show rows without proving that the export is complete.
    csvGuard: { reloadNeeded: csvReloadNeeded, check: () => !csvReloadNeeded && checkCsv(), verify: storage.verifyProfileExport },
    csvReadable: !initial.loadFailed && !snapshot.loadFailed && snapshot.writable !== false,
    notices: [storage.profileSummary ? snapshot.notice : initial.notice, themeNotice, writeNotice].filter((n): n is string => !!n),
  };
}
