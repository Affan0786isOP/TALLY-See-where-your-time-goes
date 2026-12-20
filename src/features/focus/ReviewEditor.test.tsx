import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Session } from '../../domain/session';
import type { PendingReview } from '../../storage/profileFocus';
import { ReviewEditor, type ReviewEditorProps } from './ReviewEditor';

const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function makeDraft(overrides: Partial<PendingReview> = {}): PendingReview {
  return {
    mode: 'pomodoro',
    review: {
      runId: 'run-1',
      checkElapsed: false,
      rounds: [
        {
          round: 1,
          subject: 'Maths',
          topic: 'Algebra',
          activeMs: 1_500_000,
          endedAt: Date.UTC(2026, 11, 19, 10, 25),
          studyDate: '2026-12-19',
          provenance: 'observed',
          unfinished: false,
        },
        {
          round: 2,
          subject: 'Maths',
          topic: 'Calculus',
          activeMs: 900_000,
          endedAt: Date.UTC(2026, 11, 19, 10, 50),
          studyDate: '2026-12-19',
          provenance: 'observed',
          unfinished: false,
        },
      ],
    },
    ...overrides,
  };
}

function renderEditor(overrides: Partial<ReviewEditorProps> = {}) {
  const onCommand = vi.fn<ReviewEditorProps['onCommand']>().mockResolvedValue(true);
  const props: ReviewEditorProps = {
    draft: makeDraft(),
    sessions: [],
    busy: false,
    onCommand,
    ...overrides,
  };
  const view = render(<ReviewEditor {...props} />);
  return { ...view, onCommand, props };
}

