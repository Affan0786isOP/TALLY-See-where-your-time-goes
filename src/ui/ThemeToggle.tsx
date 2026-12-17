import type { ResolvedTheme, ThemePref } from '../app/theme';

type Props = {
  pref: ThemePref;
  resolved: ResolvedTheme;
  onChoose: (next: ThemePref, origin?: { x: number; y: number }) => void;
};

const icon = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

const Sun = () => (
  <svg {...icon}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </svg>
);

const Moon = () => (
  <svg {...icon}>
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </svg>
);

// Toggles the resolved theme to its opposite; "Use system theme" is the way back to System (3.5).
export function ThemeToggle({ pref, resolved, onChoose }: Props) {
  const next: ResolvedTheme = resolved === 'dark' ? 'light' : 'dark';
  return (
    <div className="theme-controls">
      {pref !== 'system' && (
        <button type="button" className="text-button" onClick={() => onChoose('system')}>
          Use system theme
        </button>
      )}
      <button
        type="button"
        className="icon-button"
        aria-label={`Switch to ${next} theme`}
        onClick={(event) => {
          // Keyboard activation reports 0,0; centre the reveal on the control instead.
          const box = event.currentTarget.getBoundingClientRect();
          const origin = event.detail === 0 ? { x: box.x + box.width / 2, y: box.y + box.height / 2 } : { x: event.clientX, y: event.clientY };
          onChoose(next, origin);
        }}
      >
        {resolved === 'dark' ? <Sun /> : <Moon />}
      </button>
    </div>
  );
}
