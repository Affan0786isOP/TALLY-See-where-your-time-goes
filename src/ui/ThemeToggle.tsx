import { useLayoutEffect, useRef } from 'react';
import { changeTheme, type ResolvedTheme } from '../app/theme';

type Props = {
  resolved: ResolvedTheme;
  onChoose: (next: ResolvedTheme) => void;
};

export function ThemeToggle({ resolved, onChoose }: Props) {
  const next = resolved === 'dark' ? 'light' : 'dark';
  const activation = useRef<{ x: number; y: number } | 'keyboard' | null>(null);

  useLayoutEffect(() => {
    const origin = activation.current;
    activation.current = null;
    return changeTheme(resolved, origin);
  }, [resolved]);

  return (
    <button
      type="button"
      className="icon-button theme-toggle"
      aria-label={`Switch to ${next} theme`}
      onClick={event => {
        activation.current = event.detail === 0 ? 'keyboard' : { x: event.clientX, y: event.clientY };
        onChoose(next);
      }}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <use className="theme-sun" href="#tally-sun" />
        <use className="theme-moon" href="#tally-moon" />
      </svg>
    </button>
  );
}
