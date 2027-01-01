export type PublicRoute = 'home' | 'about';
export type Route = 'dashboard' | 'history' | 'study-tools' | 'focus';

// Study tools exists because exams ship (B1); drop it if exams and the timer are both excluded (NAV-05).
export const AVAILABLE_ROUTES: readonly Route[] = ['dashboard', 'history', 'study-tools'];

export const ROUTE_LABEL: Record<Route, string> = {
  dashboard: 'Dashboard',
  history: 'History',
  'study-tools': 'Study tools',
  focus: 'Focus',
};

// About is the one page with its own address; every other page is a hash on the site root.
const base = import.meta.env.BASE_URL;
export const aboutHref = base + 'about';
export const hrefFor = (route: Route | PublicRoute): string =>
  `${location.pathname === aboutHref ? base : ''}#/${route}`;

// Empty, unknown or unavailable hashes resolve to Dashboard.
export function parseHash(hash: string, available: readonly Route[] = AVAILABLE_ROUTES): Route {
  const name = hash.replace(/^#\/?/, '');
  return available.find((route) => route === name) ?? 'dashboard';
}

export function readRoute(hash: string, available: readonly Route[] = AVAILABLE_ROUTES): Route | PublicRoute {
  if (hash === '#/home') return 'home';
  if (hash === '#/about' || (!hash && location.pathname === aboutHref)) return 'about';
  return parseHash(hash, available);
}
