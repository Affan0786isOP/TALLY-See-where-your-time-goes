import { useId, useState } from 'react';
import { formatDateLong, isStudyDate } from '../../domain/calendar';
import type { PeriodComparisonSource } from '../../domain/periodComparison';
import { latestStudyReturn } from '../../domain/studyReturn';
import './study-return-recap.css';

type Props = { source: PeriodComparisonSource; today: string };

function StudyReturnContents({ source, today }: Props) {
  // Recheck on each render from the current caller-supplied snapshot. There is no
  // stored recap or cached copy of the previous verified dates.
  const dates = source.kind === 'confirmed-sessions' ? source.sessions.map(session => session.studyDate) : null;
  if (!dates || !isStudyDate(today) || !dates.every(isStudyDate)) {
    return <p>Recap unavailable. The saved records or local date could not be verified.</p>;
  }

  const result = latestStudyReturn({ status: 'confirmed', dates }, today);
  const eligibleDates = new Set(dates.filter(date => date <= today));
  return (
    <>
      {result ? (
        <p>
          You logged a session on <time dateTime={result.returnedOn}>{formatDateLong(result.returnedOn)}</time> after{' '}
          {result.daysWithoutLog} calendar days with no saved sessions.
        </p>
      ) : (
        <p>{eligibleDates.size === 0 ? 'No saved sessions dated today or earlier.'
          : eligibleDates.size === 1 ? 'Sessions on at least two different dates are needed to show a return to the log.'
          : 'No return after a gap of at least three days was found in the last 30 dates.'}</p>
      )}
      <p className="study-return-recap__note">This describes saved sessions in this browser, not whether you studied on other days.</p>
    </>
  );
}

/** Candidate only: no normal-app mount. The caller owns snapshot verification and the local date. */
export function StudyReturnRecap({ source, today }: Props) {
  const headingId = useId();
  const contentId = useId();
  const [open, setOpen] = useState(false);

  return (
    <section className="study-return-recap" aria-labelledby={headingId}>
      <h2 id={headingId}>Private study recap</h2>
      <p className="study-return-recap__note">An optional look at your saved study log. Nothing is shared.</p>
      <button className="text-button study-return-recap__toggle" type="button"
        aria-expanded={open} aria-controls={contentId} onClick={() => setOpen(value => !value)}>
        {open ? 'Hide private recap' : 'Show private recap'}
      </button>
      <div id={contentId} className="study-return-recap__contents" hidden={!open}>
        {open && <StudyReturnContents source={source} today={today} />}
      </div>
    </section>
  );
}
