# Delegation and Task Decomposition

## Validate the approved delegation
AutoForge has already decided that subagent dispatch is warranted. Confirm that the selected outcome still benefits from separate agent contexts and that the current environment can support the required work.

Check task independence, context isolation, specialization, verification cost, latency, risk, permissions, and available tools. This validates feasibility; it does not transfer the dispatch decision from AutoForge to AgentForge.

If new information invalidates the approved delegation or its safety assumptions, stop and return the evidence plus a recommendation to AutoForge. Do not silently change to an unrelated route or dispatch without the required capability.

Do not equate task count with parallelism. Dependent tasks form a sequence, not a parallel batch.

## Decompose
For each task, define its outcome, rationale, minimum sufficient inputs/context, acceptance criteria/evidence, dependencies, owned files/resources, exclusions/side effects, required capabilities/tools, report format, and escalation conditions.

Prefer independently verifiable vertical slices over arbitrary file-count splits.

## Dependency map
Classify work as:
- **Independent:** no prerequisite output or shared mutable resource; may run concurrently only when the host supports it.
- **Sequential:** later work requires an earlier result.
- **Shared-resource:** tasks touch the same files, APIs, data, or environment; assign one owner or serialize.
- **Exploratory:** bounded discovery informs decomposition; complete it before implementation.
- **Integration:** coordinator-owned reconciliation of completed slices.

Keep architecture, scope changes, and final acceptance with the coordinator unless explicitly delegated.

## Ownership and batch size
One worker owns each mutable path/resource at a time. A worker may return a proposal for a shared file without applying it. Start with the smallest useful worker set; account for context/tool quotas, review capacity, and integration overhead. Do not dispatch more tasks than can be supervised.

## Re-plan triggers
Revisit decomposition when hidden dependencies, shared writes, architectural ambiguity, unavailable capabilities, repeated failures, or changed requirements appear. Update briefs and ownership before dispatch; return material changes to AutoForge when they alter the approved dispatch decision.
