import { useId, useState } from 'react';
import type { Session } from '../../domain/session';
import { createSessionsCsv } from '../../domain/sessionCsv';
import './session-csv.css';

export const CSV_UNAVAILABLE = "CSV export is unavailable because TALLY can't verify all saved sessions.";

export type CsvGuard = { reloadNeeded: boolean; check: () => boolean; verify?: () => Promise<boolean> };

type Props = {
  guard?: CsvGuard;
  rows: readonly Session[];
  filtered: boolean;
  invalid?: boolean;
};

function requestLocalDownload(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  // Keep the URL alive briefly because the browser can consume it after click returns.
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.hidden = true;
  try {
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
  }
}

export function SessionCsvExport({ rows, filtered, invalid = false, guard }: Props) {
  const noteId = useId();
  const [result, setResult] = useState<{ kind: 'requested'; filename: string } | { kind: 'failed' }>();
  const noun = rows.length === 1 ? 'session' : 'sessions';
  const label = filtered
    ? `Export ${rows.length} matching ${noun} as CSV`
    : `Export all ${rows.length} ${noun} as CSV`;

  const [checking, setChecking] = useState(false);
  const download = async () => {
    if (invalid || rows.length === 0 || (guard && !guard.check())) return;
    try {
      if (guard?.verify) {
        setChecking(true);
        if (!await guard.verify() || !guard.check()) {
          setResult({ kind: 'failed' });
          return;
        }
      }
      const csv = createSessionsCsv(rows, filtered ? 'filtered' : 'all', new Date());
      if (!csv) return;
      requestLocalDownload(csv.filename, csv.text);
      setResult({ kind: 'requested', filename: csv.filename });
    } catch {
      setResult({ kind: 'failed' });
    } finally { if (guard?.verify) setChecking(false); }
  };

  return (
    <div className="session-csv">
      <button
        type="button"
        className="text-button"
        disabled={checking || invalid || rows.length === 0 || guard?.reloadNeeded}
        aria-describedby={noteId}
        onClick={download}
      >
        {label}
      </button>
      <p id={noteId} className="session-csv-note">
        {invalid && <>Fix the date range to export. </>}
        {!invalid && rows.length === 0 && <>There are no sessions to export. </>}
        Spreadsheet copy, not a full backup. Anyone you share it with can read your subjects and topics.
        Formula-like text gets a leading apostrophe for safety.
      </p>
      <div className="session-csv-status" data-testid="session-csv-announcement" aria-live="polite" aria-atomic="true">
        {guard?.reloadNeeded
          ? "Saved sessions changed or can't be verified. Reload this tab before exporting."
          : result?.kind === 'requested' && `CSV download requested: ${result.filename}`}
      </div>
      {!guard?.reloadNeeded && result?.kind === 'failed' && (
        <p role="alert" className="form-error">The CSV download could not start. Try again.</p>
      )}
    </div>
  );
}
