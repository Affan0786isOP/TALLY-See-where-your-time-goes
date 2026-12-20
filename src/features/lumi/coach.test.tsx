import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { blocks, duration, studyWords } from './coach';
import { Lumi } from './Lumi';

afterEach(() => { vi.unstubAllGlobals(); });
const facts = { due: { subject: 'Science', date: '2026-12-03' }, studied: 105, goal: 600, onLog: vi.fn() };

async function open() {
  const view = render(<Lumi {...facts} />);
  fireEvent.click(screen.getByRole('button', { name: /Lumi ·/ }));
  const input = await screen.findByLabelText('Ask Lumi');
  fireEvent.change(input, { target: { value: 'Affan Science what should I study in 45 minutes?' } });
  return view;
}

it('separates durations and unknown words from study vocabulary', () => {
  expect(studyWords('Maths Affan 45 minutes before dinner')).toBe('minutes before dinner');
  expect(duration('45 minutes', 10)).toBe(45);
  expect(duration('2 hours', 10)).toBe(120);
  expect(duration('0 min', 10)).toBeNull();
  expect(duration('1.5 hours', 10)).toBe(90);
  expect(duration('1 hour 30 minutes', 10)).toBe(90);
  expect(blocks(45, 30)).toBe('25 min study → 5 min break → 5 min study');
  expect(blocks(45)).toBe('25 min study → 5 min break → 15 min study');
});

it('keeps evidence on device and requires an explicit request', async () => {
  const send = vi.fn(async () => Response.json('plan'));
  vi.stubGlobal('fetch', send);
  await open();
  expect(send).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('Ask online'));
  await screen.findByText(/MiniLM matched/);
  expect(send).toHaveBeenCalledExactlyOnceWith('/api/lumi', expect.objectContaining({
    body: JSON.stringify({ words: 'what should i study minutes' }),
  }));
  expect(screen.getByText(blocks(45))).toBeVisible();
});

it('retains local controls on an unexpected answer', async () => {
  vi.stubGlobal('fetch', async () => Response.json('invented score'));
  await open();
  fireEvent.click(screen.getByText('Ask online'));
  await screen.findByText(/unsure/);
  expect(screen.queryByText('invented score')).toBeNull();
  fireEvent.click(screen.getByText('Weekly progress'));
  expect(screen.getByText(/8 h 15 min/)).toBeVisible();
});

it('cancels inference when a new local answer is chosen', async () => {
  const send = vi.fn<(url: string, options: RequestInit) => Promise<Response>>(() => new Promise(() => {}));
  vi.stubGlobal('fetch', send);
  await open();
  fireEvent.click(screen.getByText('Ask online'));
  fireEvent.click(screen.getByText('Next exam'));
  expect(send.mock.calls[0]?.[1].signal?.aborted).toBe(true);
  expect(screen.getByText(/No upcoming exam/)).toBeVisible();
});

it('floats as a launcher: opens a labelled panel and Escape returns focus to the launcher', async () => {
  render(<Lumi {...facts} />);
  const launcher = screen.getByRole('button', { name: 'Lumi · What should I study next?' });
  expect(launcher).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(launcher);
  const panel = screen.getByRole('dialog', { name: 'Lumi' });
  expect(launcher).toHaveAttribute('aria-expanded', 'true');
  expect(screen.getByRole('heading', { name: 'Lumi' })).toHaveFocus();
  await screen.findByLabelText('Ask Lumi');
  fireEvent.keyDown(panel, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(launcher).toHaveFocus();
});
