import { readFileSync } from 'node:fs';

const expected = new Set(Array.from({ length: 43 }, (_, i) => 'DP-' + String(i + 1).padStart(2, '0')));
const documents = [
  'v1.4.0-data-protection.md',
  'ROADMAP-DP-CASES.md',
  'phase-01/1.5-acceptance-tests.md',
  'phase-07/7B-qa-plan.md',
];

const errors = [];
for (const document of documents) {
  const file = 'docs/planning/' + document;
  const lines = readFileSync(new URL('../' + file, import.meta.url), 'utf8').split(/\r?\n/);
  const seen = new Map();
  for (const [index, line] of lines.entries()) {
    const match = line.match(/^\s*\|\s*(DP-[^|]*)\|/i);
    if (!match) continue;
    const id = match[1].trim();
    const location = file + ':' + (index + 1);
    if (!expected.has(id)) {
      errors.push(location + ' unexpected case ' + id + '. Use DP-01 through DP-43.');
    } else if (seen.has(id)) {
      errors.push(location + ' duplicate ' + id + ' (first on line ' + seen.get(id) + ').');
    } else {
      seen.set(id, index + 1);
    }
  }
  const missing = [...expected].filter(id => !seen.has(id));
  if (missing.length) errors.push(file + ' missing first-column case IDs ' + missing.join(', ') + '.');
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('PASS Data protection mapping: DP-01 through DP-43 appear once each in all four documents.');
}
