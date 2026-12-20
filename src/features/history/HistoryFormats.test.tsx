import { render, screen } from '@testing-library/react';
import { defaultPreferences, type PreferencesData } from '../../domain/preferences';
import type { Session } from '../../domain/session';
import { History } from './History';

const session: Session = {
  id: 'f0000000-0000-4000-8000-000000000001',
  studyDate: '2026-12-16',
  createdAt: Date.parse('2026-12-16T06:30:00Z'),
  subject: 'Maths',
  topic: 'Algebra',
  minutes: 90,
  confidence: 3,
};

const historyView = (formats?: PreferencesData['formats'], sessions: Session[] = [session]) => (
  <History
    active
    sessions={sessions}
    today="2026-12-15"
    unavailable={false}
    formats={formats}
    onAdd={vi.fn()}
    onEdit={vi.fn()}
    onMore={vi.fn()}
  />
);

const renderHistory = (formats?: PreferencesData['formats'], sessions?: Session[]) =>
  render(historyView(formats, sessions));

const withFormats = (patch: Partial<PreferencesData['formats']>) => ({ ...defaultPreferences().formats, ...patch });

describe('History saved formats', () => {
  it('keeps the built-in date and duration text without formats or with default formats', () => {
    for (const formats of [undefined, defaultPreferences().formats]) {
      const { unmount } = renderHistory(formats);
      expect(screen.getByRole('heading', { name: '16 Dec 2026' })).toBeInTheDocument();
      expect(screen.getByText('90 min')).toBeInTheDocument();
      expect(screen.getByText('1 h 30 min', { exact: true })).toBeInTheDocument();
      unmount();
    }
  });

  it('applies the chosen date and duration formats to headings, totals, rows and counts', () => {
    renderHistory({ ...defaultPreferences().formats, date: 'iso', duration: 'words' });
    const heading = screen.getByRole('heading', { name: '2026-12-16' });
    expect(heading.querySelector('time')).toHaveAttribute('datetime', '2026-12-16');
    expect(screen.getAllByText('1 hour 30 minutes', { exact: false }).length).toBeGreaterThan(1);
    expect(screen.queryByText('90 min')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Edit Maths .*2026-12-16.*1 hour 30 minutes/ })).toBeInTheDocument();
  });

  it('supports clock durations and day-first dates', () => {
    renderHistory({ ...defaultPreferences().formats, date: 'dmy', duration: 'clock' });
    expect(screen.getByRole('heading', { name: '16/12/2026' })).toBeInTheDocument();
    expect(screen.getAllByText('1:30', { exact: false }).length).toBeGreaterThan(1);
  });
});

describe('History row accessible labels', () => {
  const labelsFor = (identity: string) => [`Edit ${identity}`, `More actions for ${identity}`];

  it.each([
    ['no saved formats', undefined, 'Maths · Algebra · 16 Dec 2026 · 1 h 30 min'],
    ['default formats', defaultPreferences().formats, 'Maths · Algebra · 16 Dec 2026 · 1 h 30 min'],
    ['iso and words', withFormats({ date: 'iso', duration: 'words' }), 'Maths · Algebra · 2026-12-16 · 1 hour 30 minutes'],
    ['day-first and clock', withFormats({ date: 'dmy', duration: 'clock' }), 'Maths · Algebra · 16/12/2026 · 1:30'],
    ['month-first and compact', withFormats({ date: 'mdy', duration: 'compact' }), 'Maths · Algebra · 12/16/2026 · 1 h 30 min'],
    ['long date and words', withFormats({ date: 'long', duration: 'words' }), 'Maths · Algebra · 16 Dec 2026 · 1 hour 30 minutes'],
  ])('names Edit and More with the %s identity', (_name, formats, identity) => {
    renderHistory(formats);
    for (const name of labelsFor(identity)) expect(screen.getByRole('button', { name })).toBeInTheDocument();
  });

  it('keeps the visible action word at the start of each accessible name', () => {
    renderHistory(withFormats({ date: 'iso', duration: 'clock' }));
    expect(screen.getByRole('button', { name: /^Edit / })).toHaveTextContent(/^Edit$/);
    expect(screen.getByRole('button', { name: /^More actions for / })).toHaveTextContent(/^More$/);
  });

  it('omits the topic separator when a session has no topic', () => {
    renderHistory(withFormats({ date: 'dmy', duration: 'words' }), [{ ...session, topic: '' }]);
    expect(screen.getByRole('button', { name: 'Edit Maths · 16/12/2026 · 1 hour 30 minutes' })).toBeInTheDocument();
  });

  it('refreshes memoized row labels when the saved formats change and restores them on reset', () => {
    const { rerender } = renderHistory(withFormats({ date: 'iso', duration: 'clock' }));
    expect(screen.getByRole('button', { name: 'Edit Maths · Algebra · 2026-12-16 · 1:30' })).toBeInTheDocument();
    rerender(historyView(withFormats({ date: 'dmy', duration: 'words' })));
    expect(screen.queryByRole('button', { name: /2026-12-16/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'More actions for Maths · Algebra · 16/12/2026 · 1 hour 30 minutes' })).toBeInTheDocument();
    rerender(historyView(defaultPreferences().formats));
    expect(screen.getByRole('button', { name: 'Edit Maths · Algebra · 16 Dec 2026 · 1 h 30 min' })).toBeInTheDocument();
  });
});
