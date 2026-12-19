import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { Exam } from '../../domain/exam';
import type { Session } from '../../domain/session';
import type { AuthorityData } from '../../storage/studyAuthorityModel';
import { ProfilePreview } from './ProfilePreview';

function makeSession(index: number, overrides: Partial<Session> = {}): Session {
  return {
    id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
    studyDate: `2026-11-${String((index % 28) + 1).padStart(2, '0')}`,
    createdAt: 1700000000000 + index,
    subject: `Fictional Subject ${index}`,
    topic: `Topic ${index}`,
    minutes: 30 + index * 5,
    confidence: ((index - 1) % 5) + 1,
    ...overrides,
  };
}

function makeExam(index: number, overrides: Partial<Exam> = {}): Exam {
  return {
    id: `10000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
    name: `Fictional Exam ${index}`,
    subject: `Exam Subject ${index}`,
    examDate: `2026-12-${String((index % 28) + 1).padStart(2, '0')}`,
    ...overrides,
  };
}

const sampleSnapshot: AuthorityData = {
  schemaVersion: 1,
  goalMinutes: 750,
  theme: 'dark',
  sessions: [
    makeSession(1, { subject: 'Linear Algebra', topic: 'Eigenvalues', minutes: 90, confidence: 4, studyDate: '2026-11-10' }),
    makeSession(2, { subject: 'Organic Chemistry', topic: undefined, minutes: 45, confidence: 3, studyDate: '2026-11-11' }),
  ],
  exams: [
    makeExam(1, { name: 'Linear Algebra Midterm', subject: 'Mathematics', examDate: '2026-12-05' }),
  ],
};

describe('ProfilePreview', () => {
  it('renders read-only summary, copy boundaries, and no confirmation controls', () => {
    render(<ProfilePreview snapshot={sampleSnapshot} destination="study-copy-2" />);

    const region = screen.getByRole('region', { name: 'Review your copy' });
    expect(region).toBeInTheDocument();

    expect(screen.getByText(/separate local profile/)).toBeVisible();
    expect(screen.getByText(/original records stay in place/)).toBeVisible();
    expect(screen.getByText(/Changes do not sync/)).toBeVisible();
    expect(screen.getByText(/Nothing will be deleted or overwritten/)).toBeVisible();

    expect(screen.getByText('Destination').nextElementSibling).toHaveTextContent('study-copy-2');
    expect(screen.getByText('Weekly goal').nextElementSibling).toHaveTextContent('12 h 30 min');
    expect(screen.getByText('Theme').nextElementSibling).toHaveTextContent('Dark');
    expect(screen.getByText('Saved sessions').nextElementSibling).toHaveTextContent('2');
    expect(screen.getByText('Exams').nextElementSibling).toHaveTextContent('1');

    expect(screen.queryByRole('button', { name: /confirm|copy|restore|delete/i })).not.toBeInTheDocument();
  });

  it('discloses exact fictional session and exam details on demand', async () => {
    const user = userEvent.setup();
    render(<ProfilePreview snapshot={sampleSnapshot} destination="backup-profile" />);

    const sessionSummary = screen.getByText('Saved sessions (2)');
    const sessionDetails = sessionSummary.closest('details')!;
    expect(sessionDetails).not.toHaveAttribute('open');

    await user.click(sessionSummary);
    expect(sessionDetails).toHaveAttribute('open');
    expect(within(sessionDetails).getByText('Linear Algebra')).toBeVisible();
    expect(within(sessionDetails).getByText('Eigenvalues')).toBeVisible();
    expect(within(sessionDetails).getByText('1 h 30 min')).toBeVisible();
    expect(within(sessionDetails).getByText('2026-11-10')).toBeVisible();
    expect(within(sessionDetails).getByText('Confidence 4/5')).toBeVisible();
    expect(within(sessionDetails).getByText('Organic Chemistry')).toBeVisible();
    expect(within(sessionDetails).getByText('45 min')).toBeVisible();

    const examSummary = screen.getByText('Exams (1)');
    const examDetails = examSummary.closest('details')!;
    expect(examDetails).not.toHaveAttribute('open');

    await user.click(examSummary);
    expect(examDetails).toHaveAttribute('open');
    expect(within(examDetails).getByText('Linear Algebra Midterm')).toBeVisible();
    expect(within(examDetails).getByText('Mathematics')).toBeVisible();
    expect(within(examDetails).getByText('2026-12-05')).toBeVisible();
  });

  it('paginates long session and exam lists', async () => {
    const user = userEvent.setup();
    const longSnapshot: AuthorityData = {
      schemaVersion: 1,
      goalMinutes: 600,
      theme: 'light',
      sessions: Array.from({ length: 7 }, (_, i) => makeSession(i + 1)),
      exams: Array.from({ length: 6 }, (_, i) => makeExam(i + 1)),
    };

    render(<ProfilePreview snapshot={longSnapshot} destination="archive-profile" />);

    await user.click(screen.getByText('Saved sessions (7)'));
    const sessionsNav = screen.getByRole('navigation', { name: 'Saved sessions pagination' });
    expect(within(sessionsNav).getByText('Showing 1–5 of 7 (Page 1 of 2)')).toBeVisible();
    expect(within(sessionsNav).getByRole('button', { name: 'Previous' })).toBeDisabled();
    expect(screen.getByText('Fictional Subject 1')).toBeVisible();
    expect(screen.queryByText('Fictional Subject 6')).not.toBeInTheDocument();

    await user.click(within(sessionsNav).getByRole('button', { name: 'Next' }));
    expect(within(sessionsNav).getByText('Showing 6–7 of 7 (Page 2 of 2)')).toBeVisible();
    expect(within(sessionsNav).getByRole('button', { name: 'Next' })).toBeDisabled();
    expect(screen.getByText('Fictional Subject 6')).toBeVisible();
    expect(screen.getByText('Fictional Subject 7')).toBeVisible();
    expect(screen.queryByText('Fictional Subject 1')).not.toBeInTheDocument();

    await user.click(within(sessionsNav).getByRole('button', { name: 'Previous' }));
    expect(within(sessionsNav).getByText('Showing 1–5 of 7 (Page 1 of 2)')).toBeVisible();

    await user.click(screen.getByText('Exams (6)'));
    const examsNav = screen.getByRole('navigation', { name: 'Exams pagination' });
    expect(within(examsNav).getByText('Showing 1–5 of 6 (Page 1 of 2)')).toBeVisible();
    await user.click(within(examsNav).getByRole('button', { name: 'Next' }));
    expect(within(examsNav).getByText('Showing 6–6 of 6 (Page 2 of 2)')).toBeVisible();
    expect(screen.getByText('Fictional Exam 6')).toBeVisible();
  });

  it('renders an accessible empty state when sessions and exams are empty', () => {
    const emptySnapshot: AuthorityData = {
      schemaVersion: 1,
      goalMinutes: 600,
      theme: 'system',
      sessions: [],
      exams: [],
    };

    render(<ProfilePreview snapshot={emptySnapshot} destination="fresh-local" />);

    expect(screen.getByText('Weekly goal').nextElementSibling).toHaveTextContent('10 h');
    expect(screen.getByText('Theme').nextElementSibling).toHaveTextContent('System');
    expect(screen.getByText('Saved sessions').nextElementSibling).toHaveTextContent('0');
    expect(screen.getByText('Exams').nextElementSibling).toHaveTextContent('0');

    expect(screen.getByText('No saved sessions in this snapshot.')).toBeVisible();
    expect(screen.getByText('No exams in this snapshot.')).toBeVisible();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('clamps pagination when a rerendered snapshot has fewer records', async () => {
    const user = userEvent.setup();
    const sevenSessions: AuthorityData = {
      schemaVersion: 1,
      goalMinutes: 600,
      theme: 'system',
      sessions: Array.from({ length: 7 }, (_, i) => makeSession(i + 1)),
      exams: [],
    };

    const { rerender } = render(<ProfilePreview snapshot={sevenSessions} destination="copy-a" />);
    await user.click(screen.getByText('Saved sessions (7)'));
    const nav = screen.getByRole('navigation', { name: 'Saved sessions pagination' });
    await user.click(within(nav).getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Fictional Subject 6')).toBeVisible();

    rerender(
      <ProfilePreview
        snapshot={{ ...sevenSessions, sessions: sevenSessions.sessions.slice(0, 2) }}
        destination="copy-a"
      />,
    );
    expect(screen.getByText('Fictional Subject 1')).toBeVisible();
    expect(screen.getByText('Fictional Subject 2')).toBeVisible();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
});
