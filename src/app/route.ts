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

export const hrefFor = (route: Route | PublicRoute): string => `#/${route}`;

// Empty, unknown or unavailable hashes resolve to Dashboard.
export function parseHash(hash: string, available: readonly Route[] = AVAILABLE_ROUTES): Route {
  const name = hash.replace(/^#\/?/, '');
  return available.find((route) => route === name) ?? 'dashboard';
}

export function readRoute(hash: string, available: readonly Route[] = AVAILABLE_ROUTES): Route | PublicRoute {
  if (hash === hrefFor('home')) return 'home';
  if (hash === hrefFor('about')) return 'about';
  return parseHash(hash, available);
}
