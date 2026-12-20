import { useEffect, useId, useRef, useState } from 'react';
import './restore-preview.css';

type Kind = 'undo-restore' | 'discard-undo';

type Props = {
  undo: { id: string; createdAt: number; expiresAt: number };
  submit: (kind: Kind, id: string) => Promise<boolean>;
};

type Gone = { id: string; reason: 'expired' | 'clock' | 'manual'; outcome: 'pending' | 'discarded' | 'unconfirmed' };

const goneText = {
  expired: 'The undo deadline has passed.',
  clock: 'This device\u2019s clock moved backwards, so Tally can no longer trust the undo deadline.',
  manual: 'You chose to discard the undo copy.',
} as const;

const outcomeText = {
  pending: 'Discarding the undo copy\u2026',
  discarded: 'The undo copy was discarded. This restore is now permanent.',
  unconfirmed: 'Tally could not confirm the undo copy was discarded. Undo is turned off. Reload Tally and check your data before trying again.',
} as const;

const failureText = (kind: Kind) => kind === 'undo-restore'
  ? 'Undo could not be confirmed, so your data may or may not have changed. Reload Tally and check your data before trying again.'
  : 'Discarding could not be confirmed. Reload Tally and check whether the undo copy still exists before trying again.';

/**
 * Offers to undo or discard the copy kept by the last restore. Each action
 * needs its own confirm step. When the deadline passes or the clock moves
 * backwards, Undo is disabled and a discard is requested once; a failed
 * discard is reported as unconfirmed and never retried or assumed.
 */
export function ProfileUndo({ undo, submit }: Props) {
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);
  const discardButton = useRef<HTMLButtonElement>(null);
  const refocus = useRef<Kind | null>(null);
  const ticket = useRef(0);
  const pending = useRef(false);
  const lastMs = useRef(0);
  const requested = useRef<string | null>(null);
  const check = useRef<() => boolean>(() => false);
  const submitRef = useRef(submit);
  const [confirming, setConfirming] = useState<Kind | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [goneState, setGone] = useState<Gone | null>(null);
  const gone = goneState?.id === undo.id ? goneState : null;

  useEffect(() => { submitRef.current = submit; });
  // Late results from an unmounted component are ignored.
  useEffect(() => () => { ticket.current += 1; }, []);
  useEffect(() => {
    if (confirming) heading.current?.focus();
    else if (refocus.current) {
      (refocus.current === 'undo-restore' ? undoButton : discardButton).current?.focus();
      refocus.current = null;
    }
  }, [confirming]);

  // Returns true when the undo window is closed. Never closes mid-submit.
  useEffect(() => {
    lastMs.current = 0;
    check.current = () => {
      if (requested.current === undo.id) return true;
      const now = Date.now();
      const reason = now < lastMs.current || now < undo.createdAt ? 'clock' : now >= undo.expiresAt ? 'expired' : null;
      lastMs.current = Math.max(lastMs.current, now);
      if (!reason) return false;
      if (pending.current) return false;
      requested.current = undo.id;
      const mine = ++ticket.current;
      setConfirming(null);
      setNotice(null);
      setGone({ id: undo.id, reason, outcome: 'pending' });
      void (async () => {
        let ok: boolean;
        try { ok = await submitRef.current('discard-undo', undo.id); } catch { ok = false; }
        if (mine === ticket.current) setGone({ id: undo.id, reason, outcome: ok ? 'discarded' : 'unconfirmed' });
      })();
      return true;
    };
    check.current();
    const timer = setInterval(() => { if (check.current()) clearInterval(timer); }, 1000);
    return () => clearInterval(timer);
  }, [undo.id, undo.createdAt, undo.expiresAt]);

  function cancel() {
    if (busy) return;
    refocus.current = confirming;
    setConfirming(null);
  }

  async function run(kind: Kind) {
    if (pending.current || check.current()) return;
    pending.current = true;
    const mine = ++ticket.current;
    setBusy(true);
    setNotice(null);
    let ok: boolean;
    try { ok = await submit(kind, undo.id); } catch { ok = false; }
    if (mine !== ticket.current) return;
    pending.current = false;
    if (ok && kind === 'undo-restore') { window.location.reload(); return; }
    setBusy(false);
    setConfirming(null);
    if (ok) setGone({ id: undo.id, reason: 'manual', outcome: 'discarded' });
    else setNotice(failureText(kind));
  }

  const deadline = new Date(undo.expiresAt);

  return (
    <section className="restore-preview" aria-labelledby={`${id}-title`} onKeyDown={(event) => {
      if (event.key !== 'Escape' || event.defaultPrevented || !confirming || busy) return;
      event.preventDefault();
      event.stopPropagation();
      cancel();
    }}>
      <h3 id={`${id}-title`}>Undo last restore</h3>
      {gone ? (
        <>
          <p>{goneText[gone.reason]}</p>
          <p role={gone.outcome === 'unconfirmed' ? 'alert' : 'status'}>{outcomeText[gone.outcome]}</p>
        </>
      ) : (
        <>
          <p>
            Tally kept a copy of your data from before the last restore. You can undo until{' '}
            <time dateTime={deadline.toISOString()}>{deadline.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</time>.
            After that, the copy is discarded and the restore becomes permanent.
          </p>
          <p>Your next edit to saved data also ends this option, so undo first if you want your earlier data back.</p>
          <p>Pending Focus reviews on this device are retained. Undo does not remove them.</p>
          {notice && <p className="restore-preview__warning" role="alert">{notice}</p>}
          <p role="status">{busy ? 'Working\u2026' : ''}</p>
          {!confirming && (
            <p>
              <button ref={undoButton} type="button" className="primary-button" disabled={busy} onClick={() => setConfirming('undo-restore')}>Undo last restore</button>{' '}
              <button ref={discardButton} type="button" className="text-button" disabled={busy} onClick={() => setConfirming('discard-undo')}>Discard undo copy</button>
            </p>
          )}
          {confirming && (
            <div role="group" aria-labelledby={`${id}-confirm`}>
              <h4 id={`${id}-confirm`} ref={heading} tabIndex={-1}>
                {confirming === 'undo-restore' ? 'Undo the last restore?' : 'Discard the undo copy?'}
              </h4>
              <p>
                {confirming === 'undo-restore'
                  ? 'This puts back the data you had before the restore and reloads Tally. Data added since then is replaced.'
                  : 'This permanently deletes the copy. You will no longer be able to undo the restore.'}
              </p>
              <button type="button" className="primary-button" disabled={busy} onClick={() => void run(confirming)}>
                {confirming === 'undo-restore' ? 'Confirm Undo' : 'Confirm Discard'}
              </button>{' '}
              <button type="button" className="text-button" disabled={busy} onClick={cancel}>Cancel</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
