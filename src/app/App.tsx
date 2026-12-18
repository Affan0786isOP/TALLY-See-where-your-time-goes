import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { type Entry } from '../domain/entry';
import type { Session } from '../domain/session';
import { formatDuration, weekMinutes } from '../domain/week';
import { Dashboard } from '../features/dashboard/Dashboard';
import { GoalEditor } from '../features/dashboard/GoalEditor';
import { dayText, sessionLabel } from '../features/history/group';
import { History } from '../features/history/History';
import { type ExamMode, StudyTools } from '../features/tools/StudyTools';
import { SessionForm } from '../features/sessions/SessionForm';
import { Modal } from '../ui/Modal';
import { Logo } from '../ui/Logo';
import { ThemeToggle } from '../ui/ThemeToggle';
import { AVAILABLE_ROUTES, ROUTE_LABEL, hrefFor } from './route';
import { type ShellStorage, useHashRoute, useShell, useToday } from './state';
import { Home } from '../features/home/Home';
import type { Route } from './route';
import { shellStorage } from './shellStorage';

// Tabs are sticky only while the viewport is tall enough and text is not enlarged (4.10 B, MOB-07–08).
function useStickyTabs(): boolean {
  const measure = () => innerHeight >= 560 && parseFloat(getComputedStyle(document.documentElement).fontSize) <= 16;
  const [sticky, setSticky] = useState(measure);
  useEffect(() => {
    const sync = () => setSticky(measure());
    addEventListener('resize', sync);
    return () => removeEventListener('resize', sync);
  }, []);
  return sticky;
}

const realNow = () => new Date();

export function App({ storage = shellStorage, now = realNow }: { storage?: ShellStorage; now?: () => Date }) {
  const guardRef = useRef<ExitGuard | null>(null);
  const route = useHashRoute(resume => guardRef.current?.(resume) ?? true);
  const home = route === 'home';
  const previous = useRef(home);
  useEffect(() => {
    if (previous.current !== home) {
      window.scrollTo(0, 0);
      document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
      previous.current = home;
    }
  }, [home]);

  return home ? <Home storage={storage} /> :
    <StudyApp storage={storage} now={now} route={route} guardRef={guardRef} />;
}

type ExitGuard = (resume: () => void) => boolean;

