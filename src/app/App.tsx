import { useCallback, useEffect, useRef, useState } from 'react';
import { type Entry } from '../domain/entry';
import type { Session } from '../domain/session';
import { formatDuration } from '../domain/week';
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
  // What to do once a held exit is confirmed; non-null while the discard dialog shows (2.5).
  const [exit, setExit] = useState<null | (() => void)>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const dirty = useRef(false);
  const open = useRef(false);
  useEffect(() => { open.current = entryOpen; }, [entryOpen]);

  const route = useHashRoute((resume) => {
    if (!open.current) return true;
    if (dirty.current) {
      setExit(() => () => { open.current = false; setEntryOpen(false); resume(); });
      return false;
    }
    setEntryOpen(false);
    return true;
  });
  const { pref, resolved, choose, sessions, goalMinutes, saveSessions, loadFailed, notices } = useShell(storage);
  const { today, refreshToday } = useToday(now);
  const stickyTabs = useStickyTabs();
  const locked = entryOpen;

  const onDirtyChange = useCallback((value: boolean) => { dirty.current = value; }, []);
  const cancel = () => {
    if (!dirty.current) setEntryOpen(false);
    else setExit(() => () => setEntryOpen(false));
  };
  const save = (entry: Entry) => {
    if (!window.isSecureContext || typeof crypto.randomUUID !== 'function') return false;
    const session: Session = { id: crypto.randomUUID(), createdAt: now().getTime(), ...entry };
    if (!saveSessions([...sessions, session])) return false;
    setSaved(`Session saved · ${session.subject} · ${formatDuration(session.minutes)}`);
    setEntryOpen(false);
    return true;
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
        {route === 'history' && (
          <History
            sessions={sessions} today={today} unavailable={loadFailed && sessions.length === 0}
            onAdd={() => { setSaved(null); setEntryOpen(true); }}
          />
        )}
      </main>
      {entryOpen && (
        <SessionForm
          sessions={sessions} goalMinutes={goalMinutes} today={today} refreshToday={refreshToday}
          onSave={save} onCancel={cancel} onDirtyChange={onDirtyChange} paused={exit !== null}
        />
      )}
      {exit && (
        <Modal labelledBy="discard-title" className="confirm" onEscape={() => setExit(null)}>
          <h2 id="discard-title">Discard this session?</h2>
          <p>Your entry has not been saved.</p>
          <div className="confirm-actions">
            <button type="button" className="text-button" onClick={() => setExit(null)}>Keep editing</button>
            <button type="button" className="primary-button" onClick={() => { const go = exit; setExit(null); go(); }}>Discard</button>
          </div>
        </Modal>
      )}
    </>
  );
}
