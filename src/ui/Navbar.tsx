import { useEffect, useRef, useState } from 'react';
import { AVAILABLE_ROUTES, ROUTE_LABEL, aboutHref, hrefFor, type PublicRoute, type Route } from '../app/route';
import type { ResolvedTheme } from '../app/theme';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import './navbar.css';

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

type Props = {
  resolved: ResolvedTheme;
  onChoose: (theme: ResolvedTheme) => void;
  locked?: boolean;
} & ({ route: PublicRoute; onAdd?: never; studyRoutes?: never }
  | { route: Route; onAdd: () => void; studyRoutes?: readonly Route[] });

export function Navbar({ route, resolved, onChoose, locked, onAdd, studyRoutes = AVAILABLE_ROUTES }: Props) {
  const stickyTabs = useStickyTabs();
  const navbar = useRef<HTMLElement>(null);
  useEffect(() => {
    const header = navbar.current;
    if (!header || !stickyTabs || typeof matchMedia !== 'function') return;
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
  const drawer = useRef<HTMLDialogElement>(null);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const desktop = matchMedia('(min-width: 60rem)');
    const close = () => {
      if (!drawer.current?.open) return;
      drawer.current.close();
      // After rotation the menu trigger is hidden, so native restoration cannot find it.
      if (desktop.matches) navbar.current?.querySelector<HTMLElement>('.tabs [aria-current]')?.focus();
    };
    desktop.addEventListener('change', close);
    window.addEventListener('hashchange', close);
    return () => {
      desktop.removeEventListener('change', close);
      window.removeEventListener('hashchange', close);
    };
  }, []);

  const home = route === 'home' || route === 'about';
  const links = (
    <>
      <a href={hrefFor('home')} aria-current={route === 'home' ? 'page' : undefined}>Home</a>
      {studyRoutes.map(name => (
        <a key={name} href={hrefFor(name)} aria-current={name === route ? 'page' : undefined}>
          {ROUTE_LABEL[name]}
        </a>
      ))}
      <a href={home ? aboutHref : hrefFor('about')} aria-current={route === 'about' ? 'page' : undefined}>About</a>
    </>
  );
  const openTally = <a className="nav-action" href={hrefFor('dashboard')}>Open TALLY <span aria-hidden="true">↗</span></a>;
  return (
    <>
      <header ref={navbar} className={stickyTabs ? 'navbar tabs-sticky' : 'navbar'} inert={locked}>
        <button type="button" className="skip-main"
          onClick={() => document.querySelector<HTMLElement>('main h1')?.focus()}>Skip to main content</button>
        <div className="app-header">
          <a className="brand" href={hrefFor(home ? 'home' : 'dashboard')}
            aria-label={home ? 'Tally home' : 'Tally, go to Dashboard'}><Logo /></a>
          <nav inert={locked} className="tabs" aria-label="Primary">{links}</nav>
          <div className="navbar-tools">
            {home ? openTally : (
              <div className="dock">
                <button type="button" className="nav-action primary-button" onClick={onAdd}>
                  <span aria-hidden="true">+</span> Add session
                </button>
              </div>
            )}
            <ThemeToggle resolved={resolved} onChoose={onChoose} />
            <button type="button" className="menu-toggle" aria-label="Open navigation"
              aria-expanded={expanded} aria-controls="mobile-navigation"
              onClick={() => { drawer.current?.showModal(); setExpanded(true); }}>
              <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M3 6h18M3 12h18M3 18h18" />
              </svg>
            </button>
          </div>
        </div>
      </header>
      <dialog ref={drawer} className="nav-drawer" id="mobile-navigation" aria-label="Navigation"
        onClose={() => setExpanded(false)}
        onClick={event => {
          if (event.target !== event.currentTarget) return;
          if (event.clientX < event.currentTarget.getBoundingClientRect().left) event.currentTarget.close();
        }}>
        <div className="drawer-heading">
          <Logo />
          <button aria-label="Close navigation" onClick={() => drawer.current?.close()}>×</button>
        </div>
        {expanded && <nav aria-label="Primary" onClick={event => {
          if ((event.target as Element).closest('a,button')) drawer.current?.close();
        }}>{links}{home && openTally}</nav>}
      </dialog>
    </>
  );
}
