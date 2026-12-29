import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const runProcess = promisify(execFile);
const runner = fileURLToPath(new URL('../scripts/scrollshot.mjs', import.meta.url));

test('scrollshot distinguishes fixture defects and setup failures', async (t) => {
  const temp = await mkdtemp(join(tmpdir(), 'scrollshot-checks-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  await writeFile(join(temp, 'motion.css'),
    '@layer motion { @media (prefers-reduced-motion: reduce) { body { color: black; } } }');
  for (const name of ['deferred', 'wide', 'missing']) {
    const width = name === 'wide' ? 'width: 3000px;' : '';
    const source = name === 'missing' ? '' : 'src="/deferred.mp4"';
    await writeFile(join(temp, name + '.html'),
      '<!doctype html><title>Scroll checker</title><style>'
      + '@import url(/motion.css); html { scroll-behavior: smooth; }'
      + 'main { min-height: 2400px; ' + width + ' }</style><main><h1>Scroll checker</h1>'
      + '<video preload="none" ' + source + '></video></main>');
  }

  async function check(name, expectedCode, target = join(temp, name + '.html')) {
    const out = join(temp, name);
    let code = 0;
    let stderr = '';
    try {
      await runProcess(process.execPath, [
        runner, target, out, '--only', 'desktop', '--stops', '0,100',
        '--settle', '50', '--wait', '60',
      ], { timeout: 90000 });
    } catch (error) {
      code = error.code;
      stderr = error.stderr;
    }
    assert.equal(code, expectedCode, stderr);
    if (code === 2) return stderr;
    return JSON.parse(await readFile(join(out, 'report.json'), 'utf8'));
  }

  const deferred = await check('deferred', 0);
  const wide = await check('wide', 1);
  const missing = await check('missing', 1);
  assert.ok(deferred.notes.some(note => note.includes('preload=none')));
  assert.ok(deferred.notes.every(note => !note.includes('no prefers-reduced-motion rule')));
  assert.ok(wide.blocking.some(issue => issue.includes('scrolls sideways')));
  const checkpoints = wide.views.desktop.shots.filter(shot => shot.reached !== undefined);
  assert.deepEqual(checkpoints.map(shot => [shot.stop, shot.reached]), [['0%', true], ['100%', true]]);
  assert.ok(missing.blocking.some(issue => issue.includes('missing source')));

  const unavailable = await check('unavailable', 2, 'http://127.0.0.1:9');
  assert.match(unavailable.trim(), /^Could not open the target: [^\r\n]+$/);
});
