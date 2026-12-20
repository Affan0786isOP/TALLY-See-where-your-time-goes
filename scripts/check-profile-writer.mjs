// DP-18. The selected-profile database first appeared on the v1.4 branch.
// Compare its earlier candidate with this checkout, including each one's dependencies.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { posix } from 'node:path';
import { compileFunction } from 'node:vm';
import ts from 'typescript';

const root = new URL('../', import.meta.url);
const prior = '111e720a1e117a646264364bebc912ad238ec40a';

function loadModel(commit) {
  const modules = new Map();
  function load(file) {
    assert.match(file, /^src\/[\w/-]+\.ts$/);
    if (modules.has(file)) return modules.get(file);
    const source = commit
      ? execFileSync('git', ['show', `${commit}:${file}`], { cwd: root, encoding: 'utf8' })
      : readFileSync(new URL(file, root), 'utf8');
    const { outputText } = ts.transpileModule(source, {
      fileName: file,
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
    });
    // Publish the exports object before resolving the restore/model cycle.
    const exports = {};
    modules.set(file, exports);
    const requireLocal = specifier => {
      assert.match(specifier, /^\.\.?\//);
      return load(posix.join(posix.dirname(file), specifier + '.ts'));
    };
    compileFunction(outputText, ['exports', 'require'], { filename: file })(exports, requireLocal);
    return exports;
  }
  return load('src/storage/profileModel.ts');
}

const old = loadModel(prior);
const current = loadModel();
const nowMs = Date.UTC(2026, 11, 20);
const before = old.initialProfile('device');
const incoming = old.initialProfile('portable');
incoming.data.goalMinutes = 900;
const restore = { kind: 'restore', incoming, confirm: true };
const edit = { kind: 'set-theme', theme: 'dark' };
const backup = { kind: 'backup-start', timeMs: nowMs };

// profileDatabase validates the entire row before allowing the planner to run.
function write(model, row, token, command, expected = row.stamp) {
  if (!model.isProfileState(row)) return { kind: 'invalid-state' };
  return model.planProfileMutation(row, { token, expected, command, nowMs });
}

function put(model, row, token, command) {
  const result = write(model, row, token, command);
  assert.equal(result.kind, 'put', token);
  assert.ok(model.isProfileState(result.next), token);
  return result.next;
}

const legacy = put(old, before, 'restore', restore);
assert.equal(legacy.data.goalMinutes, 900);
assert.ok(legacy.undo);
assert.equal(legacy.minWriter, undefined);
const stale = { kind: 'blocked', reason: 'stale' };
assert.deepEqual(write(old, legacy, 'edit', edit, before.stamp), stale);
assert.equal(put(old, legacy, 'edit', edit).data.theme, 'dark');

const restored = put(current, before, 'restore', restore);
assert.deepEqual(write(current, restored, 'edit', edit, before.stamp), stale);
// A bookkeeping write also protects an existing pre-upgrade Undo snapshot.
for (const row of [restored, put(current, legacy, 'backup', backup), put(current, restored, 'backup', backup)]) {
  assert.equal(row.minWriter, '1.4');
  assert.deepEqual(row.undo, legacy.undo);
  assert.equal(old.isProfileState(row), false);
  for (const expected of [before.stamp, row.stamp]) {
    assert.deepEqual(write(old, row, 'edit', edit, expected), { kind: 'invalid-state' });
  }
  const undone = put(current, row, 'undo', { kind: 'undo-restore', id: row.undo.id, confirm: true });
  assert.deepEqual(undone.data, before.data);
  const edited = put(current, row, 'edit', edit);
  assert.equal(edited.data.theme, 'dark');
  for (const released of [undone, edited]) {
    assert.ok(!Object.hasOwn(released, 'undo') && !Object.hasOwn(released, 'minWriter'));
    assert.ok(old.isProfileState(released));
    assert.deepEqual(write(old, released, 'late-edit', edit, before.stamp), stale);
  }
}

console.log(`DP-18 passed for selected-profile candidate ${prior} and the current checkout.`);
