import { DUE_AFTER_DAYS } from '../../domain/reminders';
import { formatDuration } from '../../domain/week';
import { Confidence, Lock, OpenTally } from './PublicParts';
import { added, dayLabels, github, goal, portfolio, revised, updatedProgress, updatedTotal } from './example';
import './about.css';

export function About() {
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
        <div className="figure-label">Method 01</div>
        <h2 id="workflow-title">
          From a <span>session</span> to a study plan.
        </h2>
        <ol className="about-steps">
          <li className="about-step">
            <span className="about-step-num">01</span>
            <div>
              <h3>Log a session</h3>
              <p>Record the date, subject, minutes and confidence.</p>
            </div>
            <div className="about-step-demo">
              <span className="about-pill">
                {added.subject} · {formatDuration(added.minutes)} · {added.confidence}/5
              </span>
            </div>
          </li>
          <li className="about-step">
            <span className="about-step-num">02</span>
            <div>
              <h3>Check your week</h3>
              <p>See how your last seven days add up.</p>
            </div>
            <div className="about-step-demo">
              <div className="about-step-progress">
                <div className="sample-metric">
                  <span>
                    <b>{formatDuration(updatedTotal)}</b> of {formatDuration(goal)}
                  </span>
                  <strong>{updatedProgress.percent}</strong>
                </div>
                <div className="week-track" aria-hidden="true">
                  <i style={{ width: `${updatedProgress.fill}%` }} />
                </div>
              </div>
            </div>
          </li>
          <li className="about-step">
            <span className="about-step-num">03</span>
            <div>
              <h3>Choose what to revise</h3>
              <p>A subject becomes due after {DUE_AFTER_DAYS} calendar days without a session.</p>
            </div>
            <div className="about-step-demo">
              <span className="about-revised">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 5v7h6" />
                </svg>
                {revised ? `${added.subject} revised today` : `${added.subject} is due for revision`}
              </span>
            </div>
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
