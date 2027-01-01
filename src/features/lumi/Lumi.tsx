import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { Props } from './CoachPanel';
import './lumi.css';

const Coach = lazy(() => import('./CoachPanel').catch(() => ({
  default: ({ due, lowest, onLog }: Props) => {
    const subject = (due ?? lowest)?.subject;
    return <p>Coach unavailable. {subject && <>Try reviewing {subject}. </>}
      <button type="button" className="text-button" onClick={() => onLog(subject)}>Log a session</button>
    </p>;
  },
})));

const LauncherAvatar = lazy(() => import('./LauncherAvatar').catch(() => ({ default: () => 'Lumi' })));
const subscribeConnection = (notify: () => void) => {
  const events = ['online', 'offline'];
  events.forEach(event => window.addEventListener(event, notify));
  return () => events.forEach(event => window.removeEventListener(event, notify));
};
const isConnected = () => navigator.onLine;

// A floating launcher and a non-modal panel: the page stays usable while Lumi is open.
export function Lumi(props: Props) {
  const [open, setOpen] = useState(false);
  // Optional chunks must not initiate a fetch during an already-open offline session.
  const online = useSyncExternalStore(subscribeConnection, isConnected, () => false);
  const launcher = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (open) title.current?.focus(); }, [open]);
  const close = () => { setOpen(false); launcher.current?.focus(); };
  const onLog = (subject?: string) => { setOpen(false); props.onLog(subject); };
  return <div className="lumi">
    {open && <section id="lumi-panel" className="lumi-panel" role="dialog" aria-labelledby="lumi-title"
      onKeyDown={e => { if (e.key === 'Escape' && !e.nativeEvent.isComposing && !e.defaultPrevented) { e.stopPropagation(); close(); } }}>
      <header className="lumi-head">
        <h2 id="lumi-title" tabIndex={-1} ref={title}>Lumi</h2>
        <p className="muted">What should I study next?</p>
        <button type="button" className="icon-button lumi-close" aria-label="Close Lumi" onClick={close}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </header>
      <Suspense fallback={<p>Opening Lumi…</p>}>
        <Coach key={JSON.stringify([props.due, props.lowest, props.studied, props.goal, props.exam])} {...props} onLog={onLog} />
      </Suspense>
    </section>}
    <button type="button" id="lumi-entry" ref={launcher} className="lumi-launcher"
      aria-label="Lumi · What should I study next?" aria-expanded={open} aria-controls={open ? 'lumi-panel' : undefined} onClick={() => open ? close() : setOpen(true)}>
      <Suspense fallback="Lumi">{online ? <LauncherAvatar open={open} /> : 'Lumi'}</Suspense>
    </button>
  </div>;
}
