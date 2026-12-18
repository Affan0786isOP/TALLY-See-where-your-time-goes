import { useEffect, useState } from 'react';
import type { ShellStorage } from '../../app/state';
import { resolveTheme, systemPrefersDark, type ResolvedTheme } from '../../app/theme';
import { hrefFor } from '../../app/route';
import { formatDuration, goalProgress } from '../../domain/week';
import { DUE_AFTER_DAYS } from '../../domain/reminders';
import { readEntry } from '../../storage/local';
import { Logo } from '../../ui/Logo';
import { ThemeToggle } from '../../ui/ThemeToggle';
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

function SampleWeek() {
  return (
    <figure className="sample-week">
      <figcaption>Fig. 01 <span>Sample week</span></figcaption>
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
        {subjects.filter(row => row.daysAgo >= DUE_AFTER_DAYS).map(row => (
          <div className="week-note" key={row.name}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <circle cx="12" cy="12" r="10" /><path d="M12 5v7h6" />
            </svg>
            {row.name} is due for revision
          </div>
        ))}
      </div>
    </figure>
  );
}

function OpenTally() {
  return <a className="open-tally" href={hrefFor('dashboard')}>Open TALLY <span aria-hidden="true">↗</span></a>;
}

export function Home({ storage }: { storage: ShellStorage }) {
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
    <div className="home">
      <header>
        <a className="home-brand" aria-label="Tally home" href="#/home"><Logo /></a>
        <nav aria-label="Main">
          <a href="#/home" aria-current="page">Home</a>
          <button popoverTarget="about-tally">About</button>
        </nav>
        <ThemeToggle resolved={resolveTheme(pref, dark)} onChoose={choose} />
        <OpenTally />
      </header>
      {failed && <p role="status">Your theme choice could not be saved.</p>}
      <main>
        <div className="home-intro">
          <h1 tabIndex={-1}>See where your<br /> <span>time</span> goes.</h1>
          <p>Log study sessions, track your weekly goal and see which subjects need another look.</p>
          <div className="home-actions">
            <OpenTally />
            <button popoverTarget="how-tally-works">How it works <span aria-hidden="true">↓</span></button>
          </div>
        </div>
        <SampleWeek />
      </main>
      <div popover="auto" id="about-tally">
        <strong>About Tally</strong>
        <p>Tally helps students track study time and decide what to revise. Records stay in this browser, with no account or cloud sync.</p>
        <button popoverTarget="about-tally" popoverTargetAction="hide">Close</button>
      </div>
      <div popover="auto" id="how-tally-works">
        <strong>How it works</strong>
        <p>Log a subject, study time and confidence. Tally adds up the last seven days and flags subjects you haven’t studied for three days.</p>
        <button popoverTarget="how-tally-works" popoverTargetAction="hide">Close</button>
      </div>
    </div>
  );
}
