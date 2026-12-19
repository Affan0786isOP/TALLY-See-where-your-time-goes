import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { FocusWorkspace } from '../../../src/features/focus/FocusWorkspace';
import { useTemporaryFocus } from '../../../src/features/focus/useTemporaryFocus';
import '../../../src/styles/tokens.css';
import '../../../src/styles/app.css';

const routes = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'focus', label: 'Focus' },
  { id: 'history', label: 'History' },
] as const;

function routeFromHash() {
  return routes.find(({ id }) => location.hash === `#/${id}`)?.id ?? 'dashboard';
}

function NavigationFixture() {
  const [route, setRoute] = useState(routeFromHash);
  // Synthetic precondition. The fixture never reads/writes storage and must
  // not establish this availability state for the production application.
  const controller = useTemporaryFocus('confirmed-empty-unwritable');

  useEffect(() => {
    const sync = () => setRoute(routeFromHash());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  useEffect(() => {
    document.querySelector<HTMLElement>('main h1')?.focus();
  }, [route, controller.isConsented]);

  return (
    <>
      <nav aria-label="Fixture study navigation">
        <ul style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', listStyle: 'none', margin: 0, padding: 'var(--space-2) var(--gutter)' }}>
          {routes.map(({ id, label }) => (
            <li key={id}><a className="text-button" href={`#/${id}`} aria-current={route === id ? 'page' : undefined}>{label}</a></li>
          ))}
        </ul>
      </nav>
      <main style={{ maxWidth: '1150px', marginInline: 'auto', paddingInline: 'var(--gutter)' }}>
        {route === 'dashboard' && (
          <>
            <h1 tabIndex={-1}>Dashboard</h1>
            <a className="text-button" href="#/focus">Open Focus</a>
          </>
        )}
        {route === 'history' && <h1 tabIndex={-1}>History</h1>}
        {route === 'focus' && (
          controller.isConsented
            ? <FocusWorkspace {...controller.view} onAction={controller.act} />
            : <>
              <h1 tabIndex={-1}>Focus</h1>
              <p>Temporary session. Closing or refreshing this tab will lose your session. Other tabs cannot control it.</p>
              <button type="button" className="primary-button" onClick={controller.consent}>Continue without saving</button>
            </>
        )}
      </main>
    </>
  );
}

const root = document.querySelector('#focus-navigation-fixture');
if (!root) throw new Error('Missing Focus fixture entry point.');
createRoot(root).render(<NavigationFixture />);
