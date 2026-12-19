import { isTip, validRequest } from '../src/features/lumi/contract.ts';

export async function selectTip(input: unknown, key: string, send = fetch) {
  if (!key || !validRequest(input)) throw new Error('Invalid coaching request');
  const response = await send('https://ai.hackclub.com/proxy/v1/chat/completions', {
    method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(8500),
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'openai/gpt-4o-mini', temperature: 0, max_tokens: 12,
      messages: [
        { role: 'system', content: 'Select a revision technique for the time available. Gap means a long interval since a logged session. Historical-low means a previous low confidence score. Reply with exactly one word: recall (explain from memory), practice (solve a question), or correct (redo a mistake).' },
        { role: 'user', content: JSON.stringify(input) },
      ],
    }),
  });
  if (!response.ok) throw new Error('Hack Club AI HTTP ' + response.status);
  const choice = (await response.json()).choices?.[0];
  const tip = choice?.message?.content?.trim();
  if (choice?.finish_reason !== 'stop' || !isTip(tip)) throw new Error('Unexpected technique');
  return tip;
}

export async function generateTable(key: string, send = fetch) {
  const table: Record<string, string> = {};
  for (const reason of ['gap', 'historical-low']) {
    for (const minutes of [5, 10, 15, 25]) {
      table[reason + ':' + minutes] = await selectTip({ intent: 'revision', subject: 'A', reason, minutes }, key, send);
    }
  }
  return table;
}
