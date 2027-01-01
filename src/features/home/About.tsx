import type { Ref } from 'react';
import { DUE_AFTER_DAYS } from '../../domain/reminders';
import { formatDuration } from '../../domain/week';
import { Confidence, Lock, OpenTally } from './PublicParts';
import { added, dayLabels, due, github, goal, lowest, portfolio, progress, revised, science, total, updatedProgress, updatedTotal } from './example';
import './about.css';

export type AboutProps = { headingRef: Ref<HTMLHeadingElement> };

export function About({ headingRef }: AboutProps) {
  const reminder = due.find(row => row.subject === science.subject);
  return (
    <>
      <section className="about-hero" aria-labelledby="about-title">
        <div className="about-intro">
          <div className="figure-label">About Tally</div>
          <h1 id="about-title" ref={headingRef} tabIndex={-1}>
            What should I<br /> <span>revise</span> next?
          </h1>
          <p>You spent 30 minutes on Maths and 30 on Science. Maths felt clear. Science still felt shaky. Which would you revisit tomorrow?</p>
          <p>Tally saves your confidence rating alongside your study time, so you can use both to plan your next session.</p>
        </div>
        <figure className="about-compare" aria-labelledby="compare-title">
          <div className="about-sheet">
            <h2 id="compare-title">Same time, different confidence</h2>
            <ul className="compare-list">
              <li>
                <span className="compare-subject">Maths</span>
                <span className="compare-duration">{formatDuration(30)}</span>
                <Confidence value={4} />
              </li>
              <li>
                <span className="compare-subject">Science</span>
                <span className="compare-duration">{formatDuration(30)}</span>
                <Confidence value={1} />
              </li>
            </ul>
            <p className="compare-note">In this separate example, each session adds 30 minutes to your weekly total. You choose the rating.</p>
          </div>
        </figure>
      </section>

      <section className="about-workflow" aria-labelledby="workflow-title">
        <div className="figure-label">The sample week</div>
        <h2 id="workflow-title">What sets a <span>reminder?</span></h2>
        <p className="about-rule">
          By default, a subject is due when {DUE_AFTER_DAYS} calendar days have passed since you last studied it.
          Your confidence rating doesn’t change that date. You can always revise sooner.
        </p>
        <ol className="about-steps">
          <li className="about-step">
            <div>
              <h3>Thursday</h3>
              <p>You study {science.subject} for {formatDuration(science.minutes)} and give yourself a low confidence rating.</p>
            </div>
            <div className="about-step-demo"><Confidence value={science.confidence} /></div>
          </li>
          <li className="about-step">
            <div>
              <h3>Sunday morning</h3>
              <p>Your last {science.subject} session was {science.daysAgo} days ago. The reminder appears even if you studied other subjects.</p>
            </div>
            <div className="about-step-demo">{reminder && `${reminder.subject} due for revision`}</div>
          </li>
          <li className="about-step">
            <div>
              <h3>After Sunday’s session</h3>
              <p>You spend {formatDuration(added.minutes)} on {added.topic} and feel more confident.
                {revised && ' The new session clears the reminder.'} Thursday’s {lowest.rating}/5 stays in your history.</p>
            </div>
            <div className="about-step-demo"><Confidence value={added.confidence} /></div>
          </li>
        </ol>
      </section>

      <section className="about-maths" aria-labelledby="maths-title">
        <div className="figure-label">Weekly progress</div>
        <h2 id="maths-title">Where does <span>{updatedProgress.percent}</span> come from?</h2>
        <div className="about-sheet maths-sheet">
          <div className="maths-window">
            <h3>Rolling seven days</h3>
            <ol className="rolling-days" aria-label="Rolling seven-day window">
              {dayLabels.map((label, index) => {
                const isToday = index === dayLabels.length - 1;
                return (
                  <li key={label} className={isToday ? 'is-today' : undefined} aria-current={isToday ? 'date' : undefined}>
                    {label}
                  </li>
                );
              })}
            </ol>
            <p>Today is Sunday in this example. Tally counts today and the previous six days on your local calendar. Tomorrow, the new Monday replaces last Monday.</p>
          </div>
          <div className="maths-formula">
            <h3>Adding {formatDuration(added.minutes)} of Science</h3>
            <p>Before Motion, you had {total} of {goal} minutes ({progress.percent}). The session brings you to {updatedTotal} minutes.</p>
            <p className="maths-equation">
              {updatedTotal} ÷ {goal} × 100 = {updatedProgress.percent}
            </p>
            <div className="week-track" aria-hidden="true">
              <i style={{ width: `${updatedProgress.fill}%` }} />
            </div>
          </div>
        </div>
        <p className="maths-note">
          Tally rounds down to a whole percent. For example, 723 minutes against a {goal}-minute goal
          works out to 120.5%. You see 120%, and the bar stops at 100%.
        </p>
      </section>

      <section className="about-closing" aria-labelledby="privacy-title">
        <div className="about-closing-grid">
          <div className="about-privacy">
            <div className="about-lock">
              <Lock />
            </div>
            <h2 id="privacy-title">
              What stays on <span>this device?</span>
            </h2>
            <p>
              Tally saves your study records for this site in the browser profile you’re using. Clearing site data can erase those records.
            </p>
            <p className="about-privacy-note">There’s no account, cloud backup or sync between devices.</p>
          </div>
          <div className="about-creator">
            <h2 id="creator-title">
              Built by <span>Affan.</span>
            </h2>
            <p>Tally is a non-commercial study planner for students.</p>
            <div className="about-creator-links">
              <a href={portfolio} target="_blank" rel="noopener noreferrer">
                Portfolio <span aria-hidden="true">↗</span>
              </a>
              <a href={github} target="_blank" rel="noopener noreferrer">
                GitHub <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </div>
        <div className="about-cta">
          <OpenTally />
        </div>
      </section>
    </>
  );
}
