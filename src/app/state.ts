import { useCallback, useEffect, useState } from 'react';
import { type Route, parseHash } from './route';
import { type ThemePref, applyTheme, changeTheme, resolveTheme, systemPrefersDark } from './theme';

// Narrow seam to src/storage/local.ts (Sol). The shell only needs the saved
// theme, any startup notice and a write that reports success honestly.
export type ShellStorage = {
  load(): { theme: ThemePref; notice: string | null };
  saveTheme(theme: ThemePref): boolean;
};

export function useHashRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(location.hash));
  useEffect(() => {
    const sync = () => setRoute(parseHash(location.hash));
    addEventListener('hashchange', sync);
    return () => removeEventListener('hashchange', sync);
  }, []);
  return route;
}

export function useShell(storage: ShellStorage) {
  const [initial] = useState(() => storage.load());
  const [pref, setPref] = useState<ThemePref>(initial.theme);
  const [systemDark, setSystemDark] = useState(systemPrefersDark);
  const [themeNotice, setThemeNotice] = useState<string | null>(null);

  // Device changes apply only in System (3.5.2).
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const query = matchMedia('(prefers-color-scheme: dark)');
    const sync = () => setSystemDark(query.matches);
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  const resolved = resolveTheme(pref, systemDark);
  useEffect(() => applyTheme(resolved), [resolved]);

  const choose = useCallback(
    (next: ThemePref, origin?: { x: number; y: number }) => {
      const target = resolveTheme(next, systemDark);
      if (origin && target !== resolved) changeTheme(target, origin);
      setPref(next);
      // Keep the choice in memory when the write fails and say so.
      if (storage.saveTheme(next)) {
        setThemeNotice(null);
      } else {
        const notice = storage.load().notice;
        setThemeNotice(notice && notice !== initial.notice
          ? notice
          : 'Your theme choice could not be saved. It applies until you close this tab.');
      }
    },
    [initial.notice, resolved, storage, systemDark],
  );

  return { pref, resolved, choose, notices: [initial.notice, themeNotice].filter((n): n is string => !!n) };
}
