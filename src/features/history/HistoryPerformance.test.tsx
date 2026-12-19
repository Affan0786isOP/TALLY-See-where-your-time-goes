import { fireEvent, render, screen } from '@testing-library/react';
import type { Session } from '../../domain/session';
import * as entryDomain from '../../domain/entry';
import { History } from './History';
import * as groupDomain from './group';

const NOW = new Date('2026-12-16T12:00:00+05:30');
const DAY_MS = 86_400_000;
const TAG = 'Unique perf needle';
const SUBJECTS = ['Maths', 'Science', 'English', 'History', 'Physics', 'Chemistry', 'Biology', 'Geography'];

function makeDenseSessions(todayRows = 1439): Session[] {
  const rows: Session[] = [];
  for (let day = 0; day <= 30; day++) {
    const date = new Date(NOW.getTime() - day * DAY_MS);
    for (let j = 0; j < (day === 0 ? todayRows : 2); j++) {
      const serial = rows.length;
      rows.push({
        id: `d5000000-0000-4000-8000-${String(serial + 1).padStart(12, '0')}`,
        studyDate: date.toISOString().slice(0, 10),
        createdAt: date.getTime() - 3_600_000 + j * 1000,
        subject: SUBJECTS[serial % SUBJECTS.length]!,
        topic: serial === 0 ? TAG : `Fictional topic ${serial + 1}`,
        minutes: day === 0 ? 1 : 20,
        confidence: 3,
      });
    }
  }
  return rows;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('History performance and scale', () => {
  it('renders all 150 rows, narrows via accessible search, and restores all rows + focus on Clear all without re-grouping', () => {
    const sessions = makeDenseSessions(90);
    const groupSpy = vi.spyOn(groupDomain, 'groupByDay');
    const suggestionsSpy = vi.spyOn(entryDomain, 'subjectSuggestions');

    const { container } = render(
      <History
        active
        sessions={sessions}
        today="2026-12-16"
        unavailable={false}
        onAdd={vi.fn()}
        onEdit={vi.fn()}
        onMore={vi.fn()}
      />,
    );

    expect(screen.getByText('150 sessions')).toBeInTheDocument();
    expect(container.querySelectorAll('.history-day li')).toHaveLength(150);
    expect(screen.getByText('Export all 150 sessions as CSV')).toBeEnabled();
    expect(groupSpy).toHaveBeenCalledTimes(1);
    expect(suggestionsSpy).toHaveBeenCalledTimes(1);

    // Order preserved: newest today row first (serial 89 has highest createdAt on 2026-12-16).
    const firstRowSubject = container.querySelector('.history-day li .history-topic');
    expect(firstRowSubject).toHaveTextContent('Fictional topic 90');

    const search = screen.getByLabelText('Search subject or topic');
    fireEvent.change(search, { target: { value: TAG } });

    expect(screen.getByText('1 match · 1 min')).toBeInTheDocument();
    expect(container.querySelectorAll('.history-day li')).toHaveLength(1);
    expect(screen.getByText('Export 1 matching session as CSV')).toBeEnabled();
    expect(suggestionsSpy).toHaveBeenCalledTimes(1);

    const callsBeforeClear = groupSpy.mock.calls.length;
    fireEvent.click(screen.getByText('Clear all'));

    expect(search).toHaveFocus();
    expect(search).toHaveValue('');
    expect(screen.getByText('150 sessions')).toBeInTheDocument();
    expect(container.querySelectorAll('.history-day li')).toHaveLength(150);
    expect(screen.getByText('Export all 150 sessions as CSV')).toBeEnabled();
    // Clearing restores the cached allDays grouping without re-sorting all rows.
    expect(groupSpy).toHaveBeenCalledTimes(callsBeforeClear);
    expect(suggestionsSpy).toHaveBeenCalledTimes(1);
  }, 15_000);

  it('keeps row DOM nodes stable across parent re-renders with new handlers and invalid date edits', () => {
    const sessions = makeDenseSessions(90);
    const groupSpy = vi.spyOn(groupDomain, 'groupByDay');

    const { container, rerender } = render(
      <History
        active
        sessions={sessions}
        today="2026-12-16"
        unavailable={false}
        onAdd={() => {}}
        onEdit={() => {}}
        onMore={() => {}}
      />,
    );

    const initialFirstRow = container.querySelector('.history-day li');
    expect(initialFirstRow).not.toBeNull();
    expect(groupSpy).toHaveBeenCalledTimes(1);

    // Re-render with fresh inline callbacks and unchanged sessions.
    rerender(
      <History
        active
        sessions={sessions}
        today="2026-12-16"
        unavailable={false}
        onAdd={() => {}}
        onEdit={() => {}}
        onMore={() => {}}
      />,
    );

    expect(container.querySelector('.history-day li')).toBe(initialFirstRow);
    expect(groupSpy).toHaveBeenCalledTimes(1);

    // Invalid date range keeps last valid results (From >= 2026-12-16 -> 90 today rows) and disables CSV export.
    fireEvent.change(screen.getByLabelText('From', { exact: true }), { target: { value: '2026-12-16' } });
    const callsAfterValidFrom = groupSpy.mock.calls.length;
    fireEvent.change(screen.getByLabelText('To', { exact: true }), { target: { value: '2026-12-15' } });

    expect(screen.getByText('Start date must be on or before end date.')).toBeInTheDocument();
    expect(screen.getByText('Export 90 matching sessions as CSV')).toBeDisabled();
    expect(groupSpy).toHaveBeenCalledTimes(callsAfterValidFrom);
    expect(container.querySelector('.history-day li')).toBe(initialFirstRow);
  }, 15_000);

  it('skips large-history grouping while inactive and performs no network or storage calls', () => {
    const sessions = makeDenseSessions(200);
    const groupSpy = vi.spyOn(groupDomain, 'groupByDay');
    const fetchSpy = vi.fn();
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    vi.stubGlobal('fetch', fetchSpy);

    const { container } = render(
      <History
        active={false}
        sessions={sessions}
        today="2026-12-16"
        unavailable={false}
        onAdd={vi.fn()}
        onEdit={vi.fn()}
        onMore={vi.fn()}
      />,
    );

    expect(container).toBeEmptyDOMElement();
    expect(groupSpy).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(setItemSpy).not.toHaveBeenCalled();
  });
});
