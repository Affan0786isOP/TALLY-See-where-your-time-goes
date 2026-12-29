# Runtime and compatibility

Reviewed source: [fast-anything v3.2.0](https://github.com/EL4CTEO/fast-anything/tree/632f1fbcca5edff8f648c0db286e7555765ccf95). V3 uses a Node.js CLI and a Rust worker. It needs Node.js 24.14+ and Git. Source builds also need npm, Rust 1.100+ and a native linker. Python replay needs a suitable Python installation. Cross-language ports need the compiler, target and bridge required by the actual port.

## Discover first

Check the existing runtime with `fast-anything --version`, `fast-anything doctor`, `fast-anything languages --json` and command help. For a source build substitute `node /absolute/path/to/dist/cli.js` for `fast-anything`. Use the same explicit project directory and runtime for each step. If the runtime, worker or workload support cannot be verified, use the project-native tools and ordinary RustForge porting guidance.

Read the reported evidence level for each scan:

| Level | Coverage |
|---|---|
| `replay` | Supported Python and Node.js JavaScript/TypeScript probes add call replay and observed-write checks to whole-workload checks. |
| `profile` | An additional adapter or custom collector can name functions. Verification covers whole-workload output, declared files and state, project checks, timing and memory. |
| `workload` | An arbitrary runnable command can use whole-workload verification. Source files provide edit hints. |

Treat adapters and compiler discovery as evidence to check on the actual machine. Built-in generation in V3 handles a narrow Python integer-loop pattern. Other ports may require a hand-written bridge and build. The prior 1.x automatic bridge list does not describe V3 coverage. V3.2 can profile supported Rust workloads, including some Cargo, `rustc` and built-binary invocations. For existing Rust performance work use `rust-performance` and consider a Rust scan as optional evidence.

## Optional provisioning

Use a suitable verified runtime already available. Provision, download or register tools only with authorization. For a source build, review the pinned source, lockfiles, dependencies and scripts, check out the exact revision in an approved isolated directory and run:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run build
node dist/cli.js doctor
```

The build compiles the native worker and profiler and the Node CLI. The DevForge synthetic TypeScript smoke fixture additionally needs the Rust `wasm32-unknown-unknown` target. Record the source pin or exact release, executable path, platform, Node and Rust toolchains and target. If using the published npm package, pin `@el4cteo/fast-anything@3.2.0`, verify its provenance and integrity, and verify the worker and target platform. Use an isolated package installation. The crates.io 3.2.0 package is a launcher that invokes `npx --yes @el4cteo/fast-anything@3.2.0`; installing it alone does not provision a self-contained V3 runtime.

Keep active 1.x projects on their verified 1.x tooling until the user approves migration. V3 sessions cannot manage 1.x ports or their `.fast/` state. To migrate an enabled 1.x port, first use the matching 1.x runtime to disable it, verify the original behavior, then scan with V3. Keep version-specific executable paths explicit.

## MCP

The upstream stdio server runs via `fast-anything mcp`. Register it only through explicitly authorized host configuration and bind it to the intended project. Discover the actual tools and schemas. The pinned release exposes 15 `fast_*` tools: inspect, doctor, languages, scan, context, plan, prepare, verify, go, status, history, diff, report, apply and undo. Pass an explicit session to session-dependent tools and use the same attempt for review and verification. Authorization applies to tool effects even if the host auto-approves calls. Keep `fast_apply` and `fast_undo` behind the same explicit project authorization as their CLI equivalents. Keep agent dispatch under AutoForge and AgentForge.

Sources: [CLI](https://github.com/EL4CTEO/fast-anything/blob/632f1fbcca5edff8f648c0db286e7555765ccf95/docs/cli.md), [languages](https://github.com/EL4CTEO/fast-anything/blob/632f1fbcca5edff8f648c0db286e7555765ccf95/docs/languages.md), [agent interface](https://github.com/EL4CTEO/fast-anything/blob/632f1fbcca5edff8f648c0db286e7555765ccf95/docs/agents.md), [package manifest](https://github.com/EL4CTEO/fast-anything/blob/632f1fbcca5edff8f648c0db286e7555765ccf95/package.json).
