import { readFileSync } from 'node:fs';
import path from 'node:path';

export interface EntryCase {
  id: string;
  setup: string;
  action: string;
  expected: string;
}

const ENTRY_ID_RE = /^(?:F1|SEC|V)-/;
const SPEC_PATH = path.resolve('docs/planning/phase-01/1.5-acceptance-tests.md');

/** Parse F1-, SEC-, and V- acceptance rows from the 1.5 specification Markdown. */
function loadEntryCases(): EntryCase[] {
  const markdown = readFileSync(SPEC_PATH, 'utf8');
  const cases: EntryCase[] = [];

  for (const line of markdown.split(/\r?\n/)) {
    if (!line.startsWith('|')) continue;
    const cols = line
      .split('|')
      .slice(1, -1)
      .map((col) => col.trim());
    if (cols.length !== 5) continue;

    const [id, , setup, action, expected] = cols;
    if (
      id === undefined ||
      setup === undefined ||
      action === undefined ||
      expected === undefined ||
      !ENTRY_ID_RE.test(id)
    ) {
      continue;
    }

    cases.push({ id, setup, action, expected });
  }

  return cases;
}

export const entryCases: EntryCase[] = loadEntryCases();
