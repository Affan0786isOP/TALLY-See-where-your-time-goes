# Selective Rust acceleration with fast-anything

Use this optional route to assess or port a suspected CPU hot path in a non-Rust application when its representative workload and runtime are suitable. AutoForge owns project lifecycle and approvals, RustForge handles porting decisions, and AgentForge owns authorized delegation selected by AutoForge.

## Preconditions

- Verify the runtime and evidence level using [runtime and installation](runtime-and-installation.md). Use project-native tooling when it already provides equivalent evidence.
- Establish a finite representative workload, correctness contract, baseline and performance target. Use a clean disposable worktree or copy. Follow [verification and safety](verification-and-safety.md) before running code, recording data or editing.
- Look for a measured, deterministic CPU-heavy function over portable data. Account for boundary copies and call overhead. Return-value replay alone cannot establish parity for I/O, mutation, shared state or timing-sensitive behavior. Document the actual bottleneck when a Rust port is unsuitable.

## Session workflow

Run from the target project root or use an explicit `--cwd`. Replace the example command, session, attempt and focus with the actual values.

1. Run `fast-anything inspect` to discover workloads and checks before executing anything. Check `doctor` and `languages`. Use `fast-anything scan --json -- python app.py` or select a configured workload with `--workload NAME`. Record the returned session ID and examine `scan.level`, `scan.notes` and `scan.stdoutChecks`. Investigate any mismatch with the clean run. A quick scan omits some evidence. Stop after the findings for a diagnosis-only task.
2. Review `fast-anything context --session ID` and `fast-anything plan --session ID --port --target rust`. Treat rankings as hypotheses. Require a measured focus and a suitable Rust build and deployment path before selecting a trial.
3. Prepare an attempt with `fast-anything prepare --session ID --port --target rust --focus FILE::FUNCTION`. Work only in the returned private trial copy. Read the authorized brief and preserve the original API, errors, numeric and Unicode semantics. Add a reproducible build, an original implementation fallback with `FAST_ANYTHING_DISABLE=1`, and independent parity checks as applicable. Use only the specialists needed for the actual port. Leave recorded and held-out cases untouched. Keep `plan --agent` and `go --agent` out of this workflow.
4. Run `fast-anything verify --session ID --attempt ATTEMPT --json --compact`. Require a verified keep result and review the evidence level, correctness checks, uncertainty and measured gain. Exit code 3 means the trial did not qualify. Correct or replace failed attempts in isolation and reverify after edits. Start a fresh scan when the original project changed. Pass only sanitized semantic feedback to implementers.
5. Review the intended winner with `fast-anything diff --session ID`, `fast-anything status --session ID --details` and `fast-anything report --session ID`. Review the patch and its dependencies. Apply only after explicit authorization and the pre-apply gates pass. Run `fast-anything apply --session ID`, then rebuild any custom port artifacts in the disposable project. Verify the actual bridge is bound, the workload and project tests pass and the original fallback works.
6. Exercise `fast-anything undo --session ID` and verify restoration. It may refuse if applied files changed. Preserve later edits and resolve them through the project workflow. Remove only known generated artifacts from the trial build. Report the verification, benchmark and rollback evidence to AutoForge before integration.

The [upstream agent workflow](https://github.com/EL4CTEO/fast-anything/blob/632f1fbcca5edff8f648c0db286e7555765ccf95/skills/fast-anything/SKILL.md) informs this adaptation. [Provenance](PROVENANCE.md).
