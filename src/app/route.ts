export type Route = 'dashboard' | 'history' | 'study-tools';

// Study tools exists because exams ship (B1); drop it if exams and the timer are both excluded (NAV-05).
export const AVAILABLE_ROUTES: readonly Route[] = ['dashboard', 'history', 'study-tools'];

export const ROUTE_LABEL: Record<Route, string> = {
  dashboard: 'Dashboard',
  history: 'History',
  'study-tools': 'Study tools',
};

export const hrefFor = (route: Route): string => `#/${route}`;

// Empty, unknown or unavailable hashes resolve to Dashboard.
export function parseHash(hash: string, available: readonly Route[] = AVAILABLE_ROUTES): Route {
  const name = hash.replace(/^#\/?/, '');
  return available.find((route) => route === name) ?? 'dashboard';
}
