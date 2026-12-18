import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { type Entry } from '../domain/entry';
import type { Session } from '../domain/session';
import { formatDuration, weekMinutes } from '../domain/week';
import { Dashboard } from '../features/dashboard/Dashboard';
import { GoalEditor } from '../features/dashboard/GoalEditor';
import { dayText, sessionLabel } from '../features/history/group';
import { History } from '../features/history/History';
import { SessionForm } from '../features/sessions/SessionForm';
import { Modal } from '../ui/Modal';
import { Logo } from '../ui/Logo';
import { ThemeToggle } from '../ui/ThemeToggle';
import { AVAILABLE_ROUTES, ROUTE_LABEL, hrefFor } from './route';
import { type ShellStorage, useHashRoute, useShell, useToday } from './state';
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
  const dirty = useRef(false);
  const open = useRef(false);
  useEffect(() => { open.current = entryOpen || goalOpen; }, [entryOpen, goalOpen]);

  const closeEditor = () => {
    dirty.current = false;
    open.current = false;
    setEditing(null);
    setEntryOpen(false);
    setGoalOpen(false);
  };

  const route = useHashRoute((resume) => {
    if (!open.current) return true;
    if (dirty.current) {
      setExit(() => () => { closeEditor(); resume(); });
      return false;
    }
    closeEditor();
    return true;
  });
  const { pref, resolved, choose, sessions, goalMinutes, saveSessions, saveGoal, loadFailed, notices } = useShell(storage);
  const { today, refreshToday } = useToday(now);
  const stickyTabs = useStickyTabs();
  const dayBefore = removing ? sessions.filter((s) => s.studyDate === removing.studyDate).reduce((sum, s) => sum + s.minutes, 0) : 0;
  const locked = entryOpen || goalOpen || actions !== null || removing !== null;

  const onDirtyChange = useCallback((value: boolean) => { dirty.current = value; }, []);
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

  useEffect(() => {
    document.title = `${ROUTE_LABEL[route]} · Tally`;
  }, [route]);

  return (
    <>
      <header className="app-header" inert={locked}>
        <a className="brand" href={hrefFor('dashboard')} aria-label="Tally, go to Dashboard">
          <Logo />
        </a>
        <ThemeToggle pref={pref} resolved={resolved} onChoose={choose} />
        <div className="dock">
          <button type="button" className="primary-button" onClick={() => {
            setSaved(null);
            setEntryOpen(true);
          }}>
            Add session
          </button>
        </div>
      </header>
      <nav className={stickyTabs ? 'tabs tabs-sticky' : 'tabs'} aria-label="Primary" inert={locked}>
        {AVAILABLE_ROUTES.map((name) => (
          <a key={name} href={hrefFor(name)} aria-current={name === route ? 'page' : undefined}>
            {ROUTE_LABEL[name]}
          </a>
        ))}
      </nav>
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
        <h1>{ROUTE_LABEL[route]}</h1>
        {route === 'dashboard' && (
          <Dashboard
            paused={locked}
            sessions={sessions} goalMinutes={goalMinutes} today={today} unavailable={loadFailed && sessions.length === 0}
            onEditGoal={() => { setSaved(null); setGoalOpen(true); }}
          />
        )}
        <History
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
            <button type="button" className="text-button" onClick={() => { setRemoving(actions); setActions(null); }}>Delete session</button>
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
      {exit && (
        <Modal labelledBy="discard-title" className="confirm" onEscape={() => setExit(null)}>
          <h2 id="discard-title">{editing || goalOpen ? 'Discard changes?' : 'Discard this session?'}</h2>
          <p>{editing || goalOpen ? 'Your changes have not been saved.' : 'Your entry has not been saved.'}</p>
          <div className="confirm-actions">
            <button type="button" className="text-button" onClick={() => setExit(null)}>Keep editing</button>
            <button type="button" className="primary-button" onClick={() => { const go = exit; setExit(null); go(); }}>Discard</button>
          </div>
        </Modal>
      )}
    </>
  );
}
