import table from './techniques.json';
import { isTip, tips } from './contract';
import { useState } from 'react';
import { formatDateLong } from '../../domain/calendar';
import type { Exam } from '../../domain/exam';
import { formatDuration } from '../../domain/week';
import { CloudTip } from './CloudTip';
import { localPlan } from './plan';

type Props = Omit<Parameters<typeof localPlan>[0], 'available'> & {
  exam?: Exam | null;
  onLog: (subject?: string) => void;
};

export function Lumi({ exam, onLog, ...facts }: Props) {
  const [expanded, setExpanded] = useState(false);
  const endpoint = '/__lumi/coach';
  const [available, setAvailable] = useState(15);
  const { remaining, suggestion } = localPlan({ ...facts, available });
  const category = (facts.due ? 'gap:' : 'historical-low:') + suggestion?.minutes;
  const technique = (table as Record<string, unknown>)[category];
  return (
    <details onToggle={event => {
      if (event.target === event.currentTarget) setExpanded(event.currentTarget.open);
    }} className="lumi" style={{ overflowWrap: 'anywhere', gridColumn: '1 / -1', marginTop: 'var(--space-4)', padding: '12px 0', borderBlock: '1px solid var(--line)' }}>
      <summary id="lumi-entry" style={{ cursor: 'pointer', fontWeight: 600, paddingBlock: 8 }}>Lumi · What should I study next?</summary>
      <p className="muted">Local suggestions · Calculated on this device.</p>
      {suggestion ? <>
        <label>Time available{' '}
          <select value={available} onChange={event => setAvailable(Number(event.target.value))}>
            {[5, 10, 15, 25].map(value => <option key={value} value={value}>{value} min</option>)}
          </select>
        </label>
        <div aria-live="polite" aria-atomic="true">
          <p>Try <strong>{suggestion.minutes} min of {suggestion.subject}</strong>.{' '}
            {suggestion.historicalRating === undefined
              ? 'Your last entry for this subject was on '
              : `Your lowest recorded confidence was ${suggestion.historicalRating}/5 on `}
            {formatDateLong(suggestion.date)}.
          </p>
          <p>Write down what you remember, then check your notes for gaps.</p>
          <p>{facts.studied ? formatDuration(facts.studied) : '0 min'} logged in the last seven days.{' '}
            {remaining ? `${formatDuration(remaining)} left to reach your weekly goal.` : 'Weekly goal reached. Extra practice is optional.'}
          </p>
        </div>
        {isTip(technique) && <p>AI-selected technique · {tips[technique]}</p>}
        {expanded && import.meta.env.DEV && import.meta.env.MODE === 'lumi' && (
          <CloudTip key={JSON.stringify([facts, available, exam])} endpoint={endpoint}
            request={{ intent: 'revision', subject: 'A', minutes: suggestion.minutes,
              reason: facts.due ? 'gap' : 'historical-low' }} />
        )}
        <button type="button" className="text-button" onClick={() => onLog(suggestion.subject)}>Log {suggestion.subject}</button>{' '}
        <button type="button" className="text-button" onClick={() => onLog()}>Choose another subject</button>
      </> : <>
        <p>Log a session dated today or earlier to get a revision suggestion.</p>
        <button type="button" className="text-button" onClick={() => onLog()}>Log a study session</button>
      </>}
      {exam && <p>Next exam · {exam.name} on {formatDateLong(exam.examDate)}. Try a practice question before the exam.</p>}
    </details>
  );
}
