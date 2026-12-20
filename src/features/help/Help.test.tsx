import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it } from 'vitest';
import { Help } from './Help';

afterEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});

it('renders profile-specific guidance for original and separate profiles without touching storage', () => {
  const { rerender, container } = render(<Help separateProfile={false} />);

  const heading = screen.getByRole('heading', { level: 1, name: 'Help & onboarding' });
  expect(heading).toHaveAttribute('tabindex', '-1');
  expect(screen.getByText(/Original local profile active/)).toBeVisible();

  const stepList = screen.getByRole('list', { name: 'Walkthrough steps' });
  expect(within(stepList).getByRole('button', { name: /Manage your data and local profiles/ })).toBeVisible();

  const liveRegion = container.querySelector('[aria-live="polite"]');
  expect(liveRegion).toBeInTheDocument();
  expect(liveRegion).toHaveTextContent('');

  rerender(<Help separateProfile />);

  expect(screen.getByText(/Separate local profile active/)).toBeVisible();
  expect(within(stepList).getByRole('button', { name: /Use Focus timers and JSON backups/ })).toBeVisible();
  expect(localStorage.length).toBe(0);
  expect(sessionStorage.length).toBe(0);
});

it('supports step navigation, keyboard arrows, completion tracking, and walkthrough reset', async () => {
  const user = userEvent.setup();
  const { container } = render(<Help separateProfile />);

  const prevButton = screen.getByRole('button', { name: 'Previous step' });
  const nextButton = screen.getByRole('button', { name: 'Next step' });
  expect(prevButton).toBeDisabled();
  expect(screen.getByText('Step 1 of 5')).toBeVisible();
  expect(screen.getByText('0 of 5 steps completed')).toBeVisible();

  await user.click(nextButton);
  expect(screen.getByText('Step 2 of 5')).toBeVisible();
  expect(prevButton).toBeEnabled();
  expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('Step 2 of 5: Log a session with confidence');

  const stepButtons = within(screen.getByRole('list', { name: 'Walkthrough steps' })).getAllByRole('button');
  expect(stepButtons[1]).toHaveAttribute('aria-current', 'step');

  stepButtons[1]!.focus();
  await user.keyboard('{End}');
  expect(stepButtons[4]).toHaveFocus();
  expect(stepButtons[4]).toHaveAttribute('aria-current', 'step');
  expect(screen.getByRole('link', { name: /Go to Focus/ })).toHaveAttribute('href', '#/focus');
  expect(nextButton).toBeDisabled();

  await user.keyboard('{ArrowUp}');
  expect(stepButtons[3]).toHaveFocus();
  expect(stepButtons[3]).toHaveAttribute('aria-current', 'step');

  await user.keyboard('{Home}');
  expect(stepButtons[0]).toHaveFocus();
  expect(stepButtons[0]).toHaveAttribute('aria-current', 'step');

  const doneToggle = screen.getByRole('button', { name: 'Mark step done' });
  await user.click(doneToggle);
  expect(screen.getByRole('button', { name: 'Completed' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText('1 of 5 steps completed')).toBeVisible();

  await user.click(screen.getByRole('button', { name: 'Reset walkthrough' }));
  expect(screen.getByText('Step 1 of 5')).toBeVisible();
  expect(screen.getByText('0 of 5 steps completed')).toBeVisible();
  expect(localStorage.length).toBe(0);
  expect(sessionStorage.length).toBe(0);
});

it('expands, collapses, filters, and searches FAQ topics accessibly', async () => {
  const user = userEvent.setup();
  const { container } = render(<Help separateProfile={false} />);

  const firstTrigger = screen.getByRole('button', { name: /How is my weekly goal percentage calculated/ });
  const secondTrigger = screen.getByRole('button', { name: /When does a subject become due for revision/ });
  expect(firstTrigger).toHaveAttribute('aria-expanded', 'true');
  expect(secondTrigger).toHaveAttribute('aria-expanded', 'false');

  await user.click(secondTrigger);
  expect(secondTrigger).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByText(/A subject is marked due after 3 calendar days/)).toBeVisible();

  await user.click(screen.getByRole('button', { name: 'Expand all' }));
  for (const button of container.querySelectorAll('.help-faq-trigger')) {
    expect(button).toHaveAttribute('aria-expanded', 'true');
  }

  await user.click(screen.getByRole('button', { name: 'Collapse all' }));
  for (const button of container.querySelectorAll('.help-faq-trigger')) {
    expect(button).toHaveAttribute('aria-expanded', 'false');
  }

  const filterGroup = screen.getByRole('group', { name: 'Filter FAQ by topic' });
  await user.click(within(filterGroup).getByRole('button', { name: 'Data' }));
  expect(within(filterGroup).getByRole('button', { name: 'Data' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByText('2 of 7 shown')).toBeVisible();

  const searchInput = screen.getByRole('searchbox', { name: 'Search help topics' });
  await user.type(searchInput, 'unmatched-query');
  expect(screen.getByText('No help topics match your current filter.')).toBeVisible();

  await user.click(screen.getByRole('button', { name: 'Clear search and filter' }));
  expect(searchInput).toHaveFocus();
  expect(screen.getByText('7 of 7 shown')).toBeVisible();

  for (const svg of container.querySelectorAll('svg')) {
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
  }
});
