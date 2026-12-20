import { useId, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  APPROVED_LANGUAGES, DATE_FORMATS, DURATION_FORMATS, LAYOUTS, REVISION_DAY_CHOICES, SNOOZE_DAY_CHOICES,
  THEMES, TIME_FORMATS, WEEK_STARTS, defaultPreferences, preferencesEqual, resetAppearance,
  type PreferencesData,
} from '../../domain/preferences';
import { formatDate, formatMinutes, formatTime } from '../../domain/preferencesFormat';
import { createTranslator, languageNames, type MessageKey, type Translate } from './messages';
import './personalization.css';

export type { PreferencesData };

type Props = {
  preferences?: PreferencesData;
  save: (value: PreferencesData) => Promise<boolean>;
};

type Status = 'idle' | 'saving' | 'saved' | 'failed' | 'reset';

const EXAMPLE_DATE = '2026-03-09';
const EXAMPLE_TIME = new Date(2026, 2, 9, 15, 5);

function Choices<T extends string>({ legend, hint, name, values, label, value, onChange }: {
  legend: string; hint?: string; name: string; values: readonly T[];
  label: (value: T) => string; value: T; onChange: (value: T) => void;
}) {
  const hintId = useId();
  return (
    <fieldset className="preferences-choices" aria-describedby={hint ? hintId : undefined}>
      <legend>{legend}</legend>
      {values.map(choice => (
        <label key={choice}>
          <input type="radio" name={name} checked={value === choice} onChange={() => onChange(choice)} />
          <span>{label(choice)}</span>
        </label>
      ))}
      {hint && <p id={hintId} className="preferences-hint">{hint}</p>}
    </fieldset>
  );
}

