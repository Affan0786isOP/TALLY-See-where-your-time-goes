import type { CSSProperties } from 'react';
import { hrefFor } from '../../app/route';
import { formatDuration } from '../../domain/week';
import { added, goal, lowest, progress, revised, science, total, updatedProgress, updatedTotal } from './example';
import { Confidence, Lock, OpenTally } from './PublicParts';
import './story.css';

const weekday = (date: string) => {
  const day = new Date(date + 'T00:00:00Z');
  return isNaN(+day) ? date : day.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
};
const icon = { 'aria-hidden': true, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6 } as const;

// The example stays within one hour, so only its minute digits change.
const meter = {
  '--a': progress.fill, '--b': updatedProgress.fill, '--m0': total % 60, '--d': added.minutes,
} as CSSProperties;

export function Story() {
  return <>
    <section className="story story-session" aria-labelledby="story-session-title">
      <div className="figure-label">Fig. 03 <span>Logging a session</span></div>
      <div className="story-grid">
        <div className="story-intro">
          <h2 id="story-session-title">One more <span>{added.subject}</span> session.</h2>
          <p>Logging {formatDuration(added.minutes)} on {added.topic} brings the weekly total from {formatDuration(total)} to {formatDuration(updatedTotal)}.</p>
        </div>
        <div className="story-sheet">
          <div className="story-head">
            <h3>Session logged <svg {...icon}><path d="m5 12.5 4.5 4.5L19 7" /></svg></h3>
            <span>Today</span>
          </div>
          <dl>
            <div><dt>Subject</dt><dd>{added.subject}</dd></div>
            <div><dt>Topic</dt><dd>{added.topic}</dd></div>
            <div><dt>Duration</dt><dd>{formatDuration(added.minutes)}</dd></div>
            <div><dt>Confidence</dt><dd><Confidence value={added.confidence} /></dd></div>
          </dl>
        </div>
        <div className="story-meter" style={meter}>
          <div className="story-sum">
            <p><b className="story-now" data-h={Math.floor(updatedTotal / 60)}>{formatDuration(updatedTotal)}</b> of {formatDuration(goal)}</p>
            <strong className="story-percent">{updatedProgress.percent}</strong>
          </div>
          <div className="story-bar">
            <div className="story-track" aria-hidden="true"><i /></div>
            <div className="story-add">
              <svg aria-hidden="true" viewBox="0 0 100 10" preserveAspectRatio="none">
                <path d="M0 0V10H100V0" fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              </svg>
              <span>+{formatDuration(added.minutes)}</span>
            </div>
          </div>
          <p className="story-left">{formatDuration(updatedProgress.remaining)} left</p>
        </div>
      </div>
      <div className="story-insights">
        <h3>What <span>changed</span>?</h3>
        <div className="story-sheet story-change">
          <ol className="story-time">
            {[{ day: weekday(science.studyDate), row: science }, { day: 'Today', row: added }].map(({ day, row }) => (
              <li key={day}>
                <i aria-hidden="true" />
                <b>{day}</b>
                <span>{row.subject}</span>
                <Confidence value={row.confidence} />
              </li>
            ))}
          </ol>
          <div className="story-facts">
            {revised && (
              <div>
                <svg {...icon} className="story-ok"><circle cx="12" cy="12" r="10" /><path d="m7.5 12.5 3 3 6-6.5" /></svg>
                <h4>{science.subject} revised today</h4>
                <p>The three-day reminder has cleared.</p>
              </div>
            )}
            <div>
              <svg {...icon}><circle cx="12" cy="12" r="10" /><path d="M12 6v6.5h5" /></svg>
              <h4>Lowest recorded confidence</h4>
              <p>{lowest.subject} · {lowest.rating}/5 on {weekday(lowest.date)}</p>
            </div>
          </div>
        </div>
        <a href={hrefFor('about')}>How TALLY works</a>
      </div>
    </section>

    <section className="story story-tools" aria-labelledby="story-tools-title">
      <div className="figure-label">Fig. 04 <span>Study tools</span></div>
      <h2 id="story-tools-title">Beyond this <span>week.</span></h2>
      <div className="story-tools-grid">
        <div>
          <h3>
            <svg {...icon}><path d="M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3.5 2" /></svg>
            History
          </h3>
          <p>Find past sessions by subject or topic.</p>
        </div>
        <div>
          <h3>
            <svg {...icon}><path d="M4 20v-6m5 6V9m5 11V4m5 16v-9" strokeWidth="2.5" /></svg>
            Study streak
          </h3>
          <p>Compare your current streak with your longest one.</p>
        </div>
        <div>
          <h3>
            <svg {...icon}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5" /></svg>
            Exams
          </h3>
          <p>See a countdown to your next exam on the Dashboard.</p>
        </div>
      </div>
    </section>

    <section className="story story-close" aria-labelledby="story-close-title">
      <span className="story-lock"><Lock /></span>
      <p>Your records stay in this browser.</p>
      <h2 id="story-close-title">Make <span>time</span> count.</h2>
      <p>No account needed. No cloud sync.</p>
      <div className="story-cta">
        <OpenTally />
        <a href={hrefFor('about')}>About Tally</a>
      </div>
    </section>
  </>;
}
