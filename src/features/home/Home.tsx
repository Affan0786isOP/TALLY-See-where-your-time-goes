import { useEffect, useRef, useState } from 'react';
import type { ShellStorage } from '../../app/state';
import { resolveTheme, systemPrefersDark, type ResolvedTheme } from '../../app/theme';
import { hrefFor } from '../../app/route';
import { formatDuration, goalProgress } from '../../domain/week';
import { DUE_AFTER_DAYS } from '../../domain/reminders';
import { readEntry } from '../../storage/local';
import { Navbar } from '../../ui/Navbar';
import './home.css';

// Illustration only. Never load or mutate the student's sessions here.
const subjects = [
  { name: 'Maths', minutes: 90, daysAgo: 0 },
  { name: 'English', minutes: 60, daysAgo: 1 },
  { name: 'Science', minutes: 30, daysAgo: 3 },
];
const total = subjects.reduce((sum, row) => sum + row.minutes, 0);
const longest = Math.max(...subjects.map(row => row.minutes));
const goal = 600;
const progress = goalProgress(total, goal);

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Today'].map((label, index) => ({
  label,
  session: subjects.find(row => row.daysAgo === 6 - index),
}));

function WeekReview() {
  return (
    <section className="week-review" aria-labelledby="review-title">
      <div className="review-head">
        <div>
          <div className="figure-label">Fig. 02 <span>A week in review</span></div>
          <h2 id="review-title" tabIndex={-1}>Where did the <span>time</span> go?</h2>
          <p>Three sessions, three subjects, three hours.</p>
        </div>
        <div className="review-goal">
          Weekly goal
          <div className="sample-metric">
            <span><b>{formatDuration(total)}</b> of {formatDuration(goal)}</span>
            <strong>{progress.percent}</strong>
          </div>
          <div className="week-track" aria-hidden="true"><i style={{ width: progress.fill + '%' }} /></div>
        </div>
      </div>
      <div className="review-sheet">
        <ol className="review-days" aria-label="Sample study time by day">
          {days.map(({ label, session }) => (
            <li key={label}>
              {session && <>
                <div className="review-value"><b>{session.name}</b>{formatDuration(session.minutes)}</div>
                <div className="review-column" style={{ height: `calc(var(--plot) * ${session.minutes / longest})` }}>
                  <div className="review-bar" />
                  {session.daysAgo >= DUE_AFTER_DAYS && (
                    <span className="review-pointer">{session.daysAgo} days ago</span>
                  )}
                </div>
              </>}
              <span className="review-day">{label}</span>
            </li>
          ))}
        </ol>
        <dl className="review-key">
          {days.map(({ label, session }) => session && (
            <div key={label}>
              <dt><span>{label}</span> {session.name}</dt>
              <dd>{formatDuration(session.minutes)}</dd>
            </div>
          ))}
        </dl>
        <RevisionNote />
      </div>
    </section>
  );
}

function RevisionNote() {
  return subjects.filter(row => row.daysAgo >= DUE_AFTER_DAYS).map(row => (
    <div className="week-note" key={row.name}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="12" cy="12" r="10" /><path d="M12 5v7h6" />
      </svg>
      {row.name} is due for revision
    </div>
  ));
}

function SampleWeek() {
  return (
    <figure className="sample-week">
      <figcaption className="figure-label">Fig. 01 <span>Sample week</span></figcaption>
      <div className="week-sheet">
        <div className="sample-metric"><strong>Weekly goal</strong><span>Last 7 days</span></div>
        <div className="sample-metric sample-total">
          <span><b>{formatDuration(total)}</b> of {formatDuration(goal)}</span>
          <strong>{progress.percent}</strong>
        </div>
        <div className="week-track" aria-hidden="true"><i style={{ width: progress.fill + '%' }} /></div>
        <strong>Time by subject</strong>
        <dl>
          {subjects.map(({ name, minutes }) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>
                <svg aria-hidden="true" width="100%" height="18">
                  <rect width={100 * minutes / longest + '%'} height="100%" rx="3" />
                </svg>
                {formatDuration(minutes)}
              </dd>
            </div>
          ))}
        </dl>
        <RevisionNote />
      </div>
    </figure>
  );
}

function OpenTally() {
  return <a className="open-tally" href={hrefFor('dashboard')}>Open TALLY <span aria-hidden="true">↗</span></a>;
}

export function Home({ storage }: { storage: ShellStorage }) {
  const review = useRef<HTMLDivElement>(null);
  function showWeek() {
    const heading = review.current?.querySelector('h2');
    heading?.focus({ preventScroll: true });
    review.current?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }
  const [pref, setPref] = useState(() => readEntry().theme);
  const [dark, setDark] = useState(systemPrefersDark);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    document.title = 'Tally · See where your time goes';
    const media = matchMedia('(prefers-color-scheme: dark)');
    const sync = () => setDark(media.matches);
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  function choose(theme: ResolvedTheme) {
    setPref(theme);
    setFailed(!storage.saveTheme(theme));
  }

  return (
    <div className="home" id="/home">
      <Navbar route="home" resolved={resolveTheme(pref, dark)} onChoose={choose} />
      {failed && <p role="status">Your theme choice could not be saved.</p>}
      <main>
        <div className="home-hero">
          <div className="home-intro">
            <h1 tabIndex={-1}>See where your<br /> <span>time</span> goes.</h1>
            <p>Log study sessions, track your weekly goal and see which subjects need another look.</p>
            <div className="home-actions">
              <OpenTally />
              <button onClick={showWeek}>How it works <span aria-hidden="true">↓</span></button>
            </div>
          </div>
          <SampleWeek />
        </div>
        <div ref={review}><WeekReview /></div>
      </main>
      <div popover="auto" id="about-tally">
        <strong>About Tally</strong>
        <p>Tally helps students track study time and decide what to revise. Records stay in this browser, with no account or cloud sync.</p>
        <button popoverTarget="about-tally" popoverTargetAction="hide">Close</button>
      </div>
    </div>
  );
}
