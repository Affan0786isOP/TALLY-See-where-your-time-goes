import { render, screen, within } from '@testing-library/react';
import { fourDue } from '../../../tests/fixtures/reminders';
import { Dashboard } from './Dashboard';

const today = '2026-12-16';
const exam = (name: string, subject: string, examDate: string) => ({
  id: crypto.randomUUID(), name, subject, examDate,
});
const props = {
  today, sessions: fourDue, goalMinutes: 600, unavailable: false,
  comparison: { kind: 'confirmed-sessions' as const, sessions: fourDue },
  verifiedExams: true,
  exams: [
    exam('Final', 'Maths', '2026-12-22'),
    exam('Essay', 'English', today),
    exam('Midterm', 'Maths', '2026-12-15'),
    exam('Algebra', 'MATHS', '2026-12-18'),
  ],
  onEditGoal: () => {}, onLogRevision: () => {},
  data: {
    sampleBlock: null, sampleFailed: false, backupPending: false, backupRetryFailed: false,
    onLoadSample: () => {}, onClear: () => {}, onRetryBackup: () => {},
  },
};
const revision = () => within(screen.getByRole('region', { name: 'Time to revise' }));

describe('Revision exam context', () => {
  it('explains the nearest subject match without promoting a sooner exam in another subject', () => {
    render(<Dashboard {...props} />);
    expect(screen.getByRole('region', { name: 'Next exam' })).toHaveTextContent('Essay');
    const action = revision().getByRole('button', { name: 'Log study for Maths' });
    expect(action).toHaveAccessibleDescription(/Matching exam: Algebra.*next exam for Maths.*do not change the order or indicate readiness/);
    expect(revision().getByText(/Matching exam/).querySelector('time')).toHaveAttribute('datetime', '2026-12-18');
  });

  it('includes exam day and removes the description once the last matching exam passes', () => {
    const exams = [exam('Geometry', 'Maths', today)];
    const { rerender } = render(<Dashboard {...props} exams={exams} />);
    expect(revision().getByText(/Matching exam: Geometry/)).toBeVisible();
    rerender(<Dashboard {...props} exams={exams} today="2026-12-17" />);
    expect(revision().queryByText(/Matching exam/)).toBeNull();
    expect(revision().getByRole('button')).not.toHaveAttribute('aria-describedby');
  });

  it('withholds context until the displayed sessions are fully verified', () => {
    const sessions = fourDue.slice(1);
    const { rerender } = render(<Dashboard {...props} sessions={sessions} />);
    expect(revision().queryByText(/Matching exam/)).toBeNull();
    const comparison = { kind: 'confirmed-sessions' as const, sessions };
    rerender(<Dashboard {...props} sessions={sessions} comparison={comparison} partialSessionRecovery />);
    expect(revision().queryByText(/Matching exam/)).toBeNull();
    rerender(<Dashboard {...props} sessions={sessions} comparison={comparison} />);
    expect(revision().getByText(/Matching exam: Essay/)).toBeVisible();
    rerender(<Dashboard {...props} revisionDays={7} />);
    expect(screen.queryByRole('region', { name: 'Time to revise' })).toBeNull();
    expect(screen.queryByText(/Matching exam/)).toBeNull();
  });
});
