import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type Exam } from '../../domain/exam';
import { StudyTools } from './StudyTools';

const TODAY = '2026-12-16';
const exam = (over: Partial<Exam> = {}): Exam => ({
  id: '3fa1f704-99e8-48cc-87c5-53916e84be8a', name: 'Term test', subject: 'Maths', examDate: '2026-12-20', ...over,
});

function open(exams: Exam[] = [], onSave: (next: Exam[]) => boolean = () => true, readable = true) {
  return render(<StudyTools exams={exams} readable={readable} today={TODAY} onSave={onSave} paused={false} onEditor={() => {}} onDirtyChange={() => {}} onHold={() => {}} />);
}
const form = () => screen.getByRole('dialog');
const date = (value: string) => userEvent.type(form().querySelector('input[type=date]')!, value);

describe('StudyTools exams (B1)', () => {
  // jsdom exposes randomUUID but does not model secure browsing contexts.
  beforeEach(() => { vi.stubGlobal('isSecureContext', true); });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('shows an empty state and an Add exam button', () => {
    open();
    expect(screen.getByRole('button', { name: 'Add exam' })).toBeInTheDocument();
    expect(screen.getByText(/No exams yet/)).toBeInTheDocument();
  });

  it('lists countdowns, with past exams after upcoming ones (B1-01–03)', () => {
    open([
      exam({ id: '4fa1f704-99e8-48cc-87c5-53916e84be8a', name: 'Mock', examDate: '2026-12-15' }),
      exam(),
      exam({ id: '5fa1f704-99e8-48cc-87c5-53916e84be8a', name: 'Viva', examDate: TODAY }),
    ]);
    const rows = screen.getAllByRole('listitem');
    expect(rows.map((r) => within(r).getByRole('strong', { hidden: true }).textContent)).toEqual(['Viva', 'Term test', 'Mock']);
    expect(rows[0]).toHaveTextContent('Today');
    expect(rows[1]).toHaveTextContent('4 days left');
    expect(rows[2]).toHaveTextContent('Past');
  });

  it('saves a new exam with a trimmed name and a generated id (B1-01)', async () => {
    const onSave = vi.fn(() => true);
    open([], onSave);
    await userEvent.click(screen.getByRole('button', { name: 'Add exam' }));
    await userEvent.type(screen.getByLabelText('Exam name'), '  Term test ');
    await userEvent.type(screen.getByLabelText('Subject (optional)'), 'Maths');
    await date('2026-12-20');
    await userEvent.click(screen.getByRole('button', { name: 'Save exam' }));
    expect(onSave).toHaveBeenCalledWith([{ id: expect.any(String), name: 'Term test', subject: 'Maths', examDate: '2026-12-20' }]);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('Exam saved.');
  });

  it.each([
    ['blank name (B1-08)', '   ', '2026-12-20', 'Exam name is required.'],
    ['past date (B1-10)', 'Test', '2026-12-15', 'Exam date must be today or later.'],
    ['no date', 'Test', '', 'Exam date is required.'],
  ])('rejects %s without saving and keeps the dialog', async (_l, name, day, message) => {
    const onSave = vi.fn(() => true);
    open([], onSave);
    await userEvent.click(screen.getByRole('button', { name: 'Add exam' }));
    await userEvent.type(screen.getByLabelText('Exam name'), name);
    if (day) await date(day);
    await userEvent.click(screen.getByRole('button', { name: 'Save exam' }));
    expect(onSave).not.toHaveBeenCalled();
    expect(within(form()).getByText(message)).toBeInTheDocument();
  });

  it('accepts an exam dated today (B1-11)', async () => {
    const onSave = vi.fn(() => true);
    open([], onSave);
    await userEvent.click(screen.getByRole('button', { name: 'Add exam' }));
    await userEvent.type(screen.getByLabelText('Exam name'), 'Viva');
    await date(TODAY);
    await userEvent.click(screen.getByRole('button', { name: 'Save exam' }));
    expect(onSave).toHaveBeenCalled();
  });

  it('keeps the dialog and its entry when persistence fails', async () => {
    open([], () => false);
    await userEvent.click(screen.getByRole('button', { name: 'Add exam' }));
    await userEvent.type(screen.getByLabelText('Exam name'), 'Viva');
    await date('2026-12-20');
    await userEvent.click(screen.getByRole('button', { name: 'Save exam' }));
    expect(screen.getByRole('alert')).toHaveTextContent('could not be saved');
    expect(screen.getByLabelText('Exam name')).toHaveValue('Viva');
  });

  it('edits the date and keeps the id (B1-04)', async () => {
    const onSave = vi.fn(() => true);
    open([exam()], onSave);
    await userEvent.click(screen.getByRole('button', { name: 'Edit Term test' }));
    const input = form().querySelector('input[type=date]') as HTMLInputElement;
    await userEvent.clear(input);
    await userEvent.type(input, '2026-12-22');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(onSave).toHaveBeenCalledWith([exam({ examDate: '2026-12-22' })]);
  });

  it('lets a past exam be renamed while its date stays (B1-16)', async () => {
    const onSave = vi.fn(() => true);
    open([exam({ examDate: '2026-12-15' })], onSave);
    await userEvent.click(screen.getByRole('button', { name: 'Edit Term test' }));
    await userEvent.type(screen.getByLabelText('Exam name'), ' retake');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(onSave).toHaveBeenCalledWith([exam({ name: 'Term test retake', examDate: '2026-12-15' })]);
  });

  it('deletes only the chosen exam after confirmation (B1-05)', async () => {
    const onSave = vi.fn(() => true);
    const science = exam({ id: '6fa1f704-99e8-48cc-87c5-53916e84be8a', name: 'Science', subject: 'Science' });
    open([exam(), science], onSave);
    await userEvent.click(screen.getByRole('button', { name: 'Delete Term test' }));
    expect(screen.getByRole('dialog', { name: 'Delete this exam?' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Delete exam' }));
    expect(onSave).toHaveBeenCalledWith([science]);
    expect(screen.getByRole('status')).toHaveTextContent('Exam deleted.');
  });

  it('keeps an exam when delete is cancelled or fails', async () => {
    const onSave = vi.fn(() => false);
    open([exam()], onSave);
    await userEvent.click(screen.getByRole('button', { name: 'Delete Term test' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete exam' }));
    expect(screen.getByRole('alert')).toHaveTextContent('still saved');
    await userEvent.click(screen.getByRole('button', { name: 'Keep exam' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('Term test')).toBeInTheDocument();
  });

  it('cannot edit exams the app cannot read', () => {
    open([], () => true, false);
    expect(screen.queryByRole('button', { name: 'Add exam' })).toBeNull();
    expect(screen.getByText(/cannot read/)).toBeInTheDocument();
  });
});
