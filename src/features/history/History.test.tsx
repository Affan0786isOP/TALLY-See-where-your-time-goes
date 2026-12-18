import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Session } from '../../domain/session';
import { History } from './History';

let n = 0;
const make = (over: Partial<Session> = {}): Session => ({
  id: `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`,
  studyDate: '2026-12-16', createdAt: 1, subject: 'Maths', minutes: 45, confidence: 3, ...over,
});
// Row text without the Edit / More controls.
const details = (li: HTMLElement) => [...li.querySelectorAll('.history-what, .history-meta')].map((e) => e.textContent).join('');
const show = (sessions: Session[], extra: Partial<Parameters<typeof History>[0]> = {}) =>
  render(<History active sessions={sessions} today="2026-12-16" unavailable={false} onAdd={() => {}} onEdit={() => {}} onMore={() => {}} {...extra} />);

describe('History', () => {
  it('names each row control by session and reports the chosen session', async () => {
    const onEdit = vi.fn();
    const onMore = vi.fn();
    const s = make({ topic: 'Algebra' });
    show([s], { onEdit, onMore });
    await userEvent.click(screen.getByRole('button', { name: 'Edit Maths · Algebra · 16 Dec 2026 · 45 min' }));
    await userEvent.click(screen.getByRole('button', { name: 'More actions for Maths · Algebra · 16 Dec 2026 · 45 min' }));
    expect(onEdit).toHaveBeenCalledWith(s);
    expect(onMore).toHaveBeenCalledWith(s);
  });

  it('groups by day with a semantic date, a subtotal and the session count', () => {
    show([
      make({ subject: 'Science', topic: 'Motion', minutes: 30, confidence: 2, createdAt: 2 }),
      make({ subject: 'Maths', topic: 'Algebra', minutes: 45, confidence: 4 }),
      make({ studyDate: '2026-12-15', subject: 'English', minutes: 60 }),
    ]);
    expect(screen.getByText('3 sessions')).toBeInTheDocument();
    const today = screen.getByRole('heading', { level: 2, name: /Today · 16 Dec 2026/ });
    expect(today.querySelector('time')).toHaveAttribute('datetime', '2026-12-16');
    const group = today.closest('section')!;
    expect(within(group).getByText('1 h 15 min')).toBeInTheDocument();
    expect(within(group).getAllByRole('listitem').map(details)).toEqual([
      'ScienceMotion30 minConfidence 2/5', 'MathsAlgebra45 minConfidence 4/5',
    ]);
    const earlier = screen.getByRole('heading', { level: 2, name: '15 Dec 2026' });
    expect(earlier.querySelector('time')).toHaveAttribute('datetime', '2026-12-15');
    expect(within(earlier.closest('section')!).getByText('1 h')).toBeInTheDocument();
  });

  it('says "1 session" for a single record and omits a missing topic', () => {
    show([make()]);
    expect(screen.getByText('1 session')).toBeInTheDocument();
    expect(details(screen.getByRole('listitem'))).toBe('Maths45 minConfidence 3/5');
  });

  it('SEC-01/02: renders markup in subject and topic as literal text', () => {
    const { container } = show([make({ subject: '<b>Maths</b>', topic: '<img src=x onerror=alert(1)>' })]);
    expect(screen.getByText('<b>Maths</b>', { selector: '.history-subject' })).toBeInTheDocument();
    expect(screen.getByText('<img src=x onerror=alert(1)>')).toBeInTheDocument();
    expect(container.querySelector('b, img')).toBeNull();
  });

  it('F1-23: keeps the full 60-character subject and 120-character topic in the accessible text', () => {
    const subject = 'S'.repeat(60);
    const topic = 'T'.repeat(120);
    show([make({ subject, topic })]);
    expect(screen.getByText(subject, { selector: '.history-subject' })).toBeInTheDocument();
    expect(screen.getByText(topic)).toBeInTheDocument();
  });

  it('shows the empty state with a first-entry button, not the storage failure', async () => {
    const onAdd = vi.fn();
    show([], { onAdd });
    expect(screen.getByRole('heading', { name: 'No sessions yet' })).toBeInTheDocument();
    expect(screen.queryByText(/could not be shown/)).toBeNull();
    expect(screen.queryByText(/^\d+ sessions?$/)).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Add your first session' }));
    expect(onAdd).toHaveBeenCalledOnce();
  });

  it('shows a storage failure instead of the empty state when saved data could not be loaded', () => {
    show([], { unavailable: true });
    expect(screen.getByRole('heading', { name: 'Saved sessions could not be shown' })).toBeInTheDocument();
    expect(screen.queryByText('No sessions yet')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add your first session' })).toBeNull();
  });
});
