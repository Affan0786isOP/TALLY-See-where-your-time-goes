import { type Ref, memo, useCallback, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { subjectSuggestions } from '../../domain/entry';
import type { DateFormat, DurationFormat, PreferencesData } from '../../domain/preferences';
import { formatDate, formatMinutes } from '../../domain/preferencesFormat';
import type { Session } from '../../domain/session';
import { formatDuration } from '../../domain/week';
import { Modal } from '../../ui/Modal';
import { type Criteria, NO_CRITERIA, RANGE_ERROR, filterSessions, isFiltered, rangeInvalid } from './filter';
import { type DayGroup, dayText, groupByDay, sessionLabel } from './group';
import { CSV_UNAVAILABLE, SessionCsvExport, type CsvGuard } from '../dataProtection/SessionCsvExport';

interface Props {
  active: boolean;
  sessions: readonly Session[];
  today: string;
  /** Saved data could not be loaded, so an empty list is not the user's real history. */
  unavailable: boolean;
  partialSessionRecovery?: boolean;
  csvReadable?: boolean;
  csvGuard?: CsvGuard;
  /** Saved display choices; omitted keeps History's built-in formats. History shows no clock times. */
  formats?: PreferencesData['formats'];
  onAdd: () => void;
  onEdit: (session: Session) => void;
  onMore: (session: Session) => void;
}

// 4.5 C: inline fields on laptops, a Filters sheet on phones (the 768px layout break).
const PHONE = '(max-width: 767.98px)';
const isPhone = () => window.matchMedia?.(PHONE).matches ?? false;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const sumMinutes = (list: readonly Session[]) => list.reduce((sum, s) => sum + s.minutes, 0);

interface Formatters {
  date: (key: string) => string;
  minutes: (minutes: number) => string;
  /** Per-session length; the built-in form is "N min". */
  row: (minutes: number) => string;
}

const DEFAULT_FORMATTERS: Formatters = { date: dayText, minutes: formatDuration, row: (m) => `${m} min` };

// The 'long' date and 'compact' duration choices are History's existing output, so default
// preferences render exactly as before.
function makeFormatters(date: DateFormat | undefined, duration: DurationFormat | undefined): Formatters {
  if (!date || !duration) return DEFAULT_FORMATTERS;
  const minutes = duration === 'compact' ? formatDuration : (m: number) => formatMinutes(m, duration, 'en');
  return {
    date: date === 'long' ? dayText : (key) => formatDate(key, date, 'en'),
    minutes,
    row: duration === 'compact' ? DEFAULT_FORMATTERS.row : minutes,
  };
}

function criteriaText(c: Criteria, fmt: Formatters) {
  return [c.subject, c.from && `From ${fmt.date(c.from)}`, c.to && `To ${fmt.date(c.to)}`].filter(Boolean).join(' · ');
}

interface FieldsProps {
  id: string;
  value: Criteria;
  subjects: readonly string[];
  invalid: boolean;
  onChange: (patch: Partial<Criteria>) => void;
  groupRef?: Ref<HTMLDivElement>;
}

function Fields({ id, value, subjects, invalid, onChange, groupRef }: FieldsProps) {
  // Keep a subject that no longer has records selectable so the choice is never dropped silently.
  const match = subjects.find((s) => s.toLowerCase() === value.subject.toLowerCase());
  const options = match || !value.subject ? subjects : [...subjects, value.subject];
  const dateProps = { type: 'date', 'aria-invalid': invalid || undefined, 'aria-describedby': invalid ? `${id}-error` : undefined } as const;
  return (
    <div className="filter-fields" ref={groupRef}>
      <div className="field">
        <label htmlFor={`${id}-subject`}>Subject</label>
        <select id={`${id}-subject`} value={match ?? value.subject} onChange={(e) => onChange({ subject: e.target.value })}>
          <option value="">All subjects</option>
          {options.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor={`${id}-from`}>From</label>
        <input id={`${id}-from`} {...dateProps} value={value.from} onChange={(e) => onChange({ from: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor={`${id}-to`}>To</label>
        <input id={`${id}-to`} {...dateProps} value={value.to} onChange={(e) => onChange({ to: e.target.value })} />
      </div>
      {invalid && <p id={`${id}-error`} role="alert" className="field-error filter-error">{RANGE_ERROR}</p>}
    </div>
  );
}

const CONFIDENCE_LEVELS = [1, 2, 3, 4, 5] as const;

function renderConfidenceSvg(confidence: number) {
  return (
    <svg width="48" height="8" viewBox="0 0 48 8" aria-hidden="true">
      {CONFIDENCE_LEVELS.map((n) => (
        <circle
          key={n}
          cx={n * 10 - 6}
          cy="4"
          r="3"
          stroke="currentColor"
          fill={n <= confidence ? 'currentColor' : 'none'}
        />
      ))}
    </svg>
  );
}

const CONFIDENCE_ICONS = new Map<number, ReturnType<typeof renderConfidenceSvg>>(
  CONFIDENCE_LEVELS.map((level) => [level, renderConfidenceSvg(level)]),
);

interface HistoryRowProps {
  session: Session;
  fmt: Formatters;
  onEdit: (session: Session) => void;
  onMore: (session: Session) => void;
}

const HistoryRow = memo(function HistoryRow({ session, fmt, onEdit, onMore }: HistoryRowProps) {
  const label = sessionLabel(session, fmt);
  return (
    <li>
      <span className="history-what">
        <span className="history-subject">{session.subject}</span>
        {session.topic && <span className="history-topic">{session.topic}</span>}
      </span>
      <span className="history-meta">
        <span>{fmt.row(session.minutes)}</span>
        <span className="history-confidence">
          {CONFIDENCE_ICONS.get(session.confidence) ?? renderConfidenceSvg(session.confidence)}
          Confidence {session.confidence}/5
        </span>
      </span>
      <span className="history-actions">
        <button type="button" className="text-button row-edit" data-edit={session.id} aria-label={`Edit ${label}`} onClick={() => onEdit(session)}>Edit</button>
        <button type="button" className="text-button row-more" data-more={session.id} aria-label={`More actions for ${label}`} onClick={() => onMore(session)}>More</button>
      </span>
    </li>
  );
});

interface HistoryDayProps {
  day: DayGroup;
  isToday: boolean;
  filtered: boolean;
  fmt: Formatters;
  onEdit: (session: Session) => void;
  onMore: (session: Session) => void;
}

const HistoryDay = memo(function HistoryDay({ day, isToday, filtered, fmt, onEdit, onMore }: HistoryDayProps) {
  return (
    <section className="history-day" aria-labelledby={`day-${day.date}`}>
      <div className="history-day-head">
        <h2 id={`day-${day.date}`}>
          {isToday && 'Today · '}
          <time dateTime={day.date}>{fmt.date(day.date)}</time>
        </h2>
        <span className="history-total">
          {filtered ? 'Matched time · ' : <span className="sr-only">Total </span>}
          {fmt.minutes(day.minutes)}
        </span>
      </div>
      <ul>
        {day.sessions.map((session) => (
          <HistoryRow key={session.id} session={session} fmt={fmt} onEdit={onEdit} onMore={onMore} />
        ))}
      </ul>
    </section>
  );
});

export function History({ active, sessions, today, unavailable, partialSessionRecovery = false, csvReadable = !unavailable, csvGuard, formats, onAdd, onEdit, onMore }: Props) {
  const fmt = useMemo(() => makeFormatters(formats?.date, formats?.duration), [formats?.date, formats?.duration]);
  const inlineRef = useRef<HTMLDivElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<'phone-button' | 'desktop-subject' | null>(null);
  const onEditRef = useRef(onEdit);
  const onMoreRef = useRef(onMore);
  const handleEdit = useCallback((session: Session) => onEditRef.current(session), []);
  const handleMore = useCallback((session: Session) => onMoreRef.current(session), []);
  const subscribePhone = useCallback((notify: () => void) => {
    const media = window.matchMedia?.(PHONE);
    const change = (event: MediaQueryListEvent) => {
      const current = document.activeElement;
      // Snapshot focus before React removes the controls at the old breakpoint.
      pendingFocus.current = event.matches && inlineRef.current?.contains(current)
        ? 'phone-button'
        : !event.matches && current === filterButtonRef.current
          ? 'desktop-subject'
          : null;
      notify();
    };
    media?.addEventListener('change', change);
    return () => media?.removeEventListener('change', change);
  }, []);
  const phone = useSyncExternalStore(subscribePhone, isPhone, () => false);
  const [query, setQuery] = useState('');
  // `form` is what the fields show, `applied` the last valid set the results use,
  // `draft` the phone sheet's unapplied copy (open while non-null, kept across a resize).
  const [form, setForm] = useState<Criteria>(NO_CRITERIA);
  const [applied, setApplied] = useState<Criteria>(NO_CRITERIA);
  const [draft, setDraft] = useState<Criteria | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useLayoutEffect(() => {
    onEditRef.current = onEdit;
    onMoreRef.current = onMore;
  }, [onEdit, onMore]);

  useLayoutEffect(() => {
    const target = pendingFocus.current;
    pendingFocus.current = null;
    // Don't steal focus if another control or route has already taken it.
    if (!active || document.activeElement !== document.body) return;
    if (phone && target === 'phone-button') filterButtonRef.current?.focus();
    if (!phone && target === 'desktop-subject') inlineRef.current?.querySelector('select')?.focus();
    // Preserve the phone sheet's unapplied draft and its existing focus fallback.
    if (!phone && draft && document.activeElement === document.body) searchRef.current?.focus();
  }, [active, phone, draft]);

  const canShow = active && !unavailable && sessions.length > 0;
  const filtered = isFiltered(applied, query);
  const draftInvalid = draft !== null && rangeInvalid(draft);

  const subjects = useMemo(
    () => (canShow ? subjectSuggestions(sessions, today) : []),
    [canShow, sessions, today],
  );
  const allDays = useMemo(
    () => (canShow ? groupByDay(sessions) : []),
    [canShow, sessions],
  );
  const allCsvRows = useMemo(
    () => (canShow ? allDays.flatMap((day) => day.sessions) : []),
    [canShow, allDays],
  );
  const shown = useMemo(
    () => (canShow ? (filtered ? filterSessions(sessions, applied, query) : sessions) : []),
    [canShow, filtered, sessions, applied, query],
  );
  const days = useMemo(
    () => (canShow ? (filtered ? (shown.length === 0 ? [] : groupByDay(shown)) : allDays) : []),
    [canShow, filtered, shown, allDays],
  );
  const shownMinutes = useMemo(
    () => (canShow && filtered ? sumMinutes(shown) : 0),
    [canShow, filtered, shown],
  );
  const csvRows = useMemo(
    () => (canShow ? (filtered ? days.flatMap((day) => day.sessions) : allCsvRows) : []),
    [canShow, filtered, days, allCsvRows],
  );
  const preview = useMemo(
    () => (canShow && draft ? filterSessions(sessions, draftInvalid ? applied : draft, query) : []),
    [canShow, draft, sessions, draftInvalid, applied, query],
  );
  const previewMinutes = useMemo(
    () => (canShow && draft ? sumMinutes(preview) : 0),
    [canShow, draft, preview],
  );

  // Keep filters in memory across route changes without rendering hidden rows.
  if (!active && draft) setDraft(null);
  if (!active) return null;
  if (unavailable) {
    return (
      <section className="history-empty">
        <h2>Saved sessions could not be shown</h2>
        <p>Your saved sessions could not be loaded, so nothing is listed here. See the notice above.</p>
      </section>
    );
  }
  if (sessions.length === 0) {
    return (
      <section className="history-empty">
        <svg className="journal-art" viewBox="0 0 160 110" fill="none" aria-hidden="true">
          <ellipse cx="79" cy="97" rx="61" ry="7" fill="#51527B" />
          <g stroke="#191931" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
            <path fill="#B6B5FF" d="M9 29h142v65H9z" />
            <path fill="#F4F3FF" d="M80 25Q50 9 15 19v68q35-9 65 6 30-15 65-6V19q-35-10-65 6Z" />
            <path d="M80 25v68M28 36q19-4 37 2m-37 12q19-4 37 2m-37 12q11-2 22 0" />
            <path fill="#FFACC1" d="m92 61 36-53q4-6 10-2l5 4q4 3 1 8L107 71l-20 8Z" />
            <path fill="#F4F3FF" d="m92 61 15 10-20 8Z" />
            <path d="m124 14 15 10" />
          </g>
        </svg>
        <h2>No sessions yet</h2>
        <p>Sessions you add will be listed here by day.</p>
        <button type="button" className="primary-button" onClick={onAdd}>Add your first session</button>
        {csvReadable ? <SessionCsvExport rows={sessions} filtered={false} guard={csvGuard} /> : <p>{CSV_UNAVAILABLE}</p>}
      </section>
    );
  }

  const formInvalid = rangeInvalid(form);

  const edit = (patch: Partial<Criteria>) => {
    setDraft(null);
    const next = { ...form, ...patch };
    setForm(next);
    if (!rangeInvalid(next)) setApplied(next);
  };
  const clearAll = () => {
    flushSync(() => { setQuery(''); setForm(NO_CRITERIA); setApplied(NO_CRITERIA); setDraft(null); });
    searchRef.current?.focus();
  };
  const showResults = () => {
    if (!draft) return;
    if (draftInvalid) { document.getElementById('sheet-from')?.focus(); return; }
    setForm(draft);
    setApplied(draft);
    setDraft(null);
  };

  return (
    <>
      <div role="search" aria-label="Filter history" className="history-filters">
        <div className="field filter-search">
          <label htmlFor="history-search">Search subject or topic</label>
          <div className="search-box">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
            </svg>
            <input ref={searchRef} id="history-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>
        {phone ? (
          <button
            ref={filterButtonRef}
            type="button"
            className="text-button filters-open"
            aria-haspopup="dialog"
            onClick={(event) => {
              // WebKit does not focus buttons on pointer activation. Give the modal a real opener.
              event.currentTarget.focus({ preventScroll: true });
              setDraft(form);
            }}
          >Filters</button>
        ) : (
          <Fields groupRef={inlineRef} id="inline" value={form} subjects={subjects} invalid={formInvalid} onChange={edit} />
        )}
        {(filtered || formInvalid) && (
          <div className="filters-active">
            {phone && <span>{criteriaText(applied, fmt)}</span>}
            <button type="button" className="text-button" onClick={clearAll}>Clear all</button>
          </div>
        )}
        {phone && formInvalid && <p role="alert" className="field-error filter-error">{RANGE_ERROR}</p>}
      </div>
      <p className="history-count" aria-live="polite">
        {filtered
          ? `${partialSessionRecovery
            ? plural(shown.length, 'matching recovered session', 'matching recovered sessions')
            : plural(shown.length, 'match', 'matches')} · ${fmt.minutes(shownMinutes)}`
          : partialSessionRecovery
            ? plural(sessions.length, 'recovered session', 'recovered sessions')
            : plural(sessions.length, 'session', 'sessions')}
      </p>
      {csvReadable
        ? <SessionCsvExport rows={csvRows} filtered={filtered} invalid={formInvalid} guard={csvGuard} />
        : <p>{CSV_UNAVAILABLE}</p>}
      {shown.length === 0 && (
        <p className="history-none">
          {partialSessionRecovery ? 'No matching recovered sessions.' : 'No matching sessions.'} Try another subject or date range.
        </p>
      )}
      {days.map((day) => (
        <HistoryDay
          key={day.date}
          day={day}
          isToday={day.date === today}
          filtered={filtered}
          fmt={fmt}
          onEdit={handleEdit}
          onMore={handleMore}
        />
      ))}
      {phone && draft && (
        <Modal labelledBy="filters-title" className="confirm filters" containOutsideTab onEscape={() => setDraft(null)}>
          <div className="sheet-head">
            <h2 id="filters-title">Filters</h2>
            <button type="button" className="text-button" onClick={() => setDraft(null)}>Cancel</button>
          </div>
          <Fields id="sheet" value={draft} subjects={subjects} invalid={draftInvalid} onChange={(patch) => setDraft({ ...draft, ...patch })} />
          <p className="filters-preview" aria-live="polite">
            {plural(preview.length, 'match', 'matches')} · {fmt.minutes(previewMinutes)}
          </p>
          <div className="confirm-actions">
            <button type="button" className="primary-button" onClick={showResults}>Show results</button>
            <button type="button" className="text-button" onClick={clearAll}>Clear all</button>
          </div>
        </Modal>
      )}
    </>
  );
}
