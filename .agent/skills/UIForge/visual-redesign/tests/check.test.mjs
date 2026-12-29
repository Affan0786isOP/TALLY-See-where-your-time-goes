import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const checker = fileURLToPath(new URL('../scripts/check.mjs', import.meta.url));

function scan(...paths) {
  const run = spawnSync(process.execPath, [checker, ...paths, '--strict', '--only=color', '--json'], {
    encoding: 'utf8',
  });
  assert.equal(run.error, undefined);
  return { status: run.status, report: JSON.parse(run.stdout) };
}

test('white on Tailwind purple-500 fails strict mode with the measured contrast', t => {
  const dir = mkdtempSync(join(tmpdir(), 'visual-redesign-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const page = join(dir, 'button.html');
  writeFileSync(page, '<button class="bg-purple-500 text-white">Continue</button>');

  const { status, report } = scan(page);
  assert.equal(status, 1);
  assert.equal(report.files, 1);
  assert.equal(report.findings[0].rule, 'contrast-500-white');
  assert.match(report.findings[0].detail, /3\.96:1/);
});

test('missing and empty inputs report an input error, including in a mixed scan', t => {
  const dir = mkdtempSync(join(tmpdir(), 'visual-redesign-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const page = join(dir, 'button.html');
  const missing = join(dir, 'missing');
  const empty = join(dir, 'empty');
  mkdirSync(empty);
  writeFileSync(page, '<button>Continue</button>');

  const clean = scan(page);
  assert.equal(clean.status, 0);
  assert.deepEqual(clean.report, { files: 1, findings: [] });

  for (const input of [missing, empty]) {
    const run = scan(input);
    assert.equal(run.status, 2);
    assert.equal(run.report.files, 0);
    assert.match(run.report.errors[0], /missing|supported source files/);
  }

  const mixed = scan(page, missing);
  assert.equal(mixed.status, 2);
  assert.equal(mixed.report.files, 1);
  assert.equal(mixed.report.errors.length, 1);
});
