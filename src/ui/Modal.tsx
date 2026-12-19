import { type KeyboardEvent, type ReactNode, useEffect, useRef, useState } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
const visibleControls = (dialog: HTMLElement) => [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)]
  .filter((el) => el.getClientRects().length > 0 || el === document.activeElement);

type Props = {
  labelledBy: string;
  className: string;
  onEscape: () => void;
  // Set while a stacked dialog is on top, so this one neither traps nor reacts.
  paused?: boolean;
  // For an active sheet rendered beside focusable background controls.
  containOutsideTab?: boolean;
  children: ReactNode;
};

// Modal dialog: contains Tab, closes on Escape, restores focus to the opener (4.2, 4.10).
export function Modal({ labelledBy, className, onEscape, paused, containOutsideTab, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  // Read during the first render: child effects (initial focus) run before this component's.
  const [opener] = useState(() => document.activeElement as HTMLElement | null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.contains(document.activeElement)) {
      dialog.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    }
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  }, [opener]);

  // Clicking non-focusable dialog text can move focus to the document body.
  useEffect(() => {
    if (paused) return;
    const keydown = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        onEscape();
        return;
      }
      if (!containOutsideTab || event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
      const dialog = ref.current;
      const active = document.activeElement;
      // Native Tab can start from the body after a click on the sheet title,
      // bypassing the dialog's own key handler. Do not steal a stacked dialog.
      if (!dialog || dialog.contains(active) || dialog.closest('[inert]') || active?.closest('[role="dialog"]')) return;
      const items = visibleControls(dialog);
      const target = event.shiftKey ? items.at(-1) : items[0];
      if (!target) return;
      event.preventDefault();
      target.focus();
    };
    document.addEventListener('keydown', keydown);
    return () => document.removeEventListener('keydown', keydown);
  }, [paused, onEscape, containOutsideTab]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (!paused && event.key === 'Tab') {
      const items = visibleControls(ref.current!);
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !paused && onEscape()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={labelledBy} className={className} onKeyDown={onKeyDown} inert={paused}>
        {children}
      </div>
    </div>
  );
}
