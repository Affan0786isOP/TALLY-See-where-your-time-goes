import { lazy, Suspense, useState } from 'react';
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

export function Lumi(props: Props) {
  const [open, setOpen] = useState(false);
  return <details className="lumi" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary id="lumi-entry"><span aria-hidden="true" className="lumi-face">••</span> Lumi · What should I study next?</summary>
    {open && <Suspense fallback={<p>Opening Lumi…</p>}><Coach key={JSON.stringify([props.due, props.lowest, props.studied, props.goal, props.exam])} {...props} /></Suspense>}
  </details>;
}
