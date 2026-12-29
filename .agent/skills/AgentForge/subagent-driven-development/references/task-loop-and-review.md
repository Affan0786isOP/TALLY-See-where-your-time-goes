# Task Loop and Review

## Task brief

Use the [shared handoff contract](../../references/handoff-contracts.md).
Include the plan goal and global constraints in every brief. Dispatch a task
only when its outcome can be verified.

## Progress and resume

Keep coordinator-owned `progress.md` in the plan's workspace within the
coordinator worktree. Record the plan identity and base. During execution,
track task status, current owner, worker ID, worktree, branch, last known
head, report and outstanding findings. Record acceptance only after the
independent review and required verification. Use the Gravitas-compatible
header and one completion line per accepted task:

```text
# SDD ledger — plan: <plan-file>
Task <N>: complete (commits <BASE>..<HEAD>, tests: <command> → <result>)
```

Before Task 1 and whenever an executor changes, open the existing ledger.
Reconcile recorded claims with Git state, task reports and host workers.
Check accepted ranges and dependencies, confirm who can still write, and
resume from the first ready, unaccepted task. Keep partial changes until
their ownership and disposition are established. If a worker has stalled,
follow the [failure recovery procedure](../../references/coordination-and-verification.md#failure-recovery)
before transferring ownership.

### Optional Bash helpers

Use the bundled scripts by their absolute paths from the
coordinator's Git workspace, or use `-C WORKTREE` to select it explicitly.
Use the same workspace and plan identity after a restart.

- `bash /path/to/scripts/sdd-workspace PLAN` resolves the plan's workspace
  under `.superpowers/sdd/`, where the coordinator keeps `progress.md`.
- `bash /path/to/scripts/task-brief PLAN TASK_ID` extracts the plan header and
  task into the workspace. Supply the returned file to the implementer with
  the shared handoff and any additional binding constraints.
- `bash /path/to/scripts/review-package PLAN BASE HEAD` writes full commit
  messages and the diff. Pass the verified task-only range in the worker
  worktree via `-C` for concurrent work, before serial integration.
  Use the aggregate range for final review. `sdd-repo` is the shared
  repository resolver these helpers call.

Without Bash, write the same ledger and brief as plain files in a stable
coordinator-owned workspace. Capture the full commit messages and exact
diff with the host's Git tools. Preserve the same acceptance and isolation
requirements.

## Implementer contract
The implementer asks about consequential ambiguity, changes only assigned scope, follows project conventions and required development practices, runs relevant checks, and self-reviews its diff. Record the failing and passing checks when test-first work is required. It does not spawn workers or reviewers. It reports DONE, DONE_WITH_CONCERNS, BLOCKED, or NEEDS_CONTEXT and provides changed paths, tests with exact commands/results, evidence, concerns, and change identifiers.

## Independent review
A separate read-only reviewer receives the brief, constraints, report, and exact diff/base/head with full commit messages. It checks:

**Spec compliance:** missing requirements, extra behavior, misunderstood requirements, and criteria that cannot be verified.

**Quality:** correctness, edge cases, separation of concerns, local conventions, error handling, maintainability, test quality, and unnecessary scope.

Findings identify path and line/hunk, impact, severity, and evidence needed to resolve them. Distinguish blocking defects from minor suggestions.

## Fix and re-review
Return actionable findings to the implementer. The implementer fixes the agreed scope, reruns tests covering amended code, and appends commands/results to the report. A separate re-reviewer checks every finding against the fix diff and looks for regressions introduced by that fix. It does not reopen unrelated code. After three fix/re-review rounds by default, the coordinator adjudicates or escalates. Unresolved blocking findings prevent acceptance.

## Acceptance record
Record task ID, accepted change/commit, spec and quality verdicts, tests/evidence, rulings, deferred minor findings, and follow-up dependencies. Accept only when required criteria are met and findings are resolved or explicitly dispositioned by the coordinator.
