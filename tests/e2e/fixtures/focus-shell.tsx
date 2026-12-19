import { StrictMode, createContext, useContext, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '../../../src/app/App';
import type { ShellStorage } from '../../../src/app/state';
import { FocusWorkspace } from '../../../src/features/focus/FocusWorkspace';
import { useTemporaryFocus } from '../../../src/features/focus/useTemporaryFocus';
import '../../../src/styles/tokens.css';
import '../../../src/styles/app.css';

const context = createContext<ReturnType<typeof useTemporaryFocus> | null>(null);

let attemptedWrites = 0;
const rejectWrite = () => { attemptedWrites++; return false as const; };
const storage: ShellStorage = {
  load: () => ({ theme: 'light', notice: null, sessions: [], goalMinutes: 600, writable: false }),
  savePublicTheme: rejectWrite,
  saveTheme: rejectWrite,
  saveSessions: rejectWrite,
  saveGoal: rejectWrite,
  saveExams: rejectWrite,
  resetConfirmed: () => { attemptedWrites++; return 'failed'; },
  retryBackupRemoval: rejectWrite,
};
Object.defineProperty(window, '__focusShellFixtureWrites', { get: () => attemptedWrites });

function Surface() {
  const controller = useContext(context);
  if (controller === null) throw new Error('Temporary controller not provided by the test host.');
  const wasConsented = useRef(controller.isConsented);
  // The app handles route focus. This only handles replacement of the local
  // consent heading by the workspace heading on the same route.
  useEffect(() => {
    if (!wasConsented.current && controller.isConsented) document.querySelector<HTMLElement>('main h1')?.focus();
    wasConsented.current = controller.isConsented;
  }, [controller.isConsented]);

  return controller.isConsented
    ? <FocusWorkspace {...controller.view} onAction={controller.act} />
    : <>
      <h1 tabIndex={-1}>Focus</h1>
      <p>Temporary session. Closing or refreshing this tab will lose your session. Other tabs cannot control it.</p>
      <button type="button" className="primary-button" onClick={controller.consent}>Continue without saving</button>
    </>;
}

function Fixture() {
  // Confirmed-empty and unwritable is a fixture input only, not a claim about
  // the browser or a substitute for any future production capability probe.
  const controller = useTemporaryFocus('confirmed-empty-unwritable');
  return <context.Provider value={controller}><App storage={storage} focusFixture={Surface} /></context.Provider>;
}

const container = document.querySelector('#focus-shell-fixture');
if (!container) throw new Error('Missing Focus shell test entry point.');
createRoot(container).render(<StrictMode><Fixture /></StrictMode>);
