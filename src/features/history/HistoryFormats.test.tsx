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

function renderHistory(formats?: PreferencesData['formats']) {
  return render(
    <History
      active
      sessions={[session]}
      today="2026-12-15"
      unavailable={false}
      formats={formats}
      onAdd={vi.fn()}
      onEdit={vi.fn()}
      onMore={vi.fn()}
    />,
  );
}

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
