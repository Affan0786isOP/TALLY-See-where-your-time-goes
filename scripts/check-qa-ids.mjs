import fs from 'node:fs';
import path from 'node:path';

const specPath = path.resolve('docs/planning/phase-01/1.5-acceptance-tests.md');
const qaPath = path.resolve('docs/planning/phase-07/7B-qa-plan.md');

const specText = fs.readFileSync(specPath, 'utf8');
const qaText = fs.readFileSync(qaPath, 'utf8');

const specIds = new Map();
for (const line of specText.split(/\r?\n/)) {
  const match = line.match(/^\|\s*([A-Z0-9]+-[A-Za-z0-9]+)\s*\|/);
  if (!match) continue;
  const id = match[1];
  specIds.set(id, (specIds.get(id) ?? 0) + 1);
}

const qaSectionMatch = qaText.match(/## 7\.1B[\s\S]*?\r?\n(\|[\s\S]*?)\r?\n\r?\n/);
if (!qaSectionMatch) {
  console.error('Could not locate 7.1B mapping table in 7B-qa-plan.md');
  process.exit(1);
}

const qaIds = new Map();
for (const line of qaSectionMatch[1].split(/\r?\n/)) {
  if (!line.startsWith('|')) continue;
  const cols = line
    .split('|')
    .slice(1, -1)
    .map((col) => col.trim());
  if (cols.length !== 4 || cols[0] === 'Prefix' || /^-+$/.test(cols[0])) continue;
  const [prefix, u, c, e] = cols;
  for (const cell of [u, c, e]) {
    if (!cell || cell === '—') continue;
    for (const suffix of cell.split(',').map((s) => s.trim()).filter(Boolean)) {
      const id = `${prefix}-${suffix}`;
      qaIds.set(id, (qaIds.get(id) ?? 0) + 1);
    }
  }
}

const dupSpec = [...specIds.entries()].filter(([, count]) => count > 1).map(([id]) => id);
const dupQa = [...qaIds.entries()].filter(([, count]) => count > 1).map(([id]) => id);
const missingInQa = [...specIds.keys()].filter((id) => !qaIds.has(id));
const unknownInQa = [...qaIds.keys()].filter((id) => !specIds.has(id));

if (dupSpec.length || dupQa.length || missingInQa.length || unknownInQa.length || specIds.size !== 229) {
  console.error({
    specCount: specIds.size,
    qaCount: qaIds.size,
    dupSpec,
    dupQa,
    missingInQa,
    unknownInQa,
  });
  process.exit(1);
}

console.log(`PASS 7B/1.5 reconciliation: ${specIds.size} unique IDs matched.`);
