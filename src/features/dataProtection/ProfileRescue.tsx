import { useId, useRef, useState } from 'react';
import { readProfileRescue } from '../../storage/profileRescue';
import { startLocalDataDownload } from './startLocalDataDownload';

const RESCUE_FILENAME = 'tally-profile-rescue.txt';
const RESCUE_MIME = 'text/plain;charset=utf-8' as const;

type CheckedRescue = {
  id: string;
  text: string;
};

/**
 * Accessible rescue-text check and explicit download control for an unavailable profile.
 * Reads only on user request and re-reads to require an exact match before downloading.
 */
export function ProfileRescue({ id }: { id: string }) {
  const baseId = useId();
  const headingId = `${baseId}-heading`;
  const warningId = `${baseId}-warning`;

  const [checked, setChecked] = useState<CheckedRescue | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const busyRef = useRef(false);

  const activeCopy = checked?.id === id ? checked : null;

  async function handleCheck() {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setStatus('Checking for rescue copy…');

    try {
      const text = await readProfileRescue(id);
      if (text === null || text.length === 0) {
        setChecked(null);
        setStatus('No rescue copy found for this profile.');
        return;
      }
      setChecked({ id, text });
      setStatus('Rescue copy found. Review the warning before downloading.');
    } catch {
      setChecked(null);
      setStatus('Could not read the rescue copy.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function handleDownload() {
    if (busyRef.current || !activeCopy) return;
    busyRef.current = true;
    setBusy(true);
    setStatus('Verifying rescue copy…');

    try {
      const latest = await readProfileRescue(id);
      if (latest === null || latest !== activeCopy.text) {
        setChecked(null);
        setStatus('The rescue copy changed or is no longer available. Check for rescue copy again.');
        return;
      }

      const outcome = startLocalDataDownload({
        filename: RESCUE_FILENAME,
        text: latest,
        mime: RESCUE_MIME,
      });
      setStatus(
        outcome === 'started'
          ? 'Rescue text download started.'
          : 'This download could not start.',
      );
    } catch {
      setChecked(null);
      setStatus('Could not verify the rescue copy. Check for rescue copy again.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="backup-pending" aria-labelledby={headingId} aria-busy={busy}>
      <h2 id={headingId}>Save a rescue copy</h2>
      <button
        type="button"
        className="text-button"
        disabled={busy}
        onClick={handleCheck}
      >
        Check for rescue copy
      </button>
      {activeCopy && (
        <>
          <p id={warningId}>
            This is private text that may include timer details. Anyone you share it with can read it. It is not a portable backup and cannot be restored in Tally.
          </p>
          <button
            type="button"
            className="text-button"
            disabled={busy}
            aria-describedby={warningId}
            onClick={handleDownload}
          >
            Download rescue text
          </button>
        </>
      )}
      <p role="status" aria-live="polite" aria-atomic="true" className={status ? 'muted' : 'sr-only'}>
        {status}
      </p>
    </section>
  );
}
