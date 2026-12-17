export type ThemePref = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

// Browser theme colour = canvas role of palette A (3.3).
const CANVAS: Record<ResolvedTheme, string> = { light: '#F6F5EF', dark: '#10241F' };

export const parsePref = (value: unknown): ThemePref =>
  value === 'light' || value === 'dark' ? value : 'system';

export const resolveTheme = (pref: ThemePref, systemDark: boolean): ResolvedTheme =>
  pref === 'system' ? (systemDark ? 'dark' : 'light') : pref;

// Falls back to light when detection is unavailable (3.5.2).
export const systemPrefersDark = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;

// Mirrors the inline pre-paint script in index.html.
export function applyTheme(theme: ResolvedTheme): void {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', CANVAS[theme]);
}

const reducedMotion = (): boolean =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// Pointer-centred 900 ms radial reveal (3.5). Falls back to an immediate change
// for reduced motion or browsers without View Transitions.
export function changeTheme(theme: ResolvedTheme, origin: { x: number; y: number }): void {
  if (reducedMotion() || typeof document.startViewTransition !== 'function') {
    applyTheme(theme);
    return;
  }
  const transition = document.startViewTransition(() => applyTheme(theme));
  const radius = Math.hypot(
    Math.max(origin.x, innerWidth - origin.x),
    Math.max(origin.y, innerHeight - origin.y),
  );
  transition.ready
    .then(() =>
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${origin.x}px ${origin.y}px)`,
            `circle(${radius}px at ${origin.x}px ${origin.y}px)`,
          ],
        },
        { duration: 900, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
      ),
    )
    .catch(() => {
      // A newer toggle skipped this transition; its own callback already applied the theme.
    });
}
