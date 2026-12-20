import { useId } from 'react';
import { formatDateLong } from '../../domain/calendar';
import type { compareStudyPeriods } from '../../domain/periodComparison';
import type { PreferencesData } from '../../domain/preferences';
import { formatDate, formatMinutes } from '../../domain/preferencesFormat';
import { formatDuration } from '../../domain/week';
import './period-comparison.css';

type PeriodComparison = ReturnType<typeof compareStudyPeriods>;
type ReadyPeriod = Extract<PeriodComparison, { kind: 'ready' }>['current'];
type Range = Extract<PeriodComparison, { kind: 'unavailable' }>['current'];

function PeriodRow({ label, range, period, scale, dateText, durationText }: {
  label: string;
  range: Range;
  period?: ReadyPeriod;
  scale: number;
  dateText: (date: string) => string;
  durationText: (minutes: number) => string;
}) {
  const logged = period !== undefined && period.sessionCount > 0;
  return (
    <div className="period-comparison__row">
      <dt>{label}</dt>
      <dd className="period-comparison__dates">
        <time dateTime={range.from}>{dateText(range.from)}</time>
        {' to '}
        <time dateTime={range.through}>{dateText(range.through)}</time>
      </dd>
      <dd className="period-comparison__total" data-logged={logged || undefined}>
        {logged ? durationText(period.minutes) : period ? 'No saved sessions for these dates' : 'Records unavailable'}
        {logged && scale > 0 && (
          <svg aria-hidden="true" focusable="false" className="period-comparison__bar" viewBox="0 0 100 4" preserveAspectRatio="none">
            <rect className="period-comparison__track" width="100" height="4" />
            <rect className="period-comparison__fill" width={(100 * period.minutes) / scale} height="4" />
          </svg>
        )}
      </dd>
    </div>
  );
}

/** No source reads or clock ownership; consumers must supply a verified comparison. */
export function PeriodComparisonCard({ comparison, formats }: { comparison: PeriodComparison; formats?: PreferencesData['formats'] }) {
  const id = useId();
  const date = formats?.date ?? 'long';
  const duration = formats?.duration ?? 'compact';
  const dateText = date === 'long' ? formatDateLong : (key: string) => formatDate(key, date, 'en');
  const durationText = duration === 'compact' ? formatDuration : (minutes: number) => formatMinutes(minutes, duration, 'en');
  const ready = comparison.kind === 'ready' ? comparison : null;
  const change = ready?.change;
  // With partial comparison data, showing a relative chart would make empty
  // look like measured zero. Only use the common scale with two logged periods.
  const scale = ready && change ? Math.max(ready.current.minutes, ready.previous.minutes) : 0;

  return (
    <section className="period-comparison" aria-labelledby={id}>
      <h2 id={id}>Weekly comparison</h2>

      {comparison.kind === 'invalid-date' ? (
        <p>The local date could not be verified. A study time comparison isn’t available.</p>
      ) : (
        <>
          {comparison.kind === 'unavailable' && <p>Comparison unavailable. Saved records could not be verified. Reload to check again.</p>}
          <dl className="period-comparison__periods">
            <PeriodRow label="Last 7 days" range={comparison.current} period={ready?.current} scale={scale}
              dateText={dateText} durationText={durationText} />
            <PeriodRow label="Previous 7 days" range={comparison.previous} period={ready?.previous} scale={scale}
              dateText={dateText} durationText={durationText} />
          </dl>
          {change && (
            <p className="period-comparison__change">
              {change.direction === 'same' ? 'Same time logged in both periods.'
                : `${durationText(change.minutes)} ${change.direction} logged than in the previous 7 days.`}
            </p>
          )}
          <details className="period-comparison__note">
            <summary>How it works</summary>
            <p>Saved sessions for this site in this browser profile.</p>
            <p>The last 7 days include today, which is still in progress.</p>
          </details>
        </>
      )}
    </section>
  );
}
