import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Preview } from './Preview';

it('keeps exam metadata optional and explains the unchanged priority', async () => {
  const user = userEvent.setup();
  render(<Preview today="2026-12-19"
    sessions={{ kind: 'confirmed-sessions', sessions: [
      { id: 'fixture-s1', studyDate: '2026-12-11', createdAt: 1, subject: 'Maths', minutes: 20, confidence: 3 },
      { id: 'fixture-s2', studyDate: '2026-12-16', createdAt: 2, subject: 'Science', minutes: 20, confidence: 3 },
    ] }}
    exams={{ kind: 'confirmed-exams', exams: [
      { id: 'fixture-e1', subject: 'Science', name: 'Science exam', examDate: '2026-12-20' },
      { id: 'fixture-e2', subject: 'Maths', name: 'Algebra exam', examDate: '2026-12-24' },
    ] }} />);

  const summary = screen.getByText('Why this subject?');
  expect(summary.closest('details')).not.toHaveAttribute('open');
  await user.click(summary);
  expect(summary.closest('details')).toHaveAttribute('open');
  expect(screen.getByText(/Maths has the highest priority/)).toBeVisible();
  expect(screen.getByText(/Matching exam: Algebra exam/)).toBeVisible();
  expect(screen.queryByText(/Science exam/)).not.toBeInTheDocument();
  expect(screen.getByText(/Matching exams do not change the order/)).toBeVisible();
  expect(screen.getByText(/do not measure exam readiness/)).toBeVisible();
  expect(screen.getByText('24 December 2026')).toHaveAttribute('datetime', '2026-12-24');
});

it('does not display activity or exam context when either snapshot is unverified', () => {
  render(<Preview today="2026-12-19" sessions={{ kind: 'unavailable' }} exams={{ kind: 'confirmed-exams', exams: [] }} />);
  expect(screen.getByText(/could not be verified/)).toBeVisible();
  expect(screen.queryByText('Why this subject?')).not.toBeInTheDocument();
});
