import { useId, useState } from 'react';
import { formatDateLong, isStudyDate } from '../../domain/calendar';
import {
  DEFAULT_PROGRESS_OPTIONS, MAX_REST_DATES, addRestDate, milestonesReached, milestonesReachedToday,
  personalBests, progressStreak, sharePreviewLines, type ProgressOptions,
} from '../../domain/engagement';
import type { Session } from '../../domain/session';
import { formatDuration } from '../../domain/week';
import { StudyReturnRecap } from '../analytics/StudyReturnRecap';
import './progress.css';

type Props = {
  sessions: readonly Session[];
  today: string;
  verified?: boolean;
  options?: ProgressOptions;
  save: (value: ProgressOptions) => Promise<boolean>;
};

type Toggle = Exclude<keyof ProgressOptions, 'restDates'>;
const TOGGLES: readonly { key: Toggle; label: string }[] = [
  { key: 'streaks', label: 'Show my study streak' },
  { key: 'recap', label: 'Offer a private return recap' },
  { key: 'milestones', label: 'Show milestones' },
  { key: 'personalBests', label: 'Show personal bests' },
  { key: 'celebrations', label: 'Celebrate new milestones (needs milestones)' },
];

const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

function Settings({ options, save }: { options: ProgressOptions; save: Props['save'] }) {
  const restId = useId();
  const [draft, setDraft] = useState<ProgressOptions | null>(null);
  const [restDate, setRestDate] = useState('');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const value = draft ?? options;
  const edit = (next: ProgressOptions) => { setDraft(next); setStatus('idle'); };
  const rest = addRestDate(value.restDates, restDate);

  async function submit() {
    setStatus('saving');
    const ok = await save(value).catch(() => false);
    if (ok) setDraft(null);
    setStatus(ok ? 'saved' : 'failed');
  }

  return (
    <form className="progress__settings" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
      <fieldset disabled={status === 'saving'}>
        <legend>What to show</legend>
        <p className="progress__note">Everything is off until you choose it. Turning one off hides it and keeps every study record.</p>
        {TOGGLES.map(({ key, label }) => (
          <label key={key} className="progress__check">
            <input type="checkbox" checked={value[key]} onChange={(event) => edit({ ...value, [key]: event.currentTarget.checked })} />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      <fieldset disabled={status === 'saving'}>
        <legend>Planned rest days</legend>
        <p className="progress__note">A planned rest day never breaks a study streak and is not counted as a study day.</p>
        <div className="progress__rest-add">
          <label htmlFor={restId}>Rest date</label>
          <input id={restId} type="date" value={restDate} onChange={(event) => setRestDate(event.currentTarget.value)} />
          <button type="button" className="text-button" disabled={!rest}
            onClick={() => { if (rest) { edit({ ...value, restDates: rest }); setRestDate(''); } }}>Add rest day</button>
        </div>
        {restDate && !rest && (
          <p className="progress__note" role="status">
            {value.restDates.length >= MAX_REST_DATES ? `You can plan up to ${MAX_REST_DATES} rest days.`
              : !isStudyDate(restDate) ? 'Choose a valid date.' : 'That date is already planned.'}
          </p>
        )}
        {value.restDates.length > 0 && (
          <ul className="progress__rest-list">
            {value.restDates.map(date => (
              <li key={date}>
                <time dateTime={date}>{formatDateLong(date)}</time>
                <button type="button" className="text-button" aria-label={`Remove rest day ${formatDateLong(date)}`}
                  onClick={() => edit({ ...value, restDates: value.restDates.filter(d => d !== date) })}>Remove</button>
              </li>
            ))}
          </ul>
        )}
      </fieldset>
      <div className="progress__actions">
        <button type="submit" className="primary-button" disabled={status === 'saving' || draft === null}>
          {status === 'saving' ? 'Saving…' : 'Save choices'}
        </button>
        <p className="progress__note" role="status">
          {status === 'saved' ? 'Choices saved.' : status === 'failed' ? 'Could not save. Your choices are not changed.' : ''}
        </p>
      </div>
    </form>
  );
}

function SharePreview({ lines }: { lines: string[] }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <section className="progress__block" aria-label="Share preview">
      <h3>Share preview</h3>
      <p className="progress__note">See exactly what a summary would contain. Nothing is sent or uploaded; you choose whether to copy it anywhere.</p>
      <button type="button" className="text-button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(v => !v)}>
        {open ? 'Hide preview' : 'Preview summary'}
      </button>
      <div id={id} hidden={!open}>
        {open && (lines.length ? (
          <>
            <ul className="progress__preview">{lines.map(line => <li key={line}>{line}</li>)}</ul>
            <p className="progress__note">No subjects, topics, dates or rest days are included.</p>
          </>
        ) : <p className="progress__note">Nothing to share yet.</p>)}
      </div>
    </section>
  );
}

/** Optional, local-only progress. The parent owns persistence through `save` and mounting. */
export function Progress({ sessions, today, verified = true, options = DEFAULT_PROGRESS_OPTIONS, save }: Props) {
  const headingId = useId();
  const valid = verified && isStudyDate(today);
  const streak = valid && options.streaks ? progressStreak(sessions, today, options.restDates) : null;
  const milestones = valid && options.milestones ? milestonesReached(sessions, today) : [];
  const fresh = valid && options.milestones && options.celebrations ? milestonesReachedToday(sessions, today) : [];
  const bests = valid && options.personalBests ? personalBests(sessions, today) : null;
  const lines = valid ? sharePreviewLines(sessions, today, options) : [];

  return (
    <section className="progress" aria-labelledby={headingId}>
      <h2 id={headingId}>Progress</h2>
      <p className="progress__note">Optional and private. Nothing is shared, uploaded or tracked.</p>
      {verified && !valid && <p role="alert">Progress is unavailable. The local date could not be verified.</p>}

      {fresh.length > 0 && (
        <p className="progress__celebrate" role="status">Milestone reached today: {fresh.map(m => m.label).join(', ')}.</p>
      )}

      {streak && (
        <section className="progress__block" aria-label="Study streak">
          <h3>Study streak</h3>
          <p><strong className="tnum">{days(streak.current)}</strong> current, <span className="tnum">{days(streak.longest)}</span> longest.</p>
          {options.restDates.length > 0 && <p className="progress__note">Planned rest days are bridged, not counted.</p>}
        </section>
      )}

      {milestones.length > 0 && (
        <section className="progress__block" aria-label="Milestones">
          <h3>Milestones</h3>
          <ul className="progress__list">{milestones.map(m => <li key={m.id}>{m.label}</li>)}</ul>
        </section>
      )}

      {bests && (
        <section className="progress__block" aria-label="Personal bests">
          <h3>Personal bests</h3>
          {bests.day && bests.week ? (
            <ul className="progress__list">
              <li>Best day: <span className="tnum">{formatDuration(bests.day.minutes)}</span> on <time dateTime={bests.day.date}>{formatDateLong(bests.day.date)}</time></li>
              <li>Best 7 days: <span className="tnum">{formatDuration(bests.week.minutes)}</span> ending <time dateTime={bests.week.endDate}>{formatDateLong(bests.week.endDate)}</time></li>
            </ul>
          ) : <p className="progress__note">Personal bests appear once you have saved sessions.</p>}
          <p className="progress__note">Recalculated from your current records, so edits and deletions are reflected.</p>
        </section>
      )}

      {valid && options.recap && <StudyReturnRecap source={{ kind: 'confirmed-sessions', sessions }} today={today} />}

      {valid && <SharePreview key={JSON.stringify(options)} lines={lines} />}

      <Settings options={options} save={save} />
    </section>
  );
}