function SelectField<T extends string | number>({ label, values, text, value, onChange }: {
  label: string; values: readonly T[]; text: (value: T) => string; value: T; onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={String(value)}
        onChange={event => onChange(values.find(choice => String(choice) === event.target.value) ?? value)}>
        {values.map(choice => <option key={choice} value={String(choice)}>{text(choice)}</option>)}
      </select>
    </div>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="preferences-toggle">
      <input type="checkbox" checked={checked} onChange={event => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

const dayCount = (t: Translate) => (count: number) => t(count === 1 ? 'day' : 'days', { count });

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="preferences-group">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

export function Preferences({ preferences, save }: Props) {
  const base = useMemo(() => preferences ?? defaultPreferences(), [preferences]);
  const [draft, setDraft] = useState<PreferencesData>(base);
  const [status, setStatus] = useState<Status>('idle');
  const busy = useRef(false);
  // Follow the stored value when it changes, unless the student has unsaved edits.
  const [seen, setSeen] = useState(base);
  if (seen !== base) {
    setSeen(base);
    if (preferencesEqual(draft, seen)) setDraft(base);
  }

  const t = useMemo(() => createTranslator(draft.language), [draft.language]);
  const dirty = !preferencesEqual(draft, base);
  const { reminders, formats } = draft;
  const edit = (change: (value: PreferencesData) => PreferencesData) => {
    setDraft(change);
    setStatus('idle');
  };

  async function submit(next: PreferencesData, onSaved: () => void, done: Status) {
    if (busy.current) return;
    busy.current = true;
    setStatus('saving');
    const ok = await save(next).catch(() => false);
    busy.current = false;
    if (ok) onSaved();
    setStatus(ok ? done : 'failed');
  }

  const message: Partial<Record<Status, MessageKey>> = {
    saving: 'saving', saved: 'saved', failed: 'saveFailed', reset: 'resetDone',
  };
  const text = message[status] ?? (dirty ? 'unsaved' : null);

  return (
    <section className="preferences" aria-labelledby="preferences-title">
      <h2 id="preferences-title">{t('title')}</h2>
      <p>{t('intro')}</p>

      <form onSubmit={event => { event.preventDefault(); void submit(draft, () => {}, 'saved'); }}>
        <Group title={t('appearance')}>
          <Choices legend={t('theme')} name="preferences-theme" values={THEMES} value={draft.theme}
            label={value => t(`theme.${value}`)} onChange={theme => edit(d => ({ ...d, theme }))} />
          <Choices legend={t('layout')} hint={t('layoutHint')} name="preferences-layout" values={LAYOUTS}
            value={draft.layout} label={value => t(`layout.${value}`)} onChange={layout => edit(d => ({ ...d, layout }))} />
          <div className="preferences-reset">
            <button type="button" className="text-button" aria-describedby="preferences-reset-scope"
              disabled={status === 'saving'}
              onClick={() => void submit(resetAppearance(base),
                () => setDraft(d => resetAppearance(d)), 'reset')}>
              {t('resetAppearance')}
            </button>
            <p id="preferences-reset-scope" className="preferences-hint">{t('resetScope')}</p>
          </div>
        </Group>

        <Group title={t('reminders')}>
          <Toggle label={t('revisionEnabled')} checked={reminders.revisionEnabled}
            onChange={revisionEnabled => edit(d => ({ ...d, reminders: { ...d.reminders, revisionEnabled } }))} />
          <SelectField label={t('revisionAfterDays')} values={REVISION_DAY_CHOICES} value={reminders.revisionAfterDays}
            text={dayCount(t)} onChange={revisionAfterDays => edit(d => ({ ...d, reminders: { ...d.reminders, revisionAfterDays } }))} />
          <Toggle label={t('backupEnabled')} checked={reminders.backupEnabled}
            onChange={backupEnabled => edit(d => ({ ...d, reminders: { ...d.reminders, backupEnabled } }))} />
          <SelectField label={t('snoozeDays')} values={SNOOZE_DAY_CHOICES} value={reminders.snoozeDays}
            text={dayCount(t)} onChange={snoozeDays => edit(d => ({ ...d, reminders: { ...d.reminders, snoozeDays } }))} />
          <p className="preferences-hint">{t('remindersHint')}</p>
        </Group>

        <Group title={t('formats')}>
          <SelectField label={t('format.date')} values={DATE_FORMATS} value={formats.date}
            text={value => `${t(`date.${value}`)} (${formatDate(EXAMPLE_DATE, value, draft.language)})`}
            onChange={date => edit(d => ({ ...d, formats: { ...d.formats, date } }))} />
          <SelectField label={t('format.time')} values={TIME_FORMATS} value={formats.time}
            text={value => `${t(`time.${value}`)} (${formatTime(EXAMPLE_TIME, value)})`}
            onChange={time => edit(d => ({ ...d, formats: { ...d.formats, time } }))} />
          <SelectField label={t('format.duration')} values={DURATION_FORMATS} value={formats.duration}
            text={value => `${t(`duration.${value}`)} (${formatMinutes(90, value, draft.language)})`}
            onChange={duration => edit(d => ({ ...d, formats: { ...d.formats, duration } }))} />
          <SelectField label={t('format.weekStart')} values={WEEK_STARTS} value={formats.weekStart}
            text={value => t(`week.${value}`)}
            onChange={weekStart => edit(d => ({ ...d, formats: { ...d.formats, weekStart } }))} />
          <p className="preferences-hint">
            {t('example', {
              date: formatDate(EXAMPLE_DATE, formats.date, draft.language),
              time: formatTime(EXAMPLE_TIME, formats.time),
              duration: formatMinutes(90, formats.duration, draft.language),
            })}
          </p>
        </Group>

        <Group title={t('language')}>
          <SelectField label={t('language')} values={APPROVED_LANGUAGES} value={draft.language}
            text={value => languageNames[value]} onChange={language => edit(d => ({ ...d, language }))} />
          <p className="preferences-hint">{t('languageHint')}</p>
        </Group>

        <div className="preferences-actions">
          <button type="submit" className="primary-button" disabled={status === 'saving' || !dirty}>
            {status === 'saving' ? t('saving') : t('save')}
          </button>
          <p className={status === 'failed' ? 'form-error' : 'preferences-hint'}
            role={status === 'failed' ? 'alert' : 'status'}>
            {text ? t(text) : ''}
          </p>
        </div>
      </form>
    </section>
  );
}
