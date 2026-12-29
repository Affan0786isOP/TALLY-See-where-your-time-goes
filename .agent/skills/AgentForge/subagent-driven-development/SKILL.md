---
name: subagent-driven-development
description: Use when executing an approved implementation plan through fresh, task-scoped implementer and reviewer subagents.
---

# Subagent-Driven Development

Execute an approved plan as bounded implementation tasks. Use a fresh implementer for each task, a separate task reviewer for spec compliance and code quality, and a final whole-change review before completion.

## When to use
Use when a plan contains multiple independently verifiable implementation tasks and the host supports suitable subagents. For one small task, work directly. For independent investigations that do not form a planned implementation sequence, use the parallel-dispatch specialist.

## Preconditions
- The plan is approved and decomposed into tasks with acceptance criteria.
- Dependencies and shared-file ownership are explicit.
- The host's dispatch mechanism and available capabilities are known.
- The coordinator has established the base revision and working-tree/branch strategy. Establish a feature branch before the first edit on a default-branch checkout, unless the user explicitly authorizes working there.
- If these conditions are not met, clarify or repair the plan before dispatch.

## Task loop
1. **Recover state and prepare a brief.** Before the first dispatch and on restart, check the [progress ledger and resume procedure](references/task-loop-and-review.md#progress-and-resume). Use the [shared handoff contract](../references/handoff-contracts.md), including the plan goal and constraints.
2. **Dispatch a fresh implementer.** Supply only context required for the task. The implementer must not delegate further or approve its own work.
3. **Handle the report.** Require status and a durable report containing changes, files, tests, outputs, and concerns. Treat claims as unverified.
4. **Review independently.** Dispatch a fresh, read-only reviewer with the brief, diff, constraints, and implementer report.
5. **Fix loop.** Return actionable findings to the implementer. Re-review only findings and the fix diff; use up to three fix/re-review rounds by default, then adjudicate or escalate. Never accept unresolved blocking findings.
6. **Accept the task.** Record change reference, evidence, review verdict, and unresolved concerns before proceeding.

## Coordinator rules
- Keep one authoritative coordinator responsible for sequencing, integration, and acceptance.
- Do not dispatch dependent tasks until prerequisites are accepted.
- Assign one committing implementer per worktree and Git ref. Parallel writers must have separate worktrees and branches with non-overlapping task ownership. The coordinator integrates accepted ranges serially. If safe isolation is unavailable, run writers sequentially.
- Do not accept implementer self-review as the independent review gate.
- Give reviewers the actual diff; do not ask them to trust summaries.
- Reviewers should not rerun broad suites by default; use focused checks to resolve concrete doubts.
- For stalled or lost workers and cases where the host cannot resume a worker, follow the [failure recovery procedure](../references/coordination-and-verification.md#failure-recovery). Escalate architectural ambiguity, missing context, unexpected scope, or repeated failure.
- If separate reviewer contexts are unavailable, disclose the limitation and use an explicitly weaker process; do not claim independent review.

## Completion
After all tasks are accepted, run the plan closing checks, then independently review the aggregate change and confirm the acceptance evidence. Report tasks, commits, verification, reviews, rulings, deferred minor findings, and risks. Carry deferred findings into the PR description if one is authorized. Branch completion/merge decisions remain with the owning lifecycle workflow and user authorization.

## Prompt templates and references
Use [implementer-prompt.md](prompts/implementer-prompt.md), [task-reviewer-prompt.md](prompts/task-reviewer-prompt.md), and [re-review-prompt.md](prompts/re-review-prompt.md) as starting templates. Read [task-loop-and-review.md](references/task-loop-and-review.md) for the acceptance gate and [rationalizations-and-examples.md](references/rationalizations-and-examples.md) for failure patterns.

Use [host-neutral effort guidance](../references/orchestration-patterns.md#model-and-effort-selection) if the host supports selecting a model or effort level.

## Provenance
Adapted for DevForge from the Subagent-Driven Development workflow in [obra/superpowers](https://github.com/obra/superpowers), synchronized to v7.1.0 at commit `522986dabe61efd8bee711a6ffe30df679cf6195`. Routing, runtime-neutral constraints, and DevForge boundaries are local adaptations.


If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.