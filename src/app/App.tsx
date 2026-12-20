import { type ComponentType, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { type Entry } from '../domain/entry';
import { isExam, parseExams, type Exam } from '../domain/exam';
import { hasConflict, isSession, type Session } from '../domain/session';
import { weekMinutes } from '../domain/week';
import type { PeriodComparisonSource } from '../domain/periodComparison';
import { Dashboard } from '../features/dashboard/Dashboard';
import { HelpPanel } from '../features/help/HelpPanel';
import { GoalEditor } from '../features/dashboard/GoalEditor';
import { historyFormatters, sessionLabel } from '../features/history/group';
import { History } from '../features/history/History';
import { type ExamChange, type ExamMode, StudyTools } from '../features/tools/StudyTools';
import { SessionForm } from '../features/sessions/SessionForm';
import { Modal } from '../ui/Modal';
import { Navbar } from '../ui/Navbar';
import { AVAILABLE_ROUTES, hrefFor, ROUTE_LABEL, type Route } from './route';
import { type ShellStorage, useHashRoute, useShell, useToday } from './state';
import { Home } from '../features/home/Home';
import { shellStorage } from './shellStorage';

const realNow = () => new Date();
const focusFixtureRoutes: readonly Route[] = [...AVAILABLE_ROUTES, 'focus'];

type GuardedResult = { status: 'committed'; sessions: readonly Session[] } | { status: 'refused' };
type GuardedAddSession = (intent: Readonly<Session>) => Promise<GuardedResult>;
type GuardedChange = { kind: 'edit'; previous: Readonly<Session>; next: Readonly<Session> }
  | { kind: 'delete'; previous: Readonly<Session> };
type GuardedChangeSession = (intent: Readonly<GuardedChange>) => Promise<GuardedResult>;
type GuardedGoal = (intent: Readonly<{ previous: number; next: number }>) => Promise<
  { status: 'committed'; goalMinutes: number } | { status: 'refused' }
>;
type GuardedExamResult = { status: 'committed'; exams: readonly Exam[] } | { status: 'refused' };
type GuardedAddExam = (intent: Readonly<Exam>) => Promise<GuardedExamResult>;
type GuardedChangeExam = (intent: Readonly<ExamChange>) => Promise<GuardedExamResult>;

const sameExam = (left: Exam, right: Exam) => left.id === right.id && left.name === right.name
  && left.subject === right.subject && left.examDate === right.examDate;

function exactSession(left: Session, right: Session) {
  return left.id === right.id && left.createdAt === right.createdAt && left.studyDate === right.studyDate
    && left.subject === right.subject && left.topic === right.topic && left.minutes === right.minutes
    && left.confidence === right.confidence;
}

function guardedSnapshot(value: unknown, required: readonly Session[]): Session[] | null {
  if (!Array.isArray(value)) return null;
  const rows: unknown[] = [...value];
  if (!rows.every(isSession) || hasConflict(rows)) return null;
  const indexed = new Map(rows.map(row => [row.id.toLowerCase(), row]));
  if (indexed.size !== rows.length || !required.every(expected => {
    const row = indexed.get(expected.id.toLowerCase());
    return row && exactSession(row, expected);
  })) return null;
  return rows.map(row => ({ ...row }));
}

export function App({ storage = shellStorage, now = realNow, guardedAddSession, guardedChangeSession, guardedGoal, guardedAddExam, guardedChangeExam, focusFixture }: {
  storage?: ShellStorage;
  now?: () => Date;
  // The selected local profile supplies guarded writers. Original storage stays separate.
  // An adapter must settle by a bounded deadline and fence uncertain outcomes before retry.
  guardedAddSession?: GuardedAddSession;
  guardedChangeSession?: GuardedChangeSession;
  guardedGoal?: GuardedGoal;
  guardedAddExam?: GuardedAddExam;
  guardedChangeExam?: GuardedChangeExam;
  // Mount-time injection for an isolated fixture only; default boot never supplies it.
  // The surface owns its H1. No route flag or saved preference enables it.
  focusFixture?: ComponentType;
}) {
  const [FocusFixture] = useState(() => focusFixture);
  const availableRoutes = FocusFixture || storage.Focus ? focusFixtureRoutes : AVAILABLE_ROUTES;
  const [observedConflictStorage, setObservedConflictStorage] = useState<ShellStorage>();
  useEffect(() => {
    const observe = storage.observePrimaryChange;
    if (!observe) return;
    const onStorage = (event: StorageEvent) => {
      if (observe(event)) setObservedConflictStorage(storage);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [storage]);

  const [comparisonInvalidStorage, setComparisonInvalidStorage] = useState<ShellStorage>();
  useLayoutEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (storage.observeComparisonChange?.(event)) setComparisonInvalidStorage(storage);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [storage]);

  const guardRef = useRef<ExitGuard | null>(null);
  const route = useHashRoute(resume => guardRef.current?.(resume) ?? true, availableRoutes);
  const home = route === 'home' || route === 'about';
  const previous = useRef(route);
  useEffect(() => {
    if (previous.current !== route && (home || previous.current === 'home' || previous.current === 'about')) {
      window.scrollTo(0, 0);
      document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
    }
    previous.current = route;
  }, [home, route]);

  return home ? <Home route={route} storage={storage} /> :
    <StudyApp storage={storage} now={now} route={route} guardRef={guardRef} guardedAddSession={guardedAddSession} guardedChangeSession={guardedChangeSession} guardedGoal={guardedGoal} guardedAddExam={guardedAddExam} guardedChangeExam={guardedChangeExam}
      observedPeerChange={observedConflictStorage === storage} comparisonPeerChange={comparisonInvalidStorage === storage} FocusFixture={FocusFixture} availableRoutes={availableRoutes} />;
}

type ExitGuard = (resume: () => void) => boolean;

function useComparisonRead(storage: ShellStorage, sessions: readonly Session[], eligible: boolean, epoch: number): PeriodComparisonSource {
  const [verified, setVerified] = useState<{ storage: ShellStorage; sessions: readonly Session[]; epoch: number } | null>(null);
  useLayoutEffect(() => {
    if (!eligible || !storage.verifyComparisonSnapshot) return;
    const view = { storage, sessions, epoch };
    let attempt = 0;
    const refresh = () => {
      const ticket = ++attempt;
      const matches = () => storage.verifyComparisonSnapshot?.(sessions);
      if (!storage.verifyProfileExport) return setVerified(matches() ? view : null);
      setVerified(null);
      void storage.verifyProfileExport().catch(() => false).then(valid => {
        if (ticket === attempt && valid && matches()) setVerified(view);
      });
    };
    const onVisibility = () => { if (document.visibilityState === 'visible') refresh(); };
    refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      attempt++;
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [storage, sessions, eligible, epoch]);
  return eligible && verified?.storage === storage && verified.sessions === sessions && verified.epoch === epoch
    ? { kind: 'confirmed-sessions', sessions }
    : { kind: 'unavailable' };
}

function StudyApp({ storage, now, route, guardRef, guardedAddSession, guardedChangeSession, guardedGoal, guardedAddExam, guardedChangeExam, observedPeerChange, comparisonPeerChange, FocusFixture, availableRoutes }: {
  storage: ShellStorage;
  now: () => Date;
  route: Route;
  guardRef: React.RefObject<ExitGuard | null>;
  observedPeerChange: boolean;
  comparisonPeerChange: boolean;
  guardedAddSession?: GuardedAddSession;
  guardedChangeSession?: GuardedChangeSession;
  guardedGoal?: GuardedGoal;
  guardedAddExam?: GuardedAddExam;
  guardedChangeExam?: GuardedChangeExam;
  FocusFixture?: ComponentType;
  availableRoutes: readonly Route[];
}) {
  const [entryOpen, setEntryOpen] = useState(false);
  const [initialSubject, setInitialSubject] = useState<string>();
  const [goalOpen, setGoalOpen] = useState(false);
  // What to do once a held exit is confirmed; non-null while the discard dialog shows (2.5).
  const [exit, setExit] = useState<null | (() => void)>(null);
  const [saved, setSaved] = useState<string | null>(null);
  // Session being edited (the form is open), shown in More actions, or awaiting delete confirmation (4.4 A).
  const [editing, setEditing] = useState<Session | null>(null);
  const [actions, setActions] = useState<Session | null>(null);
  const [removing, setRemoving] = useState<Session | null>(null);
  const [deleteFailed, setDeleteFailed] = useState<boolean | 'unconfirmed'>(false);
  const [deletePending, setDeletePending] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  const [clearReview, setClearReview] = useState<ReturnType<NonNullable<ShellStorage['profileSummary']>>>();
  // Which Study tools exam dialog is open; add and edit forms are guarded like the session form (2.5).
  const [examMode, setExamMode] = useState<ExamMode | null>(null);
  const [clearFailed, setClearFailed] = useState(false);
  const [dataPending, setDataPending] = useState(false);
  const [retryConfirmed, setRetryConfirmed] = useState(false);
  const [sampleFailed, setSampleFailed] = useState(false);
  const [backupRetryFailed, setBackupRetryFailed] = useState(false);
  // Bumped when the data set is replaced wholesale so History drops filters that described the old data.
  const [epoch, setEpoch] = useState(0);
  // Bumped to drop an open exam form when a held exit is confirmed without leaving Study tools.
  const [toolsKey, setToolsKey] = useState(0);
  const dirty = useRef(false);
  const open = useRef(false);
  const guardedEditor = useRef<symbol | null>(null);
  const guardedPending = useRef<symbol | null>(null);
  const guardedUnconfirmed = useRef<symbol | null>(null);
  const authority = useRef({ storage, route, guardedAddSession, guardedChangeSession, guardedGoal, guardedAddExam, guardedChangeExam });
  const editorAuthority = useRef<typeof authority.current | null>(null);
  const examScope = useRef<{ context: typeof authority.current; mode: ExamMode; marker: symbol; unconfirmed: boolean } | null>(null);
  const changeExamEditor = useCallback((mode: ExamMode | null) => {
    const context = authority.current;
    examScope.current = mode && (mode === 'add' ? context.guardedAddExam : context.guardedChangeExam)
      ? { context, mode, marker: Symbol('guarded exam operation'), unconfirmed: false } : null;
    setExamMode(mode);
  }, []);
  useLayoutEffect(() => { authority.current = { storage, route, guardedAddSession, guardedChangeSession, guardedGoal, guardedAddExam, guardedChangeExam }; }, [storage, route, guardedAddSession, guardedChangeSession, guardedGoal, guardedAddExam, guardedChangeExam]);
  useLayoutEffect(() => () => {
    guardedEditor.current = null;
    editorAuthority.current = null;
    guardedPending.current = null;
    guardedUnconfirmed.current = null;
    examScope.current = null;
  }, []);
  const examForm = examMode === 'add' || examMode === 'edit';
  useEffect(() => { open.current = entryOpen || goalOpen || examForm; }, [entryOpen, goalOpen, examForm]);

  const coachOpener = useRef(false);
  const closeEditor = () => {
    coachOpener.current = false;
    dirty.current = false;
    open.current = false;
    guardedEditor.current = null;
    editorAuthority.current = null;
    guardedUnconfirmed.current = null;
    setEditing(null);
    setInitialSubject(undefined);
    setEntryOpen(false);
    setGoalOpen(false);
    if (examMode) { changeExamEditor(null); setToolsKey((k) => k + 1); }
  };

  const previousStudyRoute = useRef(route);
  const focusDestination = useRef(route === 'focus');
  useEffect(() => {
    guardRef.current = (resume) => {
      if (guardedPending.current !== null || dataPending) return false;
      if (!open.current) {
        if (document.querySelector('[role="dialog"]')) {
          focusDestination.current = true;
          setActions(null);
          setRemoving(null);
          setDeleteFailed(false);
          setClearOpen(false);
          setClearFailed(false);
        }
        return true;
      }
      if (dirty.current) {
        setExit(() => () => { closeEditor(); resume(); });
        return false;
      }
      closeEditor();
      return true;
    };
    return () => { guardRef.current = null; };
  });
  const {
    resolved, choose, sessions, goalMinutes, saveSessions, publishGuardedSessions, saveGoal, publishGuardedGoal, exams, saveExams, publishGuardedExams, examsReadable, loadFailed, studyWritable, csvReadable, csvGuard, notices,
    sampleBlock, loadSample, clearData, backupPending, retryBackup, comparisonReadEpoch,
  } = useShell(storage);
  const partialSessionRecovery = loadFailed && sessions.length > 0;
  const formats = storage.readFormats?.();
  const historyFormat = historyFormatters(formats?.date, formats?.duration);
  const formatDuration = historyFormat.minutes;
  const comparison = useComparisonRead(storage, sessions,
    route === 'dashboard' && (!!storage.profileSummary || (!guardedAddSession && !guardedChangeSession && !guardedGoal && !guardedAddExam && !guardedChangeExam)) && !comparisonPeerChange && studyWritable && !loadFailed && !backupPending, comparisonReadEpoch);
  // Export availability does not authorize a write.
  const canLogSession = studyWritable && !observedPeerChange
    && window.isSecureContext && typeof crypto.randomUUID === 'function';
  const { today, refreshToday } = useToday(now);
  const dayBefore = removing ? sessions.filter((s) => s.studyDate === removing.studyDate).reduce((sum, s) => sum + s.minutes, 0) : 0;
  const locked = entryOpen || goalOpen || actions !== null || removing !== null || clearOpen || examMode !== null;
  useEffect(() => {
    const previous = previousStudyRoute.current;
    previousStudyRoute.current = route;
    if (previous !== route && (route === 'focus' || previous === 'focus')) focusDestination.current = true;
    // The Dashboard’s Manage exams link unmounts on entry to Study tools.
    // Recover lost focus without taking it from a still-focused tab or drawer opener.
    const lostExamLinkFocus = previous === 'dashboard' && route === 'study-tools'
      && document.activeElement === document.body;
    if ((focusDestination.current || lostExamLinkFocus) && !locked) {
      focusDestination.current = false;
      document.querySelector<HTMLElement>('main h1')?.focus();
    }
  }, [route, locked]);

  const onDirtyChange = useCallback((value: boolean) => { dirty.current = value; }, []);
  const onHold = useCallback((proceed: () => void) => setExit(() => proceed), []);
  const closeEntry = () => {
    const id = editing?.id;
    const fromCoach = coachOpener.current;
    flushSync(closeEditor);
    if (fromCoach) {
      (document.getElementById('lumi-entry') ?? document.querySelector<HTMLElement>('main h1'))?.focus();
      return;
    }
    if (initialSubject !== undefined) {
      const opener = document.getElementById('log-revision');
      // A save can clear this reminder; a peer change can hide its action.
      const target = opener?.dataset.revisionSubject === initialSubject ? opener
        : document.getElementById('revise-title') ?? document.querySelector<HTMLElement>('main h1');
      target?.focus();
      return;
    }
    // When saving removes the opener, focus the updated week or the edited row.
    if (!id && document.activeElement === document.body) document.getElementById('week-title')?.focus();
    if (id && document.activeElement === document.body) {
      const row = document.querySelector<HTMLElement>(`[data-edit="${id}"]`);
      (row ?? document.getElementById('history-search'))?.focus();
    }
  };
  const cancel = () => {
    if (!dirty.current) closeEntry();
    else setExit(() => closeEntry);
  };
  const closeGoal = () => flushSync(closeEditor);
  const cancelGoal = () => {
    if (guardedPending.current !== null) return;
    if (!dirty.current) closeGoal();
    else setExit(() => closeGoal);
  };
  const openGoal = () => {
    guardedEditor.current = guardedGoal ? Symbol('guarded goal editor') : null;
    editorAuthority.current = guardedGoal ? authority.current : null;
    guardedUnconfirmed.current = null;
    setSaved(null);
    setGoalOpen(true);
  };
  const showGoal = (goal: number) => {
    setSaved(`Weekly goal saved · ${formatDuration(goal)}`);
    closeGoal();
  };
  const saveGuardedGoal = async (editor: symbol, goal: number) => {
    if (guardedPending.current !== null) return false;
    if (guardedUnconfirmed.current === editor) throw new Error('The prior goal save still needs verification.');
    const context = authority.current;
    guardedPending.current = editor;
    try {
      if (editorAuthority.current !== context || !context.guardedGoal) throw new Error('Guarded goal is unavailable.');
      const result = await context.guardedGoal(Object.freeze({ previous: goalMinutes, next: goal }));
      if (guardedEditor.current !== editor) return false;
      if (authority.current !== context) throw new Error('This editor is no longer current.');
      if (result.status === 'refused') return false;
      if (result.status !== 'committed' || result.goalMinutes !== goal) throw new Error('The committed goal was not verified.');
      publishGuardedGoal(goal);
      showGoal(goal);
      return true;
    } catch (error) {
      if (guardedEditor.current === editor) guardedUnconfirmed.current = editor;
      throw error;
    } finally {
      if (guardedPending.current === editor) guardedPending.current = null;
    }
  };
  const saveGoalEntry = (goal: number) => {
    if (guardedEditor.current !== null) return saveGuardedGoal(guardedEditor.current, goal);
    if (!saveGoal(goal)) return false;
    showGoal(goal);
    return true;
  };
  const submitGuardedExam = async (mode: ExamMode, required: readonly Exam[],
    commit: (context: typeof authority.current) => Promise<GuardedExamResult>) => {
    if (guardedPending.current !== null) return false;
    const scope = examScope.current;
    if (!scope || scope.mode !== mode || scope.unconfirmed || scope.context !== authority.current) {
      throw new Error('Guarded exam operation is unavailable for this editor.');
    }
    guardedPending.current = scope.marker;
    try {
      const result = await commit(scope.context);
      if (examScope.current !== scope) return false;
      if (scope.context !== authority.current) throw new Error('This editor is no longer current.');
      if (result.status === 'refused') return false;
      const rows = result.status === 'committed' ? parseExams(result.exams) : null;
      if (!rows || rows.length !== required.length || new Set(rows.map(row => row.id.toLowerCase())).size !== rows.length
        || !required.every(item => rows.some(row => sameExam(row, item)))) {
        throw new Error('The committed exam list could not be verified.');
      }
      publishGuardedExams(rows.map(row => ({ ...row })));
      return true;
    } catch (error) {
      if (examScope.current === scope) scope.unconfirmed = true;
      throw error;
    } finally {
      if (guardedPending.current === scope.marker) guardedPending.current = null;
    }
  };
  const saveGuardedExam = (exam: Exam) => submitGuardedExam('add', [...exams, exam], async context => {
    if (!context.guardedAddExam || !isExam(exam)) throw new Error('Guarded exam add is unavailable.');
    return context.guardedAddExam(Object.freeze({ ...exam }));
  });
  const changeGuardedExam = (intent: ExamChange) => {
    const expected = intent.kind === 'edit'
      ? exams.map(exam => exam.id === intent.previous.id ? intent.next : exam)
      : exams.filter(exam => exam.id !== intent.previous.id);
    return submitGuardedExam(intent.kind, expected, async context => {
      if (!context.guardedChangeExam || !isExam(intent.previous)
        || (intent.kind === 'edit' && (!isExam(intent.next) || intent.next.id !== intent.previous.id))) {
        throw new Error('Guarded exam change is unavailable.');
      }
      if (!exams.some(exam => sameExam(exam, intent.previous))) return { status: 'refused' };
      const previous = Object.freeze({ ...intent.previous });
      return context.guardedChangeExam(intent.kind === 'edit'
        ? Object.freeze({ kind: 'edit', previous, next: Object.freeze({ ...intent.next }) })
        : Object.freeze({ kind: 'delete', previous }));
    });
  };
  const openAdd = (subject?: string) => {
    if (guardedPending.current !== null) return;
    // Keep the original mode for this editor; rebinding the prop must never fall back to a default write.
    guardedEditor.current = guardedAddSession ? Symbol('guarded add editor') : null;
    editorAuthority.current = guardedAddSession ? authority.current : null;
    guardedUnconfirmed.current = null;
    setInitialSubject(subject);
    setSaved(null);
    setEntryOpen(true);
  };
  const startAdd = () => openAdd();
  const startEdit = (session: Session) => {
    if (guardedPending.current !== null) return;
    guardedEditor.current = guardedChangeSession ? Symbol('guarded edit editor') : null;
    editorAuthority.current = guardedChangeSession ? authority.current : null;
    guardedUnconfirmed.current = null;
    setSaved(null);
    setActions(null);
    setEditing(session);
    setInitialSubject(undefined);
    setEntryOpen(true);
  };
  const showAdded = (session: Session) => {
    setSaved(`Session saved · ${session.subject} · ${formatDuration(session.minutes)}`);
    closeEntry();
    if (route === 'history' && document.activeElement === document.body) {
      document.getElementById('history-search')?.focus();
    }
  };
  const submitGuarded = async (editor: symbol, call: (context: typeof authority.current) => Promise<GuardedResult>,
    required: readonly Session[], onCommitted: () => void, absentId?: string) => {
    if (guardedPending.current !== null) return false;
    if (guardedUnconfirmed.current === editor) throw new Error('The prior write still needs verification.');
    const context = authority.current;
    guardedPending.current = editor;
    try {
      if (editorAuthority.current !== context) throw new Error('This editor is no longer current.');
      const result = await call(context);
      if (guardedEditor.current !== editor) return false;
      if (authority.current !== context) throw new Error('This editor is no longer current.');
      if (result.status === 'refused') return false;
      if (result.status !== 'committed') throw new Error('Save confirmation is unavailable.');
      // Reject omitted survivors, changed required values, and a deletion that still contains its target.
      const next = guardedSnapshot(result.sessions, required);
      if (!next || (absentId && next.some(row => row.id.toLowerCase() === absentId.toLowerCase()))) {
        throw new Error('The authoritative session snapshot could not be verified.');
      }
      publishGuardedSessions(next);
      onCommitted();
      return true;
    } catch (error) {
      if (guardedEditor.current === editor) guardedUnconfirmed.current = editor;
      throw error;
    } finally {
      if (guardedPending.current === editor) guardedPending.current = null;
    }
  };
  const saveGuarded = (session: Session, editor: symbol) => submitGuarded(editor, async context => {
    if (!context.guardedAddSession || !isSession(session)) throw new Error('Guarded add is unavailable for this editor.');
    return context.guardedAddSession(Object.freeze({ ...session }));
  }, [...sessions, session], () => showAdded(session));

  const changeGuarded = (editor: symbol, intent: GuardedChange, required: readonly Session[],
    onCommitted: () => void) => submitGuarded(editor, async context => {
    if (!context.guardedChangeSession || !isSession(intent.previous)
      || (intent.kind === 'edit' && !isSession(intent.next))) throw new Error('Guarded change is unavailable for this editor.');
    const previous = Object.freeze({ ...intent.previous });
    return context.guardedChangeSession(intent.kind === 'edit'
      ? Object.freeze({ kind: 'edit', previous, next: Object.freeze({ ...intent.next }) })
      : Object.freeze({ kind: 'delete', previous }));
  }, required, onCommitted, intent.kind === 'delete' ? intent.previous.id : undefined);
  const save = (entry: Entry) => {
    if (editing) {
      // Same record: identity and creation time never change (F2-06).
      const updated: Session = { id: editing.id, createdAt: editing.createdAt, ...entry };
      const rows = sessions.map((s) => (s.id === editing.id ? updated : s));
      const complete = () => {
        setSaved(`Session updated · ${updated.subject} · ${formatDuration(updated.minutes)}`);
        closeEntry();
      };
      if (guardedEditor.current !== null) return changeGuarded(guardedEditor.current,
        { kind: 'edit', previous: editing, next: updated }, rows, complete);
      if (!saveSessions(rows)) return false;
      complete();
      return true;
    }
    if (!window.isSecureContext || typeof crypto.randomUUID !== 'function') return false;
    const session: Session = { id: crypto.randomUUID(), createdAt: now().getTime(), ...entry };
    if (guardedEditor.current !== null) return saveGuarded(session, guardedEditor.current);
    if (!saveSessions([...sessions, session])) return false;
    showAdded(session);
    return true;
  };
  const startRemove = (session: Session) => {
    guardedEditor.current = guardedChangeSession ? Symbol('guarded delete confirmation') : null;
    editorAuthority.current = guardedChangeSession ? authority.current : null;
    guardedUnconfirmed.current = null;
    setRemoving(session);
    setActions(null);
  };
  const remove = (session: Session) => {
    // Next surviving row as displayed (a filter may hide some), else the previous one (focus target after deletion).
    const order = [...document.querySelectorAll<HTMLElement>('[data-edit]')].map((el) => el.dataset.edit!);
    const at = order.indexOf(session.id);
    const survivor = order[at + 1] ?? order[at - 1];
    const rows = sessions.filter((s) => s.id !== session.id);
    const complete = () => {
      flushSync(() => {
        setSaved(`Session deleted · ${session.subject} · ${formatDuration(session.minutes)}`);
        setRemoving(null);
        setDeleteFailed(false);
        setDeletePending(false);
      });
      const target = survivor ? document.querySelector<HTMLElement>(`[data-edit="${survivor}"]`) : document.querySelector<HTMLElement>('.history-empty button, #history-search');
      target?.focus();
    };
    if (guardedEditor.current !== null) {
      if (guardedPending.current !== null || guardedUnconfirmed.current === guardedEditor.current) return;
      setDeletePending(true);
      void changeGuarded(guardedEditor.current, { kind: 'delete', previous: session }, rows, complete)
        .then(confirmed => { if (!confirmed) setDeleteFailed(true); },
          () => setDeleteFailed('unconfirmed'))
        .finally(() => setDeletePending(false));
      return;
    }
    if (!saveSessions(rows)) { setDeleteFailed(true); return; }
    complete();
  };
  const cancelRemove = () => {
    if (guardedPending.current !== null) return;
    const id = removing?.id;
    guardedEditor.current = null;
    editorAuthority.current = null;
    guardedUnconfirmed.current = null;
    // The More actions dialog that opened this one is gone, so Modal cannot restore focus itself.
    flushSync(() => { setRemoving(null); setDeleteFailed(false); });
    document.querySelector<HTMLElement>(`[data-more="${id}"]`)?.focus();
  };

  // A successful sample load replaces the first-session card. Focus the updated week.
  const focusDataHeading = () => document.getElementById('data-title')?.focus();
  const loadSampleEntry = async () => {
    if (dataPending) return;
    setSaved(null);
    const action = loadSample(now());
    if (action instanceof Promise) setDataPending(true);
    const ok = action instanceof Promise ? await action : action;
    setDataPending(false);
    refreshToday();
    if (!ok) { setSampleFailed(true); return; }
    flushSync(() => {
      setSampleFailed(false);
      setEpoch((n) => n + 1);
      setSaved('Fictional sample data loaded · 3 sessions · Clear all data removes it');
    });
    document.getElementById('week-title')?.focus();
  };
  const clearEntry = async () => {
    if (dataPending) return;
    const action = clearData(clearReview);
    if (action instanceof Promise) setDataPending(true);
    const result = action instanceof Promise ? await action : action;
    setDataPending(false);
    if (result === 'failed') { setClearFailed(true); return; }
    // An incomplete reset is not a success: the leftover backup is reported by the Dashboard, not here.
    flushSync(() => {
      setClearOpen(false);
      setClearFailed(false);
      setRetryConfirmed(result === 'incomplete');
      setSampleFailed(false);
      setBackupRetryFailed(false);
      setEpoch((n) => n + 1);
      setSaved(result === 'success' ? 'All data cleared · Weekly goal back to 10 h' : null);
    });
    if (document.activeElement === document.body) focusDataHeading();
  };
  const cancelClear = () => {
    if (!dataPending) flushSync(() => { setClearOpen(false); setClearFailed(false); });
  };
  const retryBackupEntry = () => {
    if (!retryConfirmed) {
      setSaved(null);
      setClearOpen(true);
      return;
    }
    const ok = retryBackup();
    flushSync(() => {
      setBackupRetryFailed(!ok);
      setSaved(ok ? 'Recovery backup removed' : null);
    });
    // The retry button disappears once nothing is left to retry.
    if (document.activeElement === document.body) focusDataHeading();
  };

  const changes = editing || goalOpen || examMode === 'edit';

  useEffect(() => {
    if (!storage.Focus) document.title = `${ROUTE_LABEL[route]} · Tally`;
  }, [route, storage.Focus]);

  return (
    <>
      <Navbar route={route} resolved={resolved} onChoose={choose} locked={locked}
        studyRoutes={availableRoutes} onAdd={startAdd} />
      <div className="notices" role="status">
        {notices.map((text) => (
          <p key={text} className="notice">
            {text}
          </p>
        ))}
        {saved && (
          <p className="notice notice-success">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            {saved}
          </p>
        )}
      </div>
      <main className="page" inert={locked}>
        {route === 'focus' && FocusFixture ? <FocusFixture /> : route !== 'focus' || !storage.Focus
          ? <h1 tabIndex={-1}>{ROUTE_LABEL[route]}</h1> : null}
        {storage.Focus && <storage.Focus pageLabel={ROUTE_LABEL[route]} active={route === 'focus'} publish={publishGuardedSessions} />}
        {partialSessionRecovery && (route === 'dashboard' || route === 'history') && (
          <p className="muted">
            {route === 'dashboard'
              ? 'Some saved sessions could not be recovered. Progress and summaries use only recovered sessions.'
              : 'Some saved sessions could not be recovered. Only recovered sessions are shown.'}
          </p>
        )}
        {route === 'dashboard' && (
          <Dashboard
            formats={formats}
            {...storage.dashboardOptions?.(today)}
            paused={locked}
            partialSessionRecovery={partialSessionRecovery}
            comparison={comparison} verifiedExams={examsReadable && !observedPeerChange}
            sessions={sessions} exams={exams} goalMinutes={goalMinutes} today={today} unavailable={loadFailed && sessions.length === 0} csvReadable={csvReadable} csvGuard={csvGuard}
            onAdd={canLogSession ? startAdd : undefined}
            onEditGoal={openGoal}
            onCoachLog={canLogSession && examsReadable ? subject => {
              coachOpener.current = true;
              openAdd(subject);
            } : undefined}
            onLogRevision={canLogSession ? openAdd : undefined}
            data={{
              separateProfile: !!storage.profileSummary, Backup: storage.Backup,
              sampleBlock: dataPending ? 'Saving changes…' : sampleBlock, sampleFailed, backupPending, backupRetryFailed,
              onLoadSample: loadSampleEntry,
              onClear: () => { setSaved(null); setClearReview(storage.profileSummary?.()); setClearOpen(true); },
              onRetryBackup: retryBackupEntry,
            }}
          />
        )}
        {route === 'study-tools' && (
          <StudyTools key={`tools-${epoch}-${toolsKey}`} exams={exams} readable={examsReadable} today={today} onSave={saveExams} onGuardedAdd={guardedAddExam ? saveGuardedExam : undefined}
            onGuardedChange={guardedChangeExam ? changeGuardedExam : undefined} paused={exit !== null}
            onEditor={changeExamEditor} onDirtyChange={onDirtyChange} onHold={onHold}
          />
        )}
        <History
          formats={formats}
          key={epoch}
          active={route === 'history'}
          partialSessionRecovery={partialSessionRecovery}
          sessions={sessions} today={today} unavailable={loadFailed && sessions.length === 0} csvReadable={csvReadable} csvGuard={csvGuard}
          onAdd={startAdd}
          onEdit={startEdit} onMore={setActions}
        />
        {route === 'study-tools' && storage.WorkspaceTools && (
          <storage.WorkspaceTools today={today} onLogRevision={canLogSession ? openAdd : undefined} />
        )}
        <HelpPanel key={route} separateProfile={!!storage.profileSummary} />
        <footer className="study-footer"><a href={hrefFor('about')}>About TALLY</a></footer>
      </main>
      {entryOpen && (
        <SessionForm
          sessions={sessions} goalMinutes={goalMinutes} today={today} refreshToday={refreshToday}
          onSave={save} onCancel={cancel} onDirtyChange={onDirtyChange} paused={exit !== null} editing={editing ?? undefined}
          initialSubject={initialSubject} observedPeerChange={observedPeerChange && !(editing ? guardedChangeSession : guardedAddSession)}
        />
      )}
      {goalOpen && (
        <GoalEditor
          goalMinutes={goalMinutes} studied={weekMinutes(sessions, today)} onSave={saveGoalEntry}
          onCancel={cancelGoal} onDirtyChange={onDirtyChange} paused={exit !== null}
        />
      )}
      {actions && (
        <Modal labelledBy="actions-title" className="confirm actions" onEscape={() => setActions(null)}>
          <h2 id="actions-title">{sessionLabel(actions, historyFormat)}</h2>
          <div className="actions-list">
            <button type="button" className="text-button" onClick={() => startEdit(actions)}>Edit session</button>
            <button type="button" className="text-button destructive" onClick={() => startRemove(actions)}>Delete session</button>
            <button type="button" className="text-button" onClick={() => setActions(null)}>Cancel</button>
          </div>
        </Modal>
      )}
      {removing && (
          <Modal labelledBy="delete-title" className="confirm" onEscape={cancelRemove}>
            <h2 id="delete-title">Delete this session?</h2>
            <p className="delete-what">
              <strong>{removing.subject}</strong>
              {removing.topic && <span>{removing.topic}</span>}
              <span>{historyFormat.date(removing.studyDate)} · {formatDuration(removing.minutes)}</span>
            </p>
            <p>Day total: {formatDuration(dayBefore)} before, {formatDuration(dayBefore - removing.minutes)} after.</p>
            {deleteFailed && <p role="alert" className="form-error">{deleteFailed === 'unconfirmed'
              ? 'Deletion could not be verified. Close this confirmation and reload to check your data.'
              : guardedChangeSession ? 'This deletion was not applied. Reload to check the saved session.'
                : 'The session could not be deleted. It is still saved.'}</p>}
            <div className="confirm-actions">
              <button type="button" className="text-button" disabled={deletePending} onClick={cancelRemove}>Keep session</button>
              <button type="button" className="primary-button danger-button" disabled={deletePending || deleteFailed === 'unconfirmed'} onClick={() => remove(removing)}>Delete session</button>
            </div>
          </Modal>
      )}
      {clearOpen && (
        <Modal labelledBy="clear-title" className="confirm" onEscape={cancelClear}>
          <h2 id="clear-title">Clear all data?</h2>
          {clearReview
            ? <p>This permanently clears the selected profile ({clearReview.description}). Your original profile stays separate. The weekly goal returns to 10 hours and the theme to System. You cannot undo this.</p>
            : <p>This permanently deletes the original profile’s sessions, saved study tools and any recovery backup. A separate local copy stays in place. Your weekly goal returns to 10 hours and your theme to System. You cannot undo this.</p>}
          {clearFailed && <p role="alert" className="form-error">
            {clearReview ? 'The reset could not be confirmed. Cancel and check the profile before trying again.'
              : storage.load().writable === false
              ? storage.load().notice ?? 'Storage is read-only. Reload to check your data.'
              : 'Your data could not be cleared. It is still saved.'}
          </p>}
          <div className="confirm-actions">
            <button type="button" className="text-button" disabled={dataPending} onClick={cancelClear}>Cancel</button>
            <button type="button" className="primary-button danger-button" disabled={dataPending || (!!clearReview && clearFailed)} onClick={clearEntry}>{dataPending ? 'Clearing…' : 'Clear all data'}</button>
          </div>
        </Modal>
      )}
      {exit && createPortal(
        <Modal labelledBy="discard-title" className="confirm" onEscape={() => setExit(null)}>
          <h2 id="discard-title">{changes ? 'Discard changes?' : `Discard this ${examMode === 'add' ? 'exam' : 'session'}?`}</h2>
          <p>{changes ? 'Your changes have not been saved.' : 'Your entry has not been saved.'}</p>
          <div className="confirm-actions">
            <button type="button" className="text-button" onClick={() => setExit(null)}>Keep editing</button>
            <button type="button" className="primary-button" onClick={() => { const go = exit; setExit(null); go(); }}>Discard</button>
          </div>
        </Modal>,
        document.body,
      )}
    </>
  );
}
