import { DUE_AFTER_DAYS } from '../../domain/reminders';
import { formatDuration } from '../../domain/week';
import { Confidence, Lock, OpenTally } from './PublicParts';
import { added, dayLabels, due, github, goal, lowest, portfolio, revised, science, updatedProgress, updatedTotal } from './example';
import './about.css';

export function About() {
  const reminder = due.find(row => row.subject === science.subject);
  return (
    <>
      <section className="about-hero" aria-labelledby="about-title">
        <div className="about-intro">
          <div className="figure-label">About Tally</div>
          <h1 id="about-title" tabIndex={-1}>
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
            <p className="compare-note">Each session adds 30 minutes to your weekly total. You choose the rating.</p>
          </div>
        </figure>
      </section>

      <section className="about-workflow" aria-labelledby="workflow-title">
        <div className="figure-label">The sample week</div>
        <h2 id="workflow-title">What sets a <span>reminder?</span></h2>
        <p className="about-rule">
          A subject is due when {DUE_AFTER_DAYS} calendar days have passed since you last studied it.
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
        <div className="figure-label">Method 02</div>
        <h2 id="maths-title">
          How the <span>numbers</span> work.
        </h2>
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
            <p>Today and the six local calendar dates before it. Tomorrow, Monday drops out.</p>
          </div>
          <div className="maths-formula">
            <h3>Weekly progress</h3>
            <p className="maths-equation">
              {updatedTotal} ÷ {goal} × 100 = {updatedProgress.percent}
            </p>
            <p>Minutes studied ÷ goal minutes × 100</p>
            <div className="week-track" aria-hidden="true">
              <i style={{ width: `${updatedProgress.fill}%` }} />
            </div>
          </div>
        </div>
        <div className="maths-notes">
          <div>
            <h3>Rounding</h3>
            <p>
              Percentages round down to a whole number. When you pass your goal — say 120% — the number keeps
              climbing while the bar stops at 100%.
            </p>
          </div>
          <div>
            <h3>Confidence</h3>
            <p>
              Your lowest rating stays in your history as the subject’s minimum, even after a higher session. When a
              subject becomes due depends only on its last study date, not its confidence.
            </p>
          </div>
        </div>
      </section>

      <section className="about-closing" aria-labelledby="privacy-title">
        <div className="about-closing-grid">
          <div className="about-privacy">
            <div className="about-lock">
              <Lock />
            </div>
            <h2 id="privacy-title">
              Where your <span>records</span> live.
            </h2>
            <p>
              Your study records stay in this browser profile, scoped to this site. Clearing site data can erase them.
            </p>
            <p className="about-privacy-note">No account, cloud backup or cross-device sync.</p>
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
