---
name: dispatching-parallel-agents
description: Use after AutoForge selects subagent dispatch and AgentForge confirms that 2+ independent tasks can run concurrently with verified host support.
---

# Dispatching Parallel Agents

Use concurrent subagents only when independent work provides a real benefit and the active host explicitly supports concurrent dispatch.

## Preconditions
- AutoForge has already selected subagent dispatch; this skill does not decide whether to delegate.
- At least two bounded tasks are genuinely independent: neither consumes the other's output, and they do not compete for mutable files, shared state, or an exclusive environment.
- Each task has observable acceptance criteria and a named owner.
- The current host exposes separate subagent contexts and a concurrent dispatch mechanism.

Do not parallelize merely because there are multiple files, tests, or tasks. Discover dependencies and shared-resource conflicts first. If fixing one issue could resolve another, investigate them together before splitting.

## Verify host support
1. Inspect the tools and capabilities available in the current session. Confirm that separate subagent contexts and concurrent execution are actually available.
2. Consult the active host's documented capability and tool syntax. Documentation alone is not proof that a mapped tool is available now.
3. Confirm that the host explicitly documents or exposes concurrent dispatch semantics. Do not infer concurrency merely because multiple calls can be written in one response.
4. Check relevant concurrency limits, permissions, isolation guarantees, and cancellation behavior before dispatch.

If true subagents are available but concurrent execution is not, return to AgentForge and use its sequential topology. If subagent support itself is unavailable, return the limitation to AutoForge for a fallback decision. Never label serial work as parallel.

## Decompose and dispatch
- Prefer independently verifiable vertical slices over arbitrary file-count splits.
- Use the shared [handoff contract](../references/handoff-contracts.md); omit irrelevant optional fields rather than filling every field with boilerplate.
- Assign one writer per mutable path/resource. Each concurrent writer uses a separate worktree and branch. Treat the Git index, HEAD, and current branch ref as exclusive resources. If that isolation is unavailable, serialize writes. Read-only investigations may overlap when safe.
- Dispatch no more workers than can be supervised, reviewed, and integrated within the host's limits.
- Keep architecture, scope changes, shared-file decisions, and final acceptance with the coordinator unless explicitly authorized otherwise.

## Coordinate and integrate
1. Track each task's owner, status, dependencies, and returned artifact.
2. Treat worker summaries as claims; inspect the actual output and evidence.
3. Stop concurrent writes and assign one resolution owner if conflicts arise.
4. The coordinator integrates accepted results serially in dependency order and inspects the aggregate diff.
5. Run focused checks for each changed area and relevant integration checks for combined behavior.
6. Run the full suite only when the affected scope, project risk, or AutoForge completion criteria justify it; do not repeat broad checks without a reason.
7. Report completed tasks, evidence, unresolved concerns, and any host limitations to AgentForge.

## Task brief
Use the [shared handoff contract](../references/handoff-contracts.md). Name each writer's isolated worktree and branch and the coordinator's serial integration point.

## Do not use parallel dispatch when
- Tasks depend on each other's outputs.
- They require shared mutable files, data, accounts, or an exclusive environment.
- The root cause or task boundaries are not yet understood.
- The host's concurrency or isolation behavior is unknown.
- Coordination and verification cost outweigh the expected benefit.

In these cases, use a sequential topology or return to AutoForge when the required agent capability is unavailable.

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.