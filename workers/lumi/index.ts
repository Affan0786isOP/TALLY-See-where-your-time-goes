import { isTip, validRequest } from '../../src/features/lumi/contract';

type Env = {
  AI: { run(model: string, input: object): Promise<{ response?: unknown }> };
  LIMIT: { limit(options: { key: string }): Promise<{ success: boolean }> };
  ORIGIN: string;
  ENABLED: string;
};

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    const headers = new Headers({ 'Cache-Control': 'no-store', Vary: 'Origin' });
    const fail = (status: number) => new Response(null, { status, headers });
    if (url.pathname !== '/coach' || url.search || env.ENABLED !== 'true') return fail(404);
    if (!env.ORIGIN || request.headers.get('Origin') !== env.ORIGIN) return fail(403);
    headers.set('Access-Control-Allow-Origin', env.ORIGIN);
    if (request.method === 'OPTIONS') {
      headers.set('Access-Control-Allow-Methods', 'POST');
      headers.set('Access-Control-Allow-Headers', 'Content-Type');
      return fail(204);
    }
    if (request.method !== 'POST') return fail(405);
    if (request.headers.get('Content-Type') !== 'application/json') return fail(415);
    const size = Number(request.headers.get('Content-Length'));
    if (!Number.isInteger(size) || size < 1 || size > 256) return fail(413);
    const body: unknown = await request.json().catch(() => null);
    if (!validRequest(body)) return fail(400);
    try {
      const key = request.headers.get('CF-Connecting-IP');
      if (!key || !(await env.LIMIT.limit({ key })).success
        || !(await env.LIMIT.limit({ key: 'all' })).success) return fail(429);
      const output = await env.AI.run('@cf/openai/gpt-oss-20b', {
        messages: [
          { role: 'system', content: 'Choose one revision technique for the time and reason given. Answer with exactly one word: recall (explain from memory), practice (solve a question), or correct (redo a mistake).' },
          { role: 'user', content: JSON.stringify(body) },
        ],
        max_tokens: 256, temperature: 0,
      });
      const tip = typeof output.response === 'string' && output.response.trim();
      return isTip(tip) ? Response.json(tip, { headers }) : fail(502);
    } catch {
      return fail(503);
    }
  },
};
