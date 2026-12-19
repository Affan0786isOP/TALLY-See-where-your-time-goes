import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Session } from '../../domain/session';
import { History } from './History';

const sessions: Session[] = [
  { id: '00000000-0000-4000-8000-000000000001', studyDate: '2026-12-16', createdAt: 1, subject: 'Science', minutes: 30, confidence: 4 },
  { id: '00000000-0000-4000-8000-000000000002', studyDate: '2026-12-15', createdAt: 2, subject: 'Maths', minutes: 60, confidence: 2 },
];
const show = (unavailable = false) => render(
  <History active sessions={sessions} today="2026-12-16" unavailable={unavailable} onAdd={vi.fn()} onEdit={vi.fn()} onMore={vi.fn()} />,
);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('changes export scope with search and never offers an all-sessions fallback at zero matches', async () => {
  const user = userEvent.setup();
  show();
  expect(screen.getByRole('button', { name: 'Export all 2 sessions as CSV' })).toBeEnabled();
  const search = screen.getByRole('searchbox');
  await user.type(search, 'Science');
  expect(screen.getByRole('button', { name: 'Export 1 matching session as CSV' })).toBeEnabled();
  await user.type(search, ' missing');
  expect(screen.getByRole('button', { name: 'Export 0 matching sessions as CSV' })).toBeDisabled();
  expect(screen.queryByRole('button', { name: 'Export all 2 sessions as CSV' })).not.toBeInTheDocument();
});

it('disables export while the displayed results come from the last valid date range', () => {
  show();
  fireEvent.change(screen.getByLabelText('From', { exact: true }), { target: { value: '2026-12-16' } });
  fireEvent.change(screen.getByLabelText('To', { exact: true }), { target: { value: '2026-12-15' } });
  expect(screen.getByText('Start date must be on or before end date.')).toBeInTheDocument();
  expect(screen.getByText(/1 match · 30 min/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Export 1 matching session as CSV' })).toBeDisabled();
});

it('does not offer an export when saved sessions are unreadable', () => {
  show(true);
  expect(screen.queryByRole('button', { name: /Export/ })).not.toBeInTheDocument();
});

it('reports a blocked local download without claiming that it was saved', async () => {
  const user = userEvent.setup();
  const blocked = vi.fn(() => { throw new Error('Object URL unavailable'); });
  const linkClick = vi.spyOn(HTMLAnchorElement.prototype, 'click');
  vi.stubGlobal('URL', class extends URL { static createObjectURL = blocked; });
  show();
  await user.click(screen.getByRole('button', { name: 'Export all 2 sessions as CSV' }));
  expect(blocked).toHaveBeenCalledOnce();
  expect(linkClick).not.toHaveBeenCalled();
  expect(screen.getByRole('alert')).toHaveTextContent('The CSV download could not start.');
  expect(screen.queryByText(/CSV download requested/)).not.toBeInTheDocument();
});