describe('ReviewEditor', () => {
  it('derives grouped and separate previews with inclusion checkboxes, measured seconds, and date', async () => {
    const user = userEvent.setup();
    renderEditor();

    expect(screen.getByRole('radio', { name: 'Grouped' })).toBeChecked();
    expect(screen.getByText(/Round 1: Maths · Algebra · 1500 sec · 2026-12-19/)).toBeInTheDocument();
    expect(screen.getByText(/Round 2: Maths · Calculus · 900 sec · 2026-12-19/)).toBeInTheDocument();
    expect(screen.getByText(/Included measured time: 2400 sec \(40 min proposed\)/)).toBeInTheDocument();

    expect(screen.getAllByLabelText('Subject')).toHaveLength(1);
    expect(screen.getByLabelText('Minutes')).toHaveValue('40');

    await user.click(screen.getByRole('radio', { name: 'Separate' }));
    expect(screen.getAllByLabelText('Subject')).toHaveLength(2);
    expect(screen.getAllByLabelText('Minutes').map((el) => (el as HTMLInputElement).value)).toEqual(['25', '15']);

    await user.click(screen.getByRole('checkbox', { name: /Round 2/ }));
    expect(screen.getAllByLabelText('Subject')).toHaveLength(1);
    expect(screen.getByText(/Included measured time: 1500 sec \(25 min proposed\)/)).toBeInTheDocument();
  });

  it('requires manual confidence and blocks save when ineligible', async () => {
    const user = userEvent.setup();
    const { onCommand } = renderEditor();

    const submit = screen.getByRole('button', { name: 'Review changes' });
    expect(submit).toBeDisabled();
    expect(screen.getByText('Select a confidence rating.')).toBeInTheDocument();

    for (const radio of within(screen.getByRole('group', { name: 'Confidence' })).getAllByRole('radio')) {
      expect(radio).not.toBeChecked();
    }

    await user.click(screen.getByRole('radio', { name: '4' }));
    expect(submit).toBeEnabled();

    await user.click(screen.getByRole('checkbox', { name: /Round 1/ }));
    await user.click(screen.getByRole('checkbox', { name: /Round 2/ }));
    expect(screen.getByText(/No eligible sessions to save/)).toBeInTheDocument();
    expect(submit).toBeDisabled();
    expect(onCommand).not.toHaveBeenCalled();
  });

  it('validates editable fields and daily cap against existing sessions', async () => {
    const user = userEvent.setup();
    const existing: Session[] = [
      {
        id: 'a145ee37-881d-4263-93f9-2af31ce54c87',
        studyDate: '2026-12-19',
        createdAt: 1000,
        subject: 'History',
        minutes: 1410,
        confidence: 3,
      },
    ];
    renderEditor({ sessions: existing });

    await user.click(screen.getByRole('radio', { name: '5' }));
    expect(screen.getByText(/Daily cap of 1,440 minutes exceeded/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Review changes' })).toBeDisabled();

    const minutesInput = screen.getByLabelText('Minutes');
    await user.clear(minutesInput);
    await user.type(minutesInput, '30');
    expect(screen.queryByText(/Daily cap of 1,440 minutes exceeded/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Review changes' })).toBeEnabled();
  });

  it('submits prepare-review with stable UUIDs, never auto-confirms, and preserves fields on failure', async () => {
    const user = userEvent.setup();
    const onCommand = vi
      .fn<ReviewEditorProps['onCommand']>()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);

    renderEditor({ onCommand });

    const subjectInput = screen.getByLabelText('Subject');
    const topicInput = screen.getByLabelText('Topic (optional)');
    const minutesInput = screen.getByLabelText('Minutes');
    const dateInput = screen.getByLabelText('Study date');

    await user.clear(subjectInput);
    await user.type(subjectInput, '  Physics  ');
    await user.type(topicInput, 'Mechanics');
    await user.clear(minutesInput);
    await user.type(minutesInput, '35');
    await user.clear(dateInput);
    await user.type(dateInput, '2026-12-18');
    await user.click(screen.getByRole('radio', { name: '4' }));

    await user.click(screen.getByRole('button', { name: 'Review changes' }));

    expect(onCommand).toHaveBeenCalledTimes(1);
    const firstCall = onCommand.mock.calls[0]![0];
    expect(firstCall.kind).toBe('prepare-review');
    if (firstCall.kind !== 'prepare-review') throw new Error('Expected prepare-review');

    expect(firstCall.id).toBe('run-1');
    expect(firstCall.view).toBe('grouped');
    expect(firstCall.excluded).toEqual([]);
    expect(firstCall.entries).toHaveLength(1);
    const firstId = firstCall.entries[0]!.id;
    expect(firstId).toMatch(UUID_PATTERN);
    expect(firstCall.entries[0]).toMatchObject({
      subject: 'Physics',
      topic: 'Mechanics',
      minutes: 35,
      studyDate: '2026-12-18',
      confidence: 4,
    });

    expect(screen.getByRole('alert')).toHaveTextContent(/Could not prepare review/);
    expect(screen.getByLabelText('Subject')).toHaveValue('  Physics  ');
    expect(screen.getByLabelText('Topic (optional)')).toHaveValue('Mechanics');
    expect(screen.getByLabelText('Minutes')).toHaveValue('35');
    expect(screen.getByLabelText('Study date')).toHaveValue('2026-12-18');
    expect(screen.getByRole('radio', { name: '4' })).toBeChecked();

    await user.click(screen.getByRole('button', { name: 'Review changes' }));
    expect(onCommand).toHaveBeenCalledTimes(2);
    const secondCall = onCommand.mock.calls[1]![0];
    if (secondCall.kind !== 'prepare-review') throw new Error('Expected prepare-review');
    expect(secondCall.entries[0]!.id).toBe(firstId);
    expect(onCommand.mock.calls.some(([cmd]) => cmd.kind === 'confirm-review')).toBe(false);
  });

  it('renders prepared batch rows and dispatches confirm-review or reopen-review', async () => {
    const user = userEvent.setup();
    const preparedDraft = makeDraft({
      batch: {
        generation: '["default",1]',
        view: 'grouped',
        excluded: [],
        entries: [
          {
            id: 'e145ee37-881d-4263-93f9-2af31ce54c87',
            studyDate: '2026-12-19',
            createdAt: Date.UTC(2026, 11, 19, 10, 50),
            subject: 'Maths',
            topic: 'Algebra',
            minutes: 40,
            confidence: 4,
          },
        ],
      },
    });
    const { onCommand } = renderEditor({ draft: preparedDraft });

    expect(screen.getByText(/Maths/)).toBeInTheDocument();
    expect(screen.getByText(/40 min · 2026-12-19 · Confidence 4\/5/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save to History' }));
    expect(onCommand).toHaveBeenCalledWith({
      kind: 'confirm-review',
      id: 'run-1',
      confirm: true,
    });

    await user.click(screen.getByRole('button', { name: 'Edit again' }));
    expect(onCommand).toHaveBeenCalledWith({
      kind: 'reopen-review',
      id: 'run-1',
    });
  });

  it('disables actions when busy', () => {
    renderEditor({ busy: true });
    expect(screen.getByRole('button', { name: 'Review changes' })).toBeDisabled();
    expect(screen.getByRole('radio', { name: 'Grouped' })).toBeDisabled();
    expect(screen.getByLabelText('Subject')).toBeDisabled();
  });
});
