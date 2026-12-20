import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Exam } from '../../domain/exam';
import type { Session } from '../../domain/session';
import { EMPTY_STUDY_PLAN, type StudyPlan } from '../../domain/studyPlan';
import { Planning } from './Planning';

const TODAY = '2026-12-19'; // Saturday
const EXAM_ID = '11111111-1111-4111-8111-111111111111';
const session = (studyDate: string, subject: string, minutes = 30, confidence = 4): Session =>
  ({ id: crypto.randomUUID(), studyDate, createdAt: 1, subject, minutes, confidence });
const exam: Exam = { id: EXAM_ID, name: 'Mock paper', subject: 'Physics', examDate: '2026-12-29' };
const plan = (over: Partial<StudyPlan> = {}): StudyPlan => ({ ...EMPTY_STUDY_PLAN, ...over });
const view = (props: Partial<Parameters<typeof Planning>[0]> = {}) => {
  const save = vi.fn().mockResolvedValue(true);
  render(<Planning sessions={[]} exams={[]} today={TODAY} save={save} {...props} />);
  return save;
};

describe('Planning', () => {
  it('explains empty states without inventing data', () => {
    view();
    expect(screen.getByText('Log a study session to see its first review date.')).toBeInTheDocument();
    expect(screen.getByText(/No upcoming exams/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Study Tools' })).toBeInTheDocument();
  });

  it('shows revision priorities with the reason and logs a due revision', async () => {
    const onLogRevision = vi.fn();
    view({ sessions: [session('2026-12-17', 'Physics', 30, 2)], onLogRevision });
    const row = screen.getByRole('heading', { name: 'Physics' }).closest('li')!;
    expect(row).toHaveTextContent('1 day overdue');
    expect(row).toHaveTextContent('Suggested interval of 1 day.');
    await userEvent.click(within(row).getByRole('button', { name: 'Log revision for Physics' }));
    expect(onLogRevision).toHaveBeenCalledWith('Physics');
  });

  it('saves a manual review date and can return to the suggestion', async () => {
    const save = view({ sessions: [session(TODAY, 'Physics', 30, 2)] });
    await userEvent.click(screen.getByText(/Change review date/));
    fireEvent.change(screen.getByLabelText('Review date'), { target: { value: '2026-12-30' } });
    await userEvent.click(screen.getByRole('button', { name: 'Set date' }));
    expect(save).toHaveBeenCalledWith(plan({ reviewDates: [{ subject: 'Physics', date: '2026-12-30' }] }));
  });

  it('resets to the suggested date when a manual one is set', async () => {
    const save = view({
      sessions: [session(TODAY, 'Physics', 30, 2)], plan: plan({ reviewDates: [{ subject: 'Physics', date: '2026-12-30' }] }),
    });
    expect(screen.getByText(/You set this review for/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Use suggested date' }));
    expect(save).toHaveBeenCalledWith(EMPTY_STUDY_PLAN);
  });

  it('sets, shows progress for, and removes a subject goal', async () => {
    const save = view({ sessions: [session(TODAY, 'Physics', 45)], plan: plan({ subjectGoals: [{ subject: 'Physics', minutes: 180 }] }) });
    expect(screen.getByLabelText('Physics goal progress')).toHaveAttribute('value', '45');
    expect(screen.getByText(/2 h 15 min remaining/)).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Goal subject'), '  Maths ');
    await userEvent.type(screen.getByLabelText('Weekly minutes'), '90');
    await userEvent.click(screen.getByRole('button', { name: 'Set subject goal' }));
    expect(save).toHaveBeenLastCalledWith(plan({ subjectGoals: [{ subject: 'Physics', minutes: 180 }, { subject: 'Maths', minutes: 90 }] }));
    await userEvent.click(screen.getByRole('button', { name: 'Remove Physics goal' }));
    expect(save).toHaveBeenLastCalledWith(EMPTY_STUDY_PLAN);
  });

  it('sets an exam preparation target and shows a daily pace', async () => {
    const save = view({ exams: [exam] });
    await userEvent.type(screen.getByLabelText(/Preparation minutes/), '300');
    await userEvent.click(screen.getByRole('button', { name: 'Set preparation target' }));
    expect(save).toHaveBeenCalledWith(plan({ examTargets: [{ examId: EXAM_ID, minutes: 300, from: TODAY }] }));
  });

  it('flags an impossible pace without recommending days longer than 24 hours', () => {
    view({ exams: [exam], plan: plan({ examTargets: [{ examId: EXAM_ID, minutes: 14401, from: TODAY }] }) });
    expect(screen.getByText(/more than 24 hours per day/)).toBeInTheDocument();
    expect(screen.queryByText(/Suggested pace/)).toBeNull();
  });

  it('reports pace for an existing target and asks for a subject when an exam has none', () => {
    view({
      exams: [exam, { ...exam, id: '22222222-2222-4222-8222-222222222222', name: 'Quiz', subject: '' }],
      plan: plan({ examTargets: [{ examId: EXAM_ID, minutes: 300, from: TODAY }] }),
    });
    expect(screen.getByText(/Suggested pace of 30 min per day over 10 days/)).toBeInTheDocument();
    expect(screen.getByText(/Assign a subject in/)).toBeInTheDocument();
  });

  it('adds a weekly block, then skips a missed block and offers restoring it', async () => {
    const save = view({
      sessions: [session('2026-12-11', 'Physics', 60)],
      plan: plan({ timetable: [{ subject: 'Physics', weekday: 5, minutes: 60, from: '2026-12-01' }] }),
    });
    const missed = screen.getByText(/Missed target/).closest('li')!;
    expect(missed).toHaveTextContent('0 min logged of 1 h planned');
    await userEvent.click(within(missed).getByText(/Change this block/));
    await userEvent.click(within(missed).getByRole('button', { name: 'Skip this block' }));
    expect(save).toHaveBeenCalledWith(expect.objectContaining({
      timetableOverrides: [{ subject: 'Physics', date: '2026-12-18', moveTo: null }],
    }));

    await userEvent.type(screen.getByLabelText('Timetable subject'), 'Maths');
    await userEvent.selectOptions(screen.getByLabelText('Weekday'), '3');
    await userEvent.type(screen.getByLabelText('Block minutes'), '45');
    await userEvent.click(screen.getByRole('button', { name: 'Set weekly block' }));
    expect(save).toHaveBeenLastCalledWith(expect.objectContaining({
      timetable: [expect.anything(), { subject: 'Maths', weekday: 3, minutes: 45, from: TODAY }],
    }));
  });

  it('removing a weekly block also drops its overrides', async () => {
    const save = view({
      plan: plan({
        timetable: [{ subject: 'Physics', weekday: 5, minutes: 60, from: '2026-12-01' }],
        timetableOverrides: [{ subject: 'Physics', date: '2026-12-18', moveTo: null }],
      }),
    });
    await userEvent.click(screen.getByText('Manage weekly blocks'));
    await userEvent.click(screen.getByRole('button', { name: 'Remove Friday Physics block' }));
    expect(save).toHaveBeenCalledWith(EMPTY_STUDY_PLAN);
  });

  it('reports a failed save and keeps the form usable', async () => {
    const save = vi.fn().mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('boom')).mockResolvedValue(true);
    view({ save, plan: plan({ subjectGoals: [{ subject: 'Physics', minutes: 60 }] }) });
    const remove = screen.getByRole('button', { name: 'Remove Physics goal' });
    await userEvent.click(remove);
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be saved');
    await userEvent.click(remove);
    expect(await screen.findByRole('alert')).toHaveTextContent('could not be saved');
    await userEvent.click(remove);
    expect(await screen.findByRole('status')).toHaveTextContent('Study plan saved.');
    expect(screen.getByRole('alert')).toBeEmptyDOMElement();
  });

  it('refuses an invalid plan without saving', async () => {
    const save = view();
    await userEvent.type(screen.getByLabelText('Goal subject'), 'Physics');
    fireEvent.change(screen.getByLabelText('Weekly minutes'), { target: { value: '20000' } });
    fireEvent.submit(screen.getByRole('button', { name: 'Set subject goal' }).closest('form')!);
    expect(await screen.findByRole('alert')).toHaveTextContent('Check the subject, minutes and date');
    expect(save).not.toHaveBeenCalled();
  });
});


it('explains rating-based intervals and retains a manual date after a failed save', async () => {
  const save = vi.fn().mockResolvedValue(false);
  view({
    save,
    sessions: [session('2026-12-18', 'Physics', 30, 5), session('2026-12-17', 'Physics', 30, 4)],
    plan: plan({ reviewDates: [{ subject: 'Physics', date: '2026-12-30' }] }),
  });
  expect(screen.getByText(/lowest rating on each study day sets the interval/)).toBeVisible();
  const row = screen.getByRole('heading', { name: 'Physics' }).closest('li')!;
  expect(row).toHaveTextContent('The suggested date is 25 December 2026 (7 days after the last study day).');
  await userEvent.click(within(row).getByText(/Change review date/));
  const date = within(row).getByLabelText('Review date');
  expect(date).toHaveValue('2026-12-30');
  fireEvent.change(date, { target: { value: '2026-12-31' } });
  await userEvent.click(within(row).getByRole('button', { name: 'Set date' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('could not be saved');
  expect(date).toHaveValue('2026-12-31');
  expect(save).toHaveBeenCalledWith(plan({ reviewDates: [{ subject: 'Physics', date: '2026-12-31' }] }));
});
