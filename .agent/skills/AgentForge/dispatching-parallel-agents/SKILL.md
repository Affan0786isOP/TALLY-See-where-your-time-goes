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
2. If a host-specific adapter exists under `.agent/skills/using-superpowers/references/`, consult only the adapter for the active host to learn its invocation syntax. An adapter is documentation, not proof that the mapped tool is available now.
3. Confirm that the host explicitly documents or exposes concurrent dispatch semantics. Do not infer concurrency merely because multiple calls can be written in one response.
4. Check relevant concurrency limits, permissions, isolation guarantees, and cancellation behavior before dispatch.

If true subagents are available but concurrent execution is not, return to AgentForge and use its sequential topology. If subagent support itself is unavailable, return the limitation to AutoForge for a fallback decision. Never label serial work as parallel.

## Decompose and dispatch
- Prefer independently verifiable vertical slices over arbitrary file-count splits.
- Give each worker a single bounded objective, minimum sufficient context, exact owned paths/resources, exclusions, dependencies, acceptance criteria, required evidence, and escalation conditions.
- Use the shared [handoff contract](../references/handoff-contracts.md); omit irrelevant optional fields rather than filling every field with boilerplate.
- Assign one writer per mutable path/resource. Read-only investigations may overlap when safe.
- Dispatch no more workers than can be supervised, reviewed, and integrated within the host's limits.
- Keep architecture, scope changes, shared-file decisions, and final acceptance with the coordinator unless explicitly authorized otherwise.

## Coordinate and integrate
1. Track each task's owner, status, dependencies, and returned artifact.
2. Treat worker summaries as claims; inspect the actual output and evidence.
3. Stop concurrent writes and assign one resolution owner if conflicts arise.
4. Integrate accepted results in dependency order and inspect the aggregate diff.
5. Run focused checks for each changed area and relevant integration checks for combined behavior.
6. Run the full suite only when the affected scope, project risk, or AutoForge completion criteria justify it; do not repeat broad checks without a reason.
7. Report completed tasks, evidence, unresolved concerns, and any host limitations to AgentForge.

## Task brief
Use a concise, self-contained brief for each worker:

- **Objective:** one bounded outcome.
- **Context and inputs:** only relevant project facts and accepted artifacts.
- **Ownership:** exact writable paths/resources and explicit exclusions.
- **Acceptance:** observable results and required evidence.
- **Dependencies:** prerequisites and what must wait.
- **Constraints:** approvals, compatibility, privacy, and stop conditions.
- **Return:** status, changes/artifacts, exact checks/results, and unresolved concerns.

## Do not use parallel dispatch when
- Tasks depend on each other's outputs.
- They require shared mutable files, data, accounts, or an exclusive environment.
- The root cause or task boundaries are not yet understood.
- The host's concurrency or isolation behavior is unknown.
- Coordination and verification cost outweigh the expected benefit.

In these cases, use a sequential topology or return to AutoForge when the required agent capability is unavailable.

## DevForge Orchestration (Mandatory)
- When this skill is invoked directly, invoke the `AutoForge` skill first to route the task through DevForge's central workflow, approval gates, and verification standards.
- If invoked within an already active AutoForge workflow, do not re-enter AutoForge; continue within that workflow. This prevents recursive orchestration.
- `AgentForge` is used only when AutoForge determines that subagents are actually needed. Do not invoke AgentForge for single-agent work.
