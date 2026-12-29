# Software-development lifecycle

Orient once before project-dependent classification, design, planning or
changes. This applies to software-project work including spikes and bounded
fixes. Scale the pass to risk and scope. Do not run this procedure for pure writing,
media, video, SEO, or skill-authoring tasks in their non-development workflows.

## Project precontext

1. Read relevant project rules and invariants first (`AGENTS.md`, `RULES.md`,
   `CLAUDE.md`, or local rules), then system context, setup and architecture
   (`CONTEXT.md`, `README.md`, `docs/ARCHITECTURE.md`), and applicable decisions
   (`DECISIONS.md` or ADRs). Use existing documentation. Invoke
   [doc-audit-sync](../../doc-audit-sync/SKILL.md) only when genuinely missing
   or inaccessible foundational material must be bootstrapped.
2. For structural exploration, check whether `codebase-memory-mcp` is available
   and the project has a current index. Use topology/status
   (`get_architecture`, `index_status` or `list_projects`), symbol and call paths
   (`search_graph`, `trace_path`, `get_code_snippet`) and `query_graph` for
   multi-hop relationships as needed. Verify relevant coverage with
   `check_index_coverage`. If unavailable, stale or incomplete, use focused
   repository reads and search instead and disclose the limitation.
3. Read affected contracts (manifests, schemas, security policies, specs,
   validators or shared UI tokens). Start with the smallest relevant result.
   Expand when evidence is missing, conflicting or incomplete.

## Pre-modification checklist

- Verify relevant graph coverage or record the source fallback.
- Distinguish active and deprecated routes, symbols and parameters.
- Keep mutations in authoritative backend/API handlers.
- Preserve required precision, performance and timing.
- Check responsive views, surface parity and themes for shared UI changes.
- Align dependency versions and commands with the repository's package manager.
- Keep context and tool calls focused without omitting safeguards or evidence.

## Capability-aware workflow selection

Use the active agent environment's native capabilities for general-purpose work whenever they provide the required functionality. This includes design exploration, planning, test creation/execution, code review, browser validation, Git operations, and workspace isolation.

1. **Discover, do not assume.** Check the active harness's available tools, commands, skills, and documented workflows. Do not assume a product-specific slash command or feature exists merely because another agent provides it.
2. **Prefer native capability.** Use the native workflow when it is available, suitable, and safe. Do not invoke a DevForge skill merely to repeat generic instructions already supplied by the harness.
3. **Retain DevForge policy.** Native capabilities do not replace DevForge's scope classification, user approvals, test-quality expectations, workspace safety, verification evidence, or integration authorization.
4. **Use fallbacks selectively.** Apply the relevant compact DevForge policy when native functionality is absent, insufficient, or conflicts with DevForge's requirements.
5. **Avoid duplicate execution.** Do not create a second plan, run a second review, or establish another worktree when the active environment already provides an adequate equivalent.

The [visual companion](../visual-companion/SKILL.md) remains available for genuinely visual design decisions when the environment does not provide an equivalent interactive visual comparison. Offer it just in time and obtain approval before starting its local server or opening a browser session.

### Operating contract

1. **Understand and classify.** After project precontext, identify the requested outcome, constraints, success criteria, and task size. Use the agent's native reasoning and discovery capabilities; do not invoke a separate generic brainstorming workflow.
2. **Respect approval boundaries.** Trivial work needs no design ceremony. A spike, bounded change, or architectural change follows the relevant approval requirements in the [task-size policy](../SKILL.md#task-size-policy). An approval applies only to the stage actually presented.
3. **Plan proportionately.** Prefer the environment's native planning capability. Architectural work requires an approved written specification followed by an actionable, approved implementation plan. Track bounded multi-step work in the native tracker when available or keep a short checklist. Save a plan only when required for execution, review, or as a durable project artifact.
4. **Isolate when useful.** Use a native worktree/workspace feature when isolation is warranted and available. Otherwise use the compact [using-git-worktrees policy](../using-git-worktrees/SKILL.md). Never create isolation by default for every task. Do not commit on the default branch without the user's consent. Branch first.
5. **Implement with appropriate tests.** Production behavior changes and bug fixes follow the DevForge test-first policy. Use native test runners and tooling. Load [test-driven-development](../test-driven-development/SKILL.md) for the detailed policy when needed; don't duplicate generic testing tutorials in AutoForge.
6. **Verify with evidence.** Run fresh, relevant checks after the final material change. Scale checks to risk and impact. Inspect the diff and acceptance criteria; read the [change-review checklist](change-review.md) for substantial, security-sensitive, cross-cutting, or pre-merge changes.
7. **Finish safely.** Use [finishing-a-development-branch](../finishing-a-development-branch/SKILL.md) when branch integration is actually in scope. Confirm the target and authorization before merging, pushing, deleting, or cleaning up.

### Command execution

Use bounded native parallelism for independent checks within available capacity. Prefer the existing runner. Serialize dependencies and commands that compete for writable files, locks, caches, ports or services. Running commands concurrently grants no delegation authority.

For long jobs use completion notifications or bounded waits. Check existing work before retrying. Verify each exit status and investigate warnings. Summarize relevant output and retain failure evidence.
