import { type ReactNode, useEffect, useRef, useState } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
const visibleControls = (dialog: HTMLElement) => [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)]
  .filter((el) => el.getClientRects().length > 0 || el === document.activeElement);

type Props = {
  labelledBy: string;
  className: string;
  onEscape: () => void;
  // Set while a stacked dialog is on top, so this one neither traps nor reacts.
  paused?: boolean;
  children: ReactNode;
};

// Modal dialog: contains Tab, closes on Escape, restores focus to the opener (4.2, 4.10).
export function Modal({ labelledBy, className, onEscape, paused, children }: Props) {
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
      const dialog = ref.current;
      const active = document.activeElement;
      if (!dialog || dialog.closest('[inert]')) return;
      // Opted-in editor forms only. Use the existing validation and pending-save guards.
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey
        && dialog.contains(active)) {
        const form = dialog.querySelector<HTMLButtonElement>('button[aria-keyshortcuts]')?.form;
        if (form) {
          event.preventDefault();
          if (!event.repeat) form.requestSubmit();
        }
        return;
      }
      if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return;
      const outside = !dialog.contains(active);
      if (outside && active?.closest('[role="dialog"], dialog[open]')) return;
      const items = visibleControls(dialog);
      const first = items[0];
      const last = items.at(-1);
      // Clicking plain sheet text can leave focus on the body. Re-enter from either end.
      if (outside || active === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    };
    document.addEventListener('keydown', keydown);
    return () => document.removeEventListener('keydown', keydown);
  }, [paused, onEscape]);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !paused && onEscape()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={labelledBy} className={className} inert={paused}>
        {children}
      </div>
    </div>
  );
}
