import { useState } from 'react';
import { inspectStudyRescue, prepareStudyRescueDownload } from '../../storage/backupRescue';
import { startLocalDataDownload } from './startLocalDataDownload';

const sources = [
  ['primary', 'Main data'],
  ['recovery', 'Recovery copy'],
] as const;

export function RescueCopies() {
  const [inspection, setInspection] = useState<ReturnType<typeof inspectStudyRescue>>();
  const [status, setStatus] = useState('');

  function inspect() {
    setInspection(inspectStudyRescue());
    setStatus('');
  }

  function download(source: (typeof sources)[number][0]) {
    if (!inspection) return;
    const draft = prepareStudyRescueDownload(inspection, source, new Date());
    if (draft.kind !== 'ready') {
      setStatus(draft.reason === 'source-changed'
        ? 'The stored copy changed or could not be read. Check for rescue copies again.'
        : 'This download could not start.');
      return;
    }
    setStatus(startLocalDataDownload(draft) === 'started'
      ? 'Rescue download started.'
      : 'This download could not start.');
  }

  return (
    <section className="backup-pending" aria-labelledby="rescue-title">
      <h3 id="rescue-title">Save a rescue copy</h3>
      <p>Keep a private text copy for safekeeping before changing or removing stored data.</p>
      <button className="text-button" type="button" onClick={inspect}>Check for rescue copies</button>
      {inspection && (
        <>
          <p id="rescue-privacy">Anyone you share this file with can read your subjects and topics. This is not a Tally backup.</p>
          <ul>
            {sources.map(([source, label]) => {
              const result = inspection[source];
              return (
                <li key={source}>
                  <strong>{label}: </strong>
                  {result.kind === 'unavailable' ? 'Could not be read.'
                    : result.kind === 'empty' ? 'No readable text to save.'
                    : result.kind === 'not-needed' ? 'No damaged text detected.'
                    : (
                      <>
                        {result.classification === 'newer-version'
                          ? 'This needs a newer version of Tally.'
                          : 'This text cannot be restored in Tally.'}{' '}
                        <button type="button" className="text-button" aria-describedby="rescue-privacy" onClick={() => download(source)}>
                          {source === 'primary' ? 'Download main rescue text' : 'Download recovery rescue text'}
                        </button>
                      </>
                    )}
                </li>
              );
            })}
          </ul>
        </>
      )}
      <p aria-live="polite" aria-atomic="true" className={status ? 'muted' : 'sr-only'}>{status}</p>
    </section>
  );
}
