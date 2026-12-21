import { Component, type ReactNode, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { formatDateLong } from '../../domain/calendar';
import type { Exam } from '../../domain/exam';
import { formatDuration } from '../../domain/week';
import { canRenderAvatar } from './canRenderAvatar';
import { localPlan } from './plan';
import { blocks, duration, isTopic, prompts, studyWords, type Topic } from './coach';


class AvatarBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

const Avatar = lazy(() => import('./Avatar').catch(() => ({ default: () => <></> })));

export type Props = Omit<Parameters<typeof localPlan>[0], 'available'> & {
  minutes?: (value: number) => string;
  longDate?: (value: string) => string;
  exam?: Exam | null;
  onLog: (subject?: string) => void;
};

export default function Coach({ minutes: displayMinutes = formatDuration, longDate = formatDateLong, exam, onLog, ...facts }: Props) {
  const [available, setAvailable] = useState(15);
  const [topic, setTopic] = useState<Topic>('plan');
  const [question, setQuestion] = useState('');
  const [status, setStatus] = useState('');
  const [animate, setAnimate] = useState(false);
  useEffect(() => {
    if (!window.WebGL2RenderingContext || !window.matchMedia || !canRenderAvatar()) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active), (max-height: 519.98px)');
    const update = () => setAnimate(!document.hidden && !media.matches);
    update();
    document.addEventListener('visibilitychange', update);
    media.addEventListener('change', update);
    return () => {
      document.removeEventListener('visibilitychange', update);
      media.removeEventListener('change', update);
    };
  }, []);
  const active = useRef<AbortController | null>(null);
  const words = studyWords(question);
  const minutes = duration(question, available);
  const { remaining, suggestion } = localPlan({ ...facts, available });
  const low = facts.lowest;
  function cancel() {
    active.current?.abort();
    active.current = null;
  }
  useEffect(() => cancel, []);

  async function ask() {
    if (!words || !minutes || active.current) return;
    if (!navigator.onLine) return setStatus('Offline. Choose a topic above to continue.');
    const controller = new AbortController();
    active.current = controller;
    setStatus('Reading your question…');
    const timer = window.setTimeout(() => controller.abort(), 12000);
    try {
      const reply = await fetch('/api/lumi', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ words }),
        signal: controller.signal, credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer',
      });
      if (!reply.ok) throw new Error();
      const result: unknown = await reply.json();
      if (controller.signal.aborted) throw new Error();
      if (!isTopic(result)) return setStatus('I’m unsure which topic you mean. Choose one above.');
      setTopic(result);
      setAvailable(minutes);
      setStatus('MiniLM matched your question to ' + prompts[result] + '.');
    } catch {
      if (active.current === controller) setStatus('Live matching unavailable. Choose a topic above.');
    } finally {
      window.clearTimeout(timer);
      if (active.current === controller) active.current = null;
    }
  }

  return <div className="lumi-coach">
    {animate && <div className="lumi-avatar" aria-hidden="true">
      <AvatarBoundary><Suspense fallback={null}>
        <Avatar thinking={status === 'Reading your question…'} matched={status.startsWith('MiniLM')} complete={remaining === 0} />
      </Suspense></AvatarBoundary>
    </div>}
    <div className="lumi-topics">{Object.entries(prompts).map(([key, label]) =>
      <button key={key} type="button" aria-pressed={topic === key} onClick={() => {
        cancel(); setStatus(''); setTopic(key as Topic);
      }}>{label}</button>)}</div>
    <label>Time available{' '}
      <select value={available} onChange={e => { cancel(); setStatus(''); setAvailable(Number(e.target.value)); }}>
        {[...new Set([5, 10, 15, 25, 45, 60, available])].sort((a, b) => a - b).map(n =>
          <option key={n} value={n}>{n} min</option>)}
      </select>
    </label>
    <div className="lumi-answer" aria-live="polite" aria-atomic="true">
      {topic === 'plan' && suggestion && <>
        <p>Start with <strong>{suggestion.subject}</strong>. {suggestion.historicalRating === undefined
          ? 'Your last entry for this subject was on '
          : 'Your lowest recorded confidence was ' + suggestion.historicalRating + '/5 on '}
          {longDate(suggestion.date)}.</p>
        <p>{blocks(available, remaining || available)}</p>
        <p>Write down what you remember, then check your notes for gaps.</p>
      </>}
      {topic === 'plan' && !suggestion && <p>Log your first session dated today or earlier for a personalised plan.</p>}
      {topic === 'progress' && <p>You logged {displayMinutes(facts.studied)} of {displayMinutes(facts.goal)} in the last seven days.
        {remaining ? ' You have ' + displayMinutes(remaining) + ' left.' : ' You reached your goal. Extra practice is optional.'}</p>}
      {topic === 'weak' && <p>{low ? low.subject + ' had your lowest recorded confidence of ' + low.rating + '/5 on ' +
        longDate(low.date) + '. Try one question to see how it feels today.' : 'No confidence ratings recorded yet.'}</p>}
      {topic === 'exam' && <p>{exam ? exam.name + ' is on ' + longDate(exam.examDate) +
        '. Try a timed question, then correct one mistake.' : 'No upcoming exam recorded. Add one in Study tools.'}</p>}
      {topic === 'focus' && <p>{blocks(available)}. Log only the time you actually studied.</p>}
    </div>
    <div>{suggestion && <button type="button" className="text-button" onClick={() => onLog(suggestion.subject)}>Log {suggestion.subject}</button>}{' '}
      <button type="button" className="text-button" onClick={() => onLog()}>{suggestion ? 'Choose another subject' : 'Log a study session'}</button></div>
    <form onSubmit={event => { event.preventDefault(); void ask(); }}>
      <label>Ask Lumi
        <input enterKeyHint="send" maxLength={160} value={question} placeholder="What should I study in 45 minutes?"
          onChange={event => { cancel(); setQuestion(event.target.value); setStatus(''); }} />
      </label>
      <p className="muted">{words ? 'Study words sent to Tally when you ask — ' + words : 'The topics above work offline. Your records stay on this device.'}</p>
      {!minutes && <p>Choose 1 to 180 minutes.</p>}
      <button type="submit" className="text-button" disabled={!words || !minutes || status === 'Reading your question…'}>Ask online</button>
      <div role="status">{status}</div>
    </form>
  </div>;
}

