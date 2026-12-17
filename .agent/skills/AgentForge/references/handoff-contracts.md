# Handoff Contracts

A useful handoff is self-contained without copying the coordinator's full conversation history. Include only fields that materially help the receiver complete and verify the assigned task.

## Essential fields
1. **Objective and role:** the bounded outcome and what the worker owns.
2. **Relevant context and inputs:** why the task matters plus exact files, artifacts, data, or accepted prior outputs.
3. **Acceptance criteria:** observable conditions for success.
4. **Ownership and constraints:** writable paths/resources, exclusions, compatibility requirements, and safety/approval boundaries.

## Include when relevant
- **Capabilities:** tools/runtime actually available; never invent them.
- **Dependencies:** prerequisites and what must wait.
- **Verification:** focused tests, commands, evidence, and report format.
- **Escalation:** uncertainty, missing permissions, or failure that requires a pause and question.
- **Side effects:** external state or actions the worker may affect.

Omit irrelevant optional fields instead of filling them with `N/A`. Never omit a constraint that materially affects correctness, privacy, safety, or authority.

## Output contract
Require a status (`DONE`, `DONE_WITH_CONCERNS`, `BLOCKED`, or `NEEDS_CONTEXT`), concise summary and key decisions, changed paths/resources or produced artifacts, exact checks/results (or why unavailable), evidence/change identifiers, risks/assumptions/unresolved questions, and a recommended next action. The worker does not claim coordinator acceptance.

## Keep prompts efficient
Link canonical project documents where accessible. Prefer a short task-specific context over copied plans or generic instructions. Preserve essential constraints, acceptance evidence, and escalation conditions.
