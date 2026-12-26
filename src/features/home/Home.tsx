import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { ShellStorage } from '../../app/state';
import { resolveTheme, systemPrefersDark, type ResolvedTheme } from '../../app/theme';
import type { PublicRoute } from '../../app/route';
import { formatDuration } from '../../domain/week';
import { DUE_AFTER_DAYS } from '../../domain/reminders';
import { readEntry } from '../../storage/local';
import { Navbar } from '../../ui/Navbar';
import './home.css';
import type { AboutProps } from './About';
import { loadAbout, loadedAbout } from './loadAbout';
import { Story } from './Story';
import { OpenTally, PublicFooter } from './PublicParts';
import { added, dayLabels, due, goal, progress, subjects, total } from './example';

const LazyAbout = lazy(() => loadAbout()
  .then(About => ({ default: About }))
  .catch(() => ({ default: ({ headingRef }: AboutProps) => (
    <section>
      <h1 ref={headingRef} tabIndex={-1}>About Tally</h1>
      <p role="alert">This page could not load. Check your connection and reload to try again.</p>
      <button className="text-button" type="button" onClick={() => location.reload()}>Reload</button>
    </section>
  ) })));

function AboutPage() {
  const [About] = useState(() => loadedAbout ?? LazyAbout);
  const pendingFocus = useRef<Element | null>(null);
  const rememberFocus = useCallback((status: HTMLParagraphElement | null) => {
    if (status) pendingFocus.current = document.activeElement;
  }, []);
  const focusHeading = useCallback((heading: HTMLHeadingElement | null) => {
    // The route's focus effect may have run before the lazy heading existed.
    // Respect focus moved to another control while the page was loading.
    if (heading && pendingFocus.current && document.activeElement === pendingFocus.current) {
      heading.focus({ preventScroll: true });
    }
  }, []);
  return (
    <Suspense fallback={<p role="status" ref={rememberFocus}>Loading About…</p>}>
      <About headingRef={focusHeading} />
    </Suspense>
  );
}

const longest = Math.max(...subjects.map(row => row.minutes));
const days = dayLabels.map((label, index) => ({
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
                <div className="review-value"><b>{session.subject}</b>{formatDuration(session.minutes)}</div>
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
              <dt><span>{label}</span> {session.subject}</dt>
              <dd>{formatDuration(session.minutes)}</dd>
            </div>
          ))}
        </dl>
        <RevisionNote showNextSession />
      </div>
    </section>
  );
}

function RevisionNote({ showNextSession = false }: { showNextSession?: boolean }) {
  return due.map(row => (
    <div className="week-note" key={row.subject}>
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="12" cy="12" r="10" /><path d="M12 5v7h6" />
      </svg>
      <span>{row.subject} is due for revision</span>
      {showNextSession && row.subject === added.subject && (
        <span className="review-next">Last studied {row.days} days ago. Today’s session covers {added.topic}.</span>
      )}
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
          {subjects.map(({ subject: name, minutes }) => (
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

export function Home({ storage, route }: { storage: ShellStorage; route: PublicRoute }) {
  const review = useRef<HTMLDivElement>(null);
  function showWeek() {
    const heading = review.current?.querySelector('h2');
    heading?.focus({ preventScroll: true });
    review.current?.scrollIntoView({
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }
  const [pref, setPref] = useState(() =>
    storage.readProfileTheme ? storage.readProfileTheme() : readEntry().theme
  );
  const [dark, setDark] = useState(systemPrefersDark);
  const [failed, setFailed] = useState(false);
  const mounted = useRef(true);
  const saveSeq = useRef(0);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    document.title = route === 'about' ? 'How Tally works · Study goals and revision reminders' : 'Tally · Study time tracker for students';
    const media = matchMedia('(prefers-color-scheme: dark)');
    const sync = () => setDark(media.matches);
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, [route]);
  function choose(theme: ResolvedTheme) {
    setPref(theme);
    const seq = ++saveSeq.current;
    if (storage.saveProfileTheme) {
      setFailed(false);
      void storage.saveProfileTheme(theme).then(
        saved => {
          if (mounted.current && seq === saveSeq.current) setFailed(!saved);
        },
        () => {
          if (mounted.current && seq === saveSeq.current) setFailed(true);
        },
      );
      return;
    }
    setFailed(!(storage.savePublicTheme ?? storage.saveTheme)(theme));
  }

  return (
    <div className="home" id={`/${route}`} tabIndex={-1}>
      <Navbar route={route} resolved={resolveTheme(pref, dark)} onChoose={choose} />
      {failed && <p role="status">{storage.saveProfileTheme
        ? 'Tally could not verify your theme change. Reload to check the saved theme.'
        : 'Your theme choice could not be saved.'}</p>}
      <main>
        {route === 'about' ? <AboutPage /> : <>
          <div className="home-hero">
            <div className="home-intro">
              <h1 tabIndex={-1}>See where your<br /> <span>time</span> goes.</h1>
              <p>Track your study time, see how close you are to your weekly goal and decide what to revise next.</p>
              <div className="home-actions">
                <OpenTally />
                <button onClick={showWeek}>How it works <span aria-hidden="true">↓</span></button>
              </div>
              <small>No account needed. Your records stay in this browser.</small>
            </div>
            <SampleWeek />
          </div>
          <div ref={review}><WeekReview /></div>
          <Story />
        </>}
      </main>
      <PublicFooter />
    </div>
  );
}
