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
- The coordinator has established the base revision and working-tree/branch strategy.
- If these conditions are not met, clarify or repair the plan before dispatch.

## Task loop
1. **Prepare a brief.** Include the exact task, context, constraints, acceptance criteria, owned paths, dependencies, and evidence.
2. **Dispatch a fresh implementer.** Supply only context required for the task. The implementer must not delegate further or approve its own work.
3. **Handle the report.** Require status and a durable report containing changes, files, tests, outputs, and concerns. Treat claims as unverified.
4. **Review independently.** Dispatch a fresh, read-only reviewer with the brief, diff, constraints, and implementer report.
5. **Fix loop.** Return actionable findings to the implementer. Re-review only findings and the fix diff; repeat until accepted or blocked.
6. **Accept the task.** Record change reference, evidence, review verdict, and unresolved concerns before proceeding.

## Coordinator rules
- Keep one authoritative coordinator responsible for sequencing, integration, and acceptance.
- Do not dispatch dependent tasks until prerequisites are accepted.
- Do not let workers write overlapping files concurrently. Serialize shared ownership or assign one owner.
- Do not accept implementer self-review as the independent review gate.
- Give reviewers the actual diff; do not ask them to trust summaries.
- Reviewers should not rerun broad suites by default; use focused checks to resolve concrete doubts.
- Escalate architectural ambiguity, missing context, unexpected scope, or repeated failure.
- If separate reviewer contexts are unavailable, disclose the limitation and use an explicitly weaker process; do not claim independent review.

## Completion
After all tasks are accepted, review the aggregate change, run integration/regression checks, confirm acceptance criteria have evidence, and report tasks, commits, verification, reviews, and risks. Branch completion/merge decisions remain with the owning lifecycle workflow and user authorization.

## Prompt templates and references
Use [implementer-prompt.md](prompts/implementer-prompt.md), [task-reviewer-prompt.md](prompts/task-reviewer-prompt.md), and [re-review-prompt.md](prompts/re-review-prompt.md) as starting templates. Read [task-loop-and-review.md](references/task-loop-and-review.md) for the acceptance gate and [rationalizations-and-examples.md](references/rationalizations-and-examples.md) for failure patterns.

## Provenance
Adapted for DevForge from the Subagent-Driven Development workflow in [obra/superpowers](https://github.com/obra/superpowers), pinned at commit `22f0b463e7a5e579904dd6211a520321035526f7`. Routing, runtime-neutral constraints, and DevForge boundaries are local adaptations.


## DevForge Orchestration (Mandatory)
- When this skill is invoked directly, invoke the `AutoForge` skill first to route the task through DevForge's central workflow, approval gates, and verification standards.
- If invoked within an already active AutoForge workflow, do not re-enter AutoForge; continue within that workflow. This prevents recursive orchestration.
- `AgentForge` is used only when AutoForge determines that subagents are actually needed. Do not invoke AgentForge for single-agent work.
