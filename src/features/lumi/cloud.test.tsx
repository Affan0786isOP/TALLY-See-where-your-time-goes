import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { generateTable, selectTip } from '../../../scripts/lumi-api';
import { CloudTip } from './CloudTip';

const endpoint = '/__lumi/coach';
const request = { intent: 'revision', subject: 'A', minutes: 10, reason: 'gap' } as const;
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

it('sends only valid coaching data and rejects missing credentials', async () => {
  const send = vi.fn();
  await expect(selectTip(request, '', send)).rejects.toThrow();
  await expect(selectTip({ ...request, notes: 'private' }, 'fixture', send)).rejects.toThrow();
  await expect(selectTip({ ...request, minutes: 26 }, 'fixture', send)).rejects.toThrow();
  expect(send).not.toHaveBeenCalled();
});

it('generates eight fictional choices and never exports the key', async () => {
  const send = vi.fn(async () => Response.json({ choices: [{ finish_reason: 'stop', message: { content: 'practice' } }] }));
  const table = await generateTable('fixture', send);
  expect(Object.keys(table)).toHaveLength(8);
  expect(table['gap:10']).toBe('practice');
  expect(JSON.stringify(table)).not.toContain('fixture');
  expect(send).toHaveBeenCalledTimes(8);
  expect(send).toHaveBeenCalledWith('https://ai.hackclub.com/proxy/v1/chat/completions',
    expect.objectContaining({ headers: expect.objectContaining({ Authorization: 'Bearer fixture' }) }));
});

it('fails closed on quota exhaustion, truncated output and model prose', async () => {
  const send = vi.fn().mockResolvedValueOnce(new Response(null, { status: 402 }))
    .mockResolvedValueOnce(Response.json({ choices: [{ finish_reason: 'length', message: { content: 'practice' } }] }))
    .mockResolvedValueOnce(Response.json({ choices: [{ finish_reason: 'stop', message: { content: 'invented score' } }] }));
  for (let i = 0; i < 3; i++) await expect(selectTip(request, 'fixture', send)).rejects.toThrow();
  expect(send).toHaveBeenCalledTimes(3);
});

function preview() {
  const view = render(<CloudTip endpoint={endpoint} request={request} />);
  fireEvent.click(screen.getByText('Optional AI study tip'));
  return view;
}
const send = () => fireEvent.click(screen.getByText('Send once to Hack Club AI'));

it('previews the exact payload and makes one opt-in request', async () => {
  const fetcher = vi.fn(async () => Response.json('practice'));
  vi.stubGlobal('fetch', fetcher);
  preview();
  expect(screen.getByText(JSON.stringify(request))).toBeInTheDocument();
  expect(fetcher).not.toHaveBeenCalled();
  send();
  expect(await screen.findByText(/AI-selected technique/)).toBeInTheDocument();
  expect(fetcher).toHaveBeenCalledExactlyOnceWith(endpoint, expect.objectContaining({ body: JSON.stringify(request) }));
});

it('stays local offline', () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  preview();
  send();
  expect(fetcher).not.toHaveBeenCalled();
});

it.each([429, 503, 200])('keeps local mode on error or invalid reply (%i)', async status => {
  const fetcher = vi.fn(async () => Response.json('unverified claim', { status }));
  vi.stubGlobal('fetch', fetcher);
  preview();
  send();
  expect(await screen.findByText(/Cloud tip unavailable/)).toBeInTheDocument();
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('aborts pending work when the suggestion is removed', () => {
  const fetcher = vi.fn<(url: string, options: RequestInit) => Promise<Response>>(() => new Promise(() => {}));
  vi.stubGlobal('fetch', fetcher);
  const view = preview();
  send();
  view.unmount();
  expect(fetcher.mock.calls[0]?.[1].signal?.aborted).toBe(true);
});

it('times out once without retrying', async () => {
  vi.useFakeTimers();
  const fetcher = vi.fn((url: string, options: RequestInit) => new Promise<Response>((_, reject) => {
    options.signal?.addEventListener('abort', () => reject(new Error(url)));
  }));
  vi.stubGlobal('fetch', fetcher);
  preview();
  send();
  await act(async () => { await vi.advanceTimersByTimeAsync(10000); });
  expect(screen.getByText(/Cloud tip unavailable/)).toBeInTheDocument();
  expect(fetcher).toHaveBeenCalledTimes(1);
});
