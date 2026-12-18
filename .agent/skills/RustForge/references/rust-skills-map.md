# RustForge specialist map

Source repository: https://github.com/rewrite-rs/skills  
Pinned source commit: `3401e9684565e101c8da6c196f66c01160f77c9a`  
License: BSD-3-Clause; full notice is in [LICENSE](../LICENSE).

These links point to the exact upstream skill at the pinned revision. They are external source references, not local DevForge skill entrypoints. Consult the map to select a route; load only the specialist material needed for the current task.

## Rust craft

| Decision | Skill |
|---|---|
| Idiomatic expression, readability, naming | [idiomatic-rust](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/rust/idiomatic-rust/SKILL.md) |
| Ownership, clone, borrowing, lifetimes | [ownership-not-clone](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/rust/ownership-not-clone/SKILL.md) |
| Public API, traits, generics, semver | [rust-api-design](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/rust/rust-api-design/SKILL.md) |
| Domain types, invalid states, typestate | [type-driven-design](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/rust/type-driven-design/SKILL.md) |
| Error types and panic boundaries | [rust-errors](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/rust/rust-errors/SKILL.md) |
| Async safety and cancellation | [async-rust](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/rust/async-rust/SKILL.md) |
| Parallel execution and synchronization | [rust-concurrency](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/rust/rust-concurrency/SKILL.md) |
| Unsafe soundness | [unsafe-rust](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/rust/unsafe-rust/SKILL.md) |
| Measurement-led optimization | [rust-performance](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/rust/rust-performance/SKILL.md) |
| Production diagnostics | [rust-observability](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/rust/rust-observability/SKILL.md) |
| Rust docs and crate publishing | [rust-docs](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/rust/rust-docs/SKILL.md) |

## Porting

- [port-to-rust](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/porting/port-to-rust/SKILL.md) — end state, seam, parity contract, phases.
- Source mapping: [C](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/porting/port-from-c/SKILL.md), [C++](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/porting/port-from-cpp/SKILL.md), [Go](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/porting/port-from-go/SKILL.md), [Java](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/porting/port-from-java/SKILL.md), [Python](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/porting/port-from-python/SKILL.md), [TypeScript](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/porting/port-from-typescript/SKILL.md).

## Workflow and misc

- [rust-code-review](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/workflow/rust-code-review/SKILL.md) — review readiness; delegates craft decisions.
- [rust-testing](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/workflow/rust-testing/SKILL.md) — test strategy and differential testing.
- [rust-skills-map](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/workflow/rust-skills-map/SKILL.md) — upstream's user-invoked decision map.
- [setup-rust-skills](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/workflow/setup-rust-skills/SKILL.md) — repository skill/lint posture.
- [rust-ffi](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/misc/rust-ffi/SKILL.md) — permanent C ABI or foreign boundary.
- [rust-macros](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/misc/rust-macros/SKILL.md) — macro design.
- [rust-serde](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/misc/rust-serde/SKILL.md) — serialization and wire formats.
- [rust-supply-chain](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/misc/rust-supply-chain/SKILL.md) — dependency, advisory, license, and duplicate-tree checks.
- [setup-rust-ci](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/misc/setup-rust-ci/SKILL.md) — CI workflow.
- [setup-rust-pre-commit](https://github.com/rewrite-rs/skills/blob/3401e9684565e101c8da6c196f66c01160f77c9a/skills/misc/setup-rust-pre-commit/SKILL.md) — local commit-time checks.

## Selective acceleration (optional runtime)

- [fast-anything workflow](fast-anything/workflow.md) — profile supported non-Rust applications, select portable CPU hotspots, record representative calls, implement a Rust port, replay, enable in isolation, benchmark and roll back when necessary. Load `port-to-rust` plus the applicable source-language specialist when available; add `rust-testing`, `rust-ffi`, `unsafe-rust`, or `rust-performance` only for a distinct decision. For already-Rust code, use `rust-performance`; for I/O-bound code or unsupported runtimes, use suitable native profiling and the ordinary porting route. Do not run both profiling pipelines merely to satisfy this map.

## Routing examples

- **Positive:** "Make this Rust async operation cancellation-safe" → `async-rust`; add `rust-concurrency` only if a separate synchronization concern is present.
- **Ambiguous / broad review:** "Audit this repository for security and quality" → `QualityForge`; add a Rust specialist only for a concrete Rust-specific concern.
- **Multi-skill:** "Port this Python parser to Rust without behavior changes" → `port-to-rust` + `port-from-python` + parity/differential testing where practical; add craft specialists only as decisions arise.
- **Negative:** "Build a React component in a TypeScript app" → UIForge / AutoForge as appropriate; RustForge does not apply.

## Typical flows

1. **New Rust repository:** inspect the repository's existing tooling and conventions; use `setup-rust-skills` only when requested or needed; consult craft skills as decisions arise; then select project-appropriate tests/docs/review.
2. **Review:** `rust-code-review` first; load craft specialists only for concrete concerns.
3. **Port:** `port-to-rust` → one applicable `port-from-<language>` → parity/differential tests where practical → relevant craft specialists → review. Consider `rust-ffi` only if a permanent boundary remains.
4. **Production hardening:** use measured `rust-performance` or required `rust-concurrency` → `rust-observability`; add `rust-serde` only when a wire format is in scope.

Flows are examples, not mandatory pipelines. Skip steps already completed or not relevant; do not invoke specialists merely to satisfy a sequence.
