import { useEffect, useState } from 'react';
import { Logo } from '../ui/Logo';
import { ThemeToggle } from '../ui/ThemeToggle';
import { AVAILABLE_ROUTES, ROUTE_LABEL, hrefFor } from './route';
import { type ShellStorage, useHashRoute, useShell } from './state';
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

export function App({ storage = shellStorage }: { storage?: ShellStorage }) {
  const route = useHashRoute();
  const { pref, resolved, choose, notices } = useShell(storage);
  const stickyTabs = useStickyTabs();

  useEffect(() => {
    document.title = `${ROUTE_LABEL[route]} · Tally`;
  }, [route]);

  return (
    <>
      <header className="app-header">
        <a className="brand" href={hrefFor('dashboard')} aria-label="Tally, go to Dashboard">
          <Logo />
        </a>
        <ThemeToggle pref={pref} resolved={resolved} onChoose={choose} />
        <div className="dock">
          {/* Session entry arrives in Stage 3; keep the dock geometry real so MOB-07–08 are testable. */}
          <button type="button" className="primary-button" disabled>
            Add session
          </button>
        </div>
      </header>
      <nav className={stickyTabs ? 'tabs tabs-sticky' : 'tabs'} aria-label="Primary">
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
      </div>
      <main className="page">
        <h1>{ROUTE_LABEL[route]}</h1>
      </main>
    </>
  );
}
