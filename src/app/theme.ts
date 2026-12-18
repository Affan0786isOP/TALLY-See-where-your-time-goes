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

// The view transition callback owns the palette change. Writing it earlier
// would give the browser two snapshots of the same theme.
export function changeTheme(
  theme: ResolvedTheme,
  origin: { x: number; y: number } | 'keyboard' | null,
  glyph: SVGSVGElement | null,
) {
  if (!origin || typeof matchMedia !== 'function') {
    applyTheme(theme);
    return;
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  let transition: ViewTransition | undefined;
  let icon: Animation | undefined;
  let cancelled = false;

  function settle() {
    if (cancelled || motion.matches) return;
    icon = glyph?.animate?.([
      { transform: 'rotate(-30deg) scale(.84)', opacity: 0.6 },
      { transform: 'rotate(0deg) scale(1)', opacity: 1 },
    ], { duration: 220, easing: 'cubic-bezier(.23,1,.32,1)' });
  }

  function cancel() {
    cancelled = true;
    icon?.cancel();
    transition?.skipTransition();
  }
  function reduce() {
    if (motion.matches) {
      cancel();
      applyTheme(theme);
    }
  }

  async function reveal({ x, y }: { x: number; y: number }) {
    try {
      transition = document.startViewTransition(() => {
        if (!cancelled) applyTheme(theme);
      });
      const finished = transition.finished.catch(() => {});
      await transition.ready;
      if (cancelled) return;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      document.documentElement.animate({
        clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`],
      }, {
        duration: 900,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        pseudoElement: '::view-transition-new(root)',
      });
      await finished;
    } catch {
      transition?.skipTransition();
      if (!cancelled) applyTheme(theme);
    }
    transition = undefined;
    settle();
  }

  motion.addEventListener('change', reduce);
  if (origin === 'keyboard' || motion.matches || typeof document.startViewTransition !== 'function') {
    applyTheme(theme);
    settle();
  } else {
    void reveal(origin);
  }
  return () => {
    motion.removeEventListener('change', reduce);
    cancel();
  };
}
