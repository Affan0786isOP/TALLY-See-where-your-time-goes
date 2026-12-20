import { useState } from 'react';
import type { PreferencesData } from '../../domain/preferences';
import { formatDate, formatMinutes } from '../../domain/preferencesFormat';
import { activityLevel, dailyStudyActivity } from '../../domain/dailyStudyActivity';
import type { PeriodComparisonSource } from '../../domain/periodComparison';
import './daily-study-activity.css';

type Activity = NonNullable<ReturnType<typeof dailyStudyActivity>>;

function DayLabel({ date, format = 'long' }: { date: string; format?: PreferencesData['formats']['date'] }) {
  const fullDate = formatDate(date, format, 'en');
  if (format !== 'long') return <time dateTime={date}>{fullDate}</time>;
  const [day, month] = fullDate.split(' ');
  return (
    <time dateTime={date}>
      <span aria-hidden="true">{day} {month?.slice(0, 3)}</span>
      <span className="sr-only">{fullDate}</span>
    </time>
  );
}

function Week({ days, label, formats }: { days: Activity['last']; label: string; formats?: PreferencesData['formats'] }) {
  return (
    <section className="daily-study-activity__week" aria-label={label}>
      <p className="daily-study-activity__label" aria-hidden="true">{label}</p>
      <ol className="daily-study-activity__days" role="list">
        {days.map(({ date, minutes }) => (
          <li key={date} className="daily-study-activity__day" data-level={activityLevel(minutes)}>
            <DayLabel date={date} format={formats?.date} />
            <span className="daily-study-activity__time">{minutes > 0 ? formatMinutes(minutes, formats?.duration ?? 'compact', 'en') : 'No logs'}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function DailyStudyActivity({ source, today, formats }: { source: PeriodComparisonSource; today: string; formats?: PreferencesData['formats'] }) {
  const [open, setOpen] = useState(false);
  const activity = open ? dailyStudyActivity(source, today) : null;

  return (
    <section className="daily-study-activity" aria-label="Daily study activity">
      <details onToggle={event => setOpen(event.currentTarget.open)}>
        <summary>View study time by day</summary>
        {open && (
          <div className="daily-study-activity__body">
            {!activity ? <p>Daily study activity unavailable. Saved records or the local date could not be verified.</p>
              : !activity.hasLogs ? <p>No saved sessions in these 14 days.</p>
              : (
                <>
                  <p>Saved session time by local date. Today is still in progress. No logs means no saved sessions for that date.</p>
                  <Week days={activity.previous} label="Previous 7 days" formats={formats} />
                  <Week days={activity.last} label="Last 7 days" formats={formats} />
                </>
              )}
          </div>
        )}
      </details>
    </section>
  );
}
