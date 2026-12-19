import { useState } from 'react';
import { formatDateLong } from '../../domain/calendar';
import { activityLevel, dailyStudyActivity } from '../../domain/dailyStudyActivity';
import type { PeriodComparisonSource } from '../../domain/periodComparison';
import { formatDuration } from '../../domain/week';
import './daily-study-activity.css';

type Activity = NonNullable<ReturnType<typeof dailyStudyActivity>>;

function Week({ days, label }: { days: Activity['last']; label: string }) {
  return (
    <section className="daily-study-activity__week" aria-label={label}>
      <p className="daily-study-activity__label" aria-hidden="true">{label}</p>
      <ol className="daily-study-activity__days" role="list">
        {days.map(({ date, minutes }) => {
          const fullDate = formatDateLong(date);
          const [day, month] = fullDate.split(' ');
          return (
            <li key={date} className="daily-study-activity__day" data-level={activityLevel(minutes)}>
              <time dateTime={date}>
                <span aria-hidden="true">{day} {month?.slice(0, 3)}</span>
                <span className="sr-only">{fullDate}</span>
              </time>
              <span className="daily-study-activity__time">{minutes > 0 ? formatDuration(minutes) : 'No logs'}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function DailyStudyActivity({ source, today }: { source: PeriodComparisonSource; today: string }) {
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
                  <Week days={activity.previous} label="Previous 7 days" />
                  <Week days={activity.last} label="Last 7 days" />
                </>
              )}
          </div>
        )}
      </details>
    </section>
  );
}