function StudyApp({ storage, now, route, guardRef }: {
  storage: ShellStorage;
  now: () => Date;
  route: Route;
  guardRef: React.RefObject<ExitGuard | null>;
}) {
  const [entryOpen, setEntryOpen] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false);
  // What to do once a held exit is confirmed; non-null while the discard dialog shows (2.5).
  const [exit, setExit] = useState<null | (() => void)>(null);
  const [saved, setSaved] = useState<string | null>(null);
  // Session being edited (the form is open), shown in More actions, or awaiting delete confirmation (4.4 A).
  const [editing, setEditing] = useState<Session | null>(null);
  const [actions, setActions] = useState<Session | null>(null);
  const [removing, setRemoving] = useState<Session | null>(null);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [clearOpen, setClearOpen] = useState(false);
  // Which Study tools exam dialog is open; add and edit forms are guarded like the session form (2.5).
  const [examMode, setExamMode] = useState<ExamMode | null>(null);
  const [clearFailed, setClearFailed] = useState(false);
  const [retryConfirmed, setRetryConfirmed] = useState(false);
  const [sampleFailed, setSampleFailed] = useState(false);
  const [backupRetryFailed, setBackupRetryFailed] = useState(false);
  // Bumped when the data set is replaced wholesale so History drops filters that described the old data.
  const [epoch, setEpoch] = useState(0);
  // Bumped to drop an open exam form when a held exit is confirmed without leaving Study tools.
  const [toolsKey, setToolsKey] = useState(0);
  const dirty = useRef(false);
  const open = useRef(false);
  const examForm = examMode === 'add' || examMode === 'edit';
  useEffect(() => { open.current = entryOpen || goalOpen || examForm; }, [entryOpen, goalOpen, examForm]);

  const closeEditor = () => {
    dirty.current = false;
    open.current = false;
    setEditing(null);
    setEntryOpen(false);
    setGoalOpen(false);
    if (examMode) { setExamMode(null); setToolsKey((k) => k + 1); }
  };

  const focusDestination = useRef(false);
  useEffect(() => {
    guardRef.current = (resume) => {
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
    resolved, choose, sessions, goalMinutes, saveSessions, saveGoal, exams, saveExams, examsReadable, loadFailed, notices,
    sampleBlock, loadSample, clearData, backupPending, retryBackup,
  } = useShell(storage);
  const { today, refreshToday } = useToday(now);
  const stickyTabs = useStickyTabs();
  const navbar = useRef<HTMLElement>(null);
  useEffect(() => {
    const header = navbar.current;
    if (!header || !stickyTabs) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      const compact = String(!motion.matches && window.scrollY > 40);
      if (header.dataset.navbarCompact !== compact) header.dataset.navbarCompact = compact;
    };
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('pageshow', sync);
    motion.addEventListener('change', sync);
    return () => {
      window.removeEventListener('scroll', sync);
      window.removeEventListener('pageshow', sync);
      motion.removeEventListener('change', sync);
      delete header.dataset.navbarCompact;
    };
  }, [stickyTabs]);
  const dayBefore = removing ? sessions.filter((s) => s.studyDate === removing.studyDate).reduce((sum, s) => sum + s.minutes, 0) : 0;
  const locked = entryOpen || goalOpen || actions !== null || removing !== null || clearOpen || examMode !== null;
  useEffect(() => {
    if (focusDestination.current && !locked) {
      focusDestination.current = false;
      document.querySelector<HTMLElement>('main h1')?.focus();
    }
  }, [route, locked]);

  const onDirtyChange = useCallback((value: boolean) => { dirty.current = value; }, []);
  const onHold = useCallback((proceed: () => void) => setExit(() => proceed), []);
  const closeEntry = () => {
    const id = editing?.id;
    flushSync(closeEditor);
    // Modal restores focus to its opener; when that was a dialog already closed, fall back to the row.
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
    if (!dirty.current) closeGoal();
    else setExit(() => closeGoal);
  };
  const saveGoalEntry = (goal: number) => {
    if (!saveGoal(goal)) return false;
    setSaved(`Weekly goal saved · ${formatDuration(goal)}`);
    closeGoal();
    return true;
  };
  const startEdit = (session: Session) => {
    setSaved(null);
    setActions(null);
    setEditing(session);
    setEntryOpen(true);
  };
  const save = (entry: Entry) => {
    if (editing) {
      // Same record: identity and creation time never change (F2-06).
      const updated: Session = { id: editing.id, createdAt: editing.createdAt, ...entry };
      if (!saveSessions(sessions.map((s) => (s.id === editing.id ? updated : s)))) return false;
      setSaved(`Session updated · ${updated.subject} · ${formatDuration(updated.minutes)}`);
      closeEntry();
      return true;
    }
    if (!window.isSecureContext || typeof crypto.randomUUID !== 'function') return false;
    const session: Session = { id: crypto.randomUUID(), createdAt: now().getTime(), ...entry };
    if (!saveSessions([...sessions, session])) return false;
    setSaved(`Session saved · ${session.subject} · ${formatDuration(session.minutes)}`);
    closeEntry();
    if (route === 'history' && document.activeElement === document.body) {
      document.getElementById('history-search')?.focus();
    }
    return true;
  };
  const remove = (session: Session) => {
    // Next surviving row as displayed (a filter may hide some), else the previous one (focus target after deletion).
    const order = [...document.querySelectorAll<HTMLElement>('[data-edit]')].map((el) => el.dataset.edit!);
    const at = order.indexOf(session.id);
    const survivor = order[at + 1] ?? order[at - 1];
    if (!saveSessions(sessions.filter((s) => s.id !== session.id))) { setDeleteFailed(true); return; }
    flushSync(() => {
      setSaved(`Session deleted · ${session.subject} · ${formatDuration(session.minutes)}`);
      setRemoving(null);
      setDeleteFailed(false);
    });
    const target = survivor ? document.querySelector<HTMLElement>(`[data-edit="${survivor}"]`) : document.querySelector<HTMLElement>('.history-empty button, #history-search');
    target?.focus();
  };
  const cancelRemove = () => {
    const id = removing?.id;
    // The More actions dialog that opened this one is gone, so Modal cannot restore focus itself.
    flushSync(() => { setRemoving(null); setDeleteFailed(false); });
    document.querySelector<HTMLElement>(`[data-more="${id}"]`)?.focus();
  };

  // The sample button disables itself on success, so focus moves to the section heading instead of being lost.
  const focusDataHeading = () => document.getElementById('data-title')?.focus();
  const loadSampleEntry = () => {
    setSaved(null);
    const ok = loadSample(now());
    refreshToday();
    if (!ok) { setSampleFailed(true); return; }
    flushSync(() => {
      setSampleFailed(false);
      setEpoch((n) => n + 1);
      setSaved('Fictional sample data loaded · 3 sessions · Clear all data removes it');
    });
    focusDataHeading();
  };
  const clearEntry = () => {
    const result = clearData();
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
  const cancelClear = () => flushSync(() => { setClearOpen(false); setClearFailed(false); });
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
    document.title = `${ROUTE_LABEL[route]} · Tally`;
  }, [route]);

  return (
    <>
      <header ref={navbar} className={stickyTabs ? 'navbar tabs-sticky' : 'navbar'} inert={locked}>
        <div className="app-header">
          <a className="brand" href={hrefFor('dashboard')} aria-label="Tally, go to Dashboard">
            <Logo />
          </a>
          <ThemeToggle resolved={resolved} onChoose={choose} />
          <div className="dock">
            <button type="button" className="primary-button" onClick={() => {
              setSaved(null);
              setEntryOpen(true);
            }}>
              <svg width="19" height="19" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M3 10h14M10 3v14" />
              </svg>
              Add session
            </button>
          </div>
        </div>
        <nav className="tabs" aria-label="Primary" inert={locked}>
          {AVAILABLE_ROUTES.map((name) => (
            <a key={name} href={hrefFor(name)} aria-current={name === route ? 'page' : undefined}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                {name === 'dashboard' && <path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z" />}
                {name === 'history' && <path d="M3 5v5h5M3.5 10a9 9 0 1 1 1 7M12 7v5l3 2" />}
                {name === 'study-tools' && <path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14" />}
              </svg>
              {ROUTE_LABEL[name]}
            </a>
          ))}
        </nav>
      </header>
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
        <h1 tabIndex={-1}>{ROUTE_LABEL[route]}</h1>
        {route === 'dashboard' && (
          <Dashboard
            paused={locked}
            sessions={sessions} exams={exams} goalMinutes={goalMinutes} today={today} unavailable={loadFailed && sessions.length === 0}
            onEditGoal={() => { setSaved(null); setGoalOpen(true); }}
            data={{
              sampleBlock, sampleFailed, backupPending, backupRetryFailed,
              onLoadSample: loadSampleEntry,
              onClear: () => { setSaved(null); setClearOpen(true); },
              onRetryBackup: retryBackupEntry,
            }}
          />
        )}
        {route === 'study-tools' && (
          <StudyTools key={`tools-${epoch}-${toolsKey}`} exams={exams} readable={examsReadable} today={today} onSave={saveExams} paused={exit !== null}
            onEditor={setExamMode} onDirtyChange={onDirtyChange} onHold={onHold}
          />
        )}
        <History
          key={epoch}
          active={route === 'history'}
          sessions={sessions} today={today} unavailable={loadFailed && sessions.length === 0}
          onAdd={() => { setSaved(null); setEntryOpen(true); }}
          onEdit={startEdit} onMore={setActions}
        />
      </main>
      {entryOpen && (
        <SessionForm
          sessions={sessions} goalMinutes={goalMinutes} today={today} refreshToday={refreshToday}
          onSave={save} onCancel={cancel} onDirtyChange={onDirtyChange} paused={exit !== null} editing={editing ?? undefined}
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
          <h2 id="actions-title">{sessionLabel(actions)}</h2>
          <div className="actions-list">
            <button type="button" className="text-button" onClick={() => startEdit(actions)}>Edit session</button>
            <button type="button" className="text-button destructive" onClick={() => { setRemoving(actions); setActions(null); }}>Delete session</button>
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
              <span>{dayText(removing.studyDate)} · {formatDuration(removing.minutes)}</span>
            </p>
            <p>Day total: {formatDuration(dayBefore)} before, {formatDuration(dayBefore - removing.minutes)} after.</p>
            {deleteFailed && <p role="alert" className="form-error">The session could not be deleted. It is still saved.</p>}
            <div className="confirm-actions">
              <button type="button" className="text-button" onClick={cancelRemove}>Keep session</button>
              <button type="button" className="primary-button danger-button" onClick={() => remove(removing)}>Delete session</button>
            </div>
          </Modal>
      )}
      {clearOpen && (
        <Modal labelledBy="clear-title" className="confirm" onEscape={cancelClear}>
          <h2 id="clear-title">Clear all data?</h2>
          <p>This permanently deletes all Tally data in this browser, including sessions, saved study tools and any recovery backup. Your weekly goal returns to 10 hours and your theme to System. You cannot undo this.</p>
          {clearFailed && <p role="alert" className="form-error">
            {storage.load().writable === false
              ? storage.load().notice ?? 'Storage is read-only. Reload to check your data.'
              : 'Your data could not be cleared. It is still saved.'}
          </p>}
          <div className="confirm-actions">
            <button type="button" className="text-button" onClick={cancelClear}>Cancel</button>
            <button type="button" className="primary-button danger-button" onClick={clearEntry}>Clear all data</button>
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
