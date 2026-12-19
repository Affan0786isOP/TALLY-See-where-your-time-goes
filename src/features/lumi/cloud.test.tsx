import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import worker from '../../../workers/lumi';
import { CloudTip } from './CloudTip';

const endpoint = 'https://example.workers.dev/coach';
const request = { intent: 'revision', subject: 'A', minutes: 10, reason: 'gap' } as const;
const origin = 'https://example.org';
function setup() {
  const run = vi.fn(async () => ({ response: 'recall' }));
  const limit = vi.fn(async () => ({ success: true }));
  const env = { AI: { run }, LIMIT: { limit }, ORIGIN: origin, ENABLED: 'true' };
  const post = (data: object = request, source = origin) => {
    const body = JSON.stringify(data);
    return worker.fetch(new Request(endpoint, { method: 'POST', body, headers: {
      Origin: source, 'Content-Length': String(body.length), 'Content-Type': 'application/json',
      'CF-Connecting-IP': '192.0.2.1',
    } }), env);
  };
  return { run, limit, post, env };
}
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); vi.useRealTimers(); });

it('rejects disabled, cross-origin, excessive and private requests before inference', async () => {
  const { post, run, env } = setup();
  expect((await post(request, 'https://other.example')).status).toBe(403);
  expect((await post({ ...request, notes: 'fictional' })).status).toBe(400);
  expect((await post({ ...request, minutes: 26 })).status).toBe(400);
  expect((await post({ extra: 'x'.repeat(300) })).status).toBe(413);
  env.ENABLED = 'false';
  expect((await post()).status).toBe(404);
  expect(run).not.toHaveBeenCalled();
});

it('enforces limits and returns only known techniques', async () => {
  const { post, limit, run } = setup();
  limit.mockResolvedValueOnce({ success: false });
  expect((await post()).status).toBe(429);
  expect(run).not.toHaveBeenCalled();
  run.mockResolvedValueOnce({ response: 'reasoning: recall' });
  expect((await post()).status).toBe(502);
  run.mockRejectedValueOnce(new Error());
  expect((await post()).status).toBe(503);
  const response = await post();
  expect(response.headers.get('Cache-Control')).toBe('no-store');
  expect(await response.json()).toBe('recall');
});

function preview() {
  const view = render(<CloudTip endpoint={endpoint} request={request} />);
  fireEvent.click(screen.getByText('Optional AI study tip'));
  return view;
}
const send = () => fireEvent.click(screen.getByText('Send once to Cloudflare'));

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
