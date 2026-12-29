# RustForge specialist map

Source repository: https://github.com/rewrite-rs/skills  
Pinned source commit: `3401e9684565e101c8da6c196f66c01160f77c9a`  
License: BSD-3-Clause; full notice is in [LICENSE](../LICENSE).

Read the relevant file by appending its path below to this pinned raw base:

`https://raw.githubusercontent.com/rewrite-rs/skills/3401e9684565e101c8da6c196f66c01160f77c9a/`

For an existing clone, use `git show COMMIT:PATH` with the pin above. With authenticated GitHub CLI access, `gh api -H "Accept: application/vnd.github.raw+json" "repos/rewrite-rs/skills/contents/PATH?ref=COMMIT"` returns the same file. Resolve companion files such as `MAPPING.md` relative to that upstream skill at the same pin.

Interpret upstream slash references such as `/unsafe-rust` as lookups in this map. Use the current project's `docs/agents/rust.md` when available. Otherwise inspect workspace and member `Cargo.toml` files for edition, `rust-version` and lints, then verify other posture details in project configuration and CI. Use setup specialists only on explicit request for the corresponding setup. If upstream is unavailable, use the relevant section of the [offline Rust reference](offline-rust.md).

## Rust craft

| Decision | Skill | Path |
|---|---|---|
| Idiomatic expression, readability, naming | `idiomatic-rust` | `skills/rust/idiomatic-rust/SKILL.md` |
| Ownership, clone, borrowing, lifetimes | `ownership-not-clone` | `skills/rust/ownership-not-clone/SKILL.md` |
| Public API, traits, semver, workspaces, Cargo features, `no_std`, MSRV, edition | `rust-api-design` | `skills/rust/rust-api-design/SKILL.md` |
| Domain types, invalid states, typestate | `type-driven-design` | `skills/rust/type-driven-design/SKILL.md` |
| Error types and panic boundaries | `rust-errors` | `skills/rust/rust-errors/SKILL.md` |
| Async safety and cancellation | `async-rust` | `skills/rust/async-rust/SKILL.md` |
| Parallel execution and synchronization | `rust-concurrency` | `skills/rust/rust-concurrency/SKILL.md` |
| Unsafe soundness | `unsafe-rust` | `skills/rust/unsafe-rust/SKILL.md` |
| Benchmarks (including Criterion) and measurement-led optimization | `rust-performance` | `skills/rust/rust-performance/SKILL.md` |
| Production diagnostics | `rust-observability` | `skills/rust/rust-observability/SKILL.md` |
| Rust docs and crate publishing | `rust-docs` | `skills/rust/rust-docs/SKILL.md` |

## Porting

- `port-to-rust` at `skills/porting/port-to-rust/SKILL.md` — end state, seam, parity contract, phases.
- Source languages:

  - C: `port-from-c` at `skills/porting/port-from-c/SKILL.md`
  - C++: `port-from-cpp` at `skills/porting/port-from-cpp/SKILL.md`
  - Go: `port-from-go` at `skills/porting/port-from-go/SKILL.md`
  - Java: `port-from-java` at `skills/porting/port-from-java/SKILL.md`
  - Python: `port-from-python` at `skills/porting/port-from-python/SKILL.md`
  - TypeScript: `port-from-typescript` at `skills/porting/port-from-typescript/SKILL.md`

Use `port-to-rust` and the source project's API, tests and runtime evidence when no language specialist applies.

## Workflow and misc

- `rust-code-review` at `skills/workflow/rust-code-review/SKILL.md` — review readiness; delegates craft decisions.
- `rust-testing` at `skills/workflow/rust-testing/SKILL.md` — test strategy and differential testing.
- `rust-skills-map` at `skills/workflow/rust-skills-map/SKILL.md` — upstream's user-invoked decision map.
- `setup-rust-skills` at `skills/workflow/setup-rust-skills/SKILL.md` — repository skill/lint posture.
- `rust-ffi` at `skills/misc/rust-ffi/SKILL.md` — permanent C ABI or foreign boundary.
- `rust-macros` at `skills/misc/rust-macros/SKILL.md` — macro design.
- `rust-serde` at `skills/misc/rust-serde/SKILL.md` — serialization and wire formats.
- `rust-supply-chain` at `skills/misc/rust-supply-chain/SKILL.md` — dependency, advisory, license, and duplicate-tree checks.
- `setup-rust-ci` at `skills/misc/setup-rust-ci/SKILL.md` — CI workflow.
- `setup-rust-pre-commit` at `skills/misc/setup-rust-pre-commit/SKILL.md` — local commit-time checks.

## Selective acceleration (optional runtime)

- [fast-anything workflow](fast-anything/workflow.md) — measure a representative supported non-Rust workload, prepare a private Rust trial, verify correctness and performance, review the diff, and exercise apply and undo with authorization. Load `port-to-rust` plus the applicable source-language specialist when available. Use the existing profiler if it already supplies the needed evidence. Add `rust-testing`, `rust-ffi`, `unsafe-rust`, or `rust-performance` only for a distinct decision. For existing Rust, use `rust-performance`. For I/O-bound workloads or unsupported runtimes, use suitable native profiling and choose the ordinary porting route if a port is in scope.

## Routing examples

- **Positive:** "Make this Rust async operation cancellation-safe" → `async-rust`; add `rust-concurrency` only if a separate synchronization concern is present.
- **Ambiguous / broad review:** "Audit this repository for security and quality" → `QualityForge`; add a Rust specialist only for a concrete Rust-specific concern.
- **Multi-skill:** "Port this Python parser to Rust without behavior changes" → `port-to-rust` + `port-from-python` + parity/differential testing where practical; add craft specialists only as decisions arise.
- **Negative:** "Build a React component in a TypeScript app" → UIForge / AutoForge as appropriate; RustForge does not apply.

## Typical flows

1. **New Rust repository:** inspect the repository's existing tooling and conventions; use `setup-rust-skills` only on explicit user request; consult craft skills as decisions arise; then select project-appropriate tests/docs/review.
2. **Review:** `rust-code-review` first; load craft specialists only for concrete concerns.
3. **Port:** `port-to-rust` → the applicable source-language specialist when available → parity/differential tests where practical → relevant craft specialists → review. Consider `rust-ffi` only if a permanent boundary remains.
4. **Production hardening:** use measured `rust-performance` or required `rust-concurrency` → `rust-observability`; add `rust-serde` only when a wire format is in scope.

Flows are examples, not mandatory pipelines. Skip steps already completed or not relevant; do not invoke specialists merely to satisfy a sequence.
