import { readFileSync } from 'node:fs';

const statuses = ['COMPLETE', 'PARTIAL', 'TEST-ONLY', 'NOT STARTED', 'BLOCKED', 'EXPLORATORY'];
const ids = new Set();
let complete = 0;
for (const section of ['PROGRESS', 'FOCUS', 'BACKUP', 'FEATURES', 'QUALITY']) {
  const source = new URL(`../docs/planning/ROADMAP-${section}.md`, import.meta.url);
  const rows = readFileSync(source, 'utf8').split(/\r?\n/).filter(line => /^\| [A-Z0-9]+-\d+ /.test(line));
  if (!rows.length) throw new Error(`Missing requirements in ${section}`);
  for (const row of rows) {
    const fields = row.slice(1, -1).split(/(?<!\\)\|/).map(field => field.trim());
    const [id, status] = fields;
    if (!row.endsWith('|') || fields.length !== 6 || fields.some(field => !field)) {
      throw new Error(`Incomplete requirement row ${id}`);
    }
    if (ids.has(id)) throw new Error(`Duplicate requirement ${id}`);
    if (!statuses.includes(status)) throw new Error(`Unknown status for ${id}`);
    ids.add(id);
    if (status === 'COMPLETE') complete++;
  }
}
console.log(`${complete}/${ids.size} complete (${(100 * complete / ids.size).toFixed(1)}%)`);
