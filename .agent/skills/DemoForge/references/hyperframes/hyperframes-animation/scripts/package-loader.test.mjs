// Modified by DevForge from heygen-com/hyperframes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { resolveNpmSpawnCommand } from "./package-loader.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ENV = "HYPERFRAMES_SKILL_PKG_VERSION";

test("resolveNpmSpawnCommand routes Windows npm through node and npm-cli.js", () => {
  const npmCli = "C:\\Program Files\\nodejs\\node_modules\\npm\\bin\\npm-cli.js";
  const node = "C:\\Program Files\\nodejs\\node.exe";
  const resolved = resolveNpmSpawnCommand(
    ["install", "@hyperframes/producer@0.7.55", "value & calc"],
    "win32",
    { npm_execpath: npmCli, npm_node_execpath: node },
    node,
    (path) => path === npmCli,
  );

  assert.deepEqual(resolved, {
    cmd: node,
    args: [npmCli, "install", "@hyperframes/producer@0.7.55", "value & calc"],
    opts: { stdio: "inherit", windowsHide: true },
  });
  assert.equal(resolved.opts.shell, undefined);
});

test("resolveNpmSpawnCommand finds npm-cli.js beside node for direct Windows runs", () => {
  const node = "C:\\Program Files\\nodejs\\node.exe";
  const npmCli = "C:\\Program Files\\nodejs\\node_modules\\npm\\bin\\npm-cli.js";
  const resolved = resolveNpmSpawnCommand(
    ["install", "@hyperframes/producer@0.7.55"],
    "win32",
    {},
    node,
    (path) => path === npmCli,
  );

  assert.equal(resolved?.cmd, node);
  assert.deepEqual(resolved?.args, [npmCli, "install", "@hyperframes/producer@0.7.55"]);
});

test(
  "resolveNpmSpawnCommand launches the installed npm CLI on Windows",
  { skip: process.platform !== "win32" },
  () => {
    const resolved = resolveNpmSpawnCommand(["--version"]);
    assert.ok(resolved);

    const result = spawnSync(resolved.cmd, resolved.args, {
      encoding: "utf8",
      windowsHide: true,
    });

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout.trim(), /^\d+\./);
  },
);

// (a) env override wins — no ancestor lookup, exact version echoed back.
test("hyperframesPackageSpec: env override wins", async () => {
  const prev = process.env[ENV];
  process.env[ENV] = "9.9.9";
  try {
    const { hyperframesPackageSpec } = await import("./package-loader.mjs");
    assert.equal(hyperframesPackageSpec("@hyperframes/producer"), "@hyperframes/producer@9.9.9");
  } finally {
    if (prev === undefined) delete process.env[ENV];
    else process.env[ENV] = prev;
  }
});

test("hyperframesPackageSpec: uses a bundled HyperFrames manifest", () => {
  probePackageSpec("0.7.55", { name: "hyperframes", version: "0.7.55" });
});

test("hyperframesPackageSpec: standalone install uses the pinned DemoForge runtime", () => {
  probePackageSpec("0.10.63");
});

function probePackageSpec(version, manifest) {
  const dir = mkdtempSync(join(tmpdir(), "hf-pkgloader-"));
  try {
    copyFileSync(join(HERE, "package-loader.mjs"), join(dir, "package-loader.mjs"));
    if (manifest) writeFileSync(join(dir, "package.json"), JSON.stringify(manifest));
    const probe = join(dir, "probe.mjs");
    writeFileSync(
      probe,
      [
        'import { hyperframesPackageSpec } from "./package-loader.mjs";',
        'process.stdout.write(hyperframesPackageSpec("@hyperframes/producer"));',
        "",
      ].join("\n"),
    );
    const env = { ...process.env };
    delete env[ENV];
    const res = spawnSync(process.execPath, [probe], { cwd: dir, env, encoding: "utf8" });
    assert.equal(res.status, 0, res.stderr);
    assert.equal(res.stdout.trim(), `@hyperframes/producer@${version}`);
    assert.equal(res.stderr.trim(), "");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
