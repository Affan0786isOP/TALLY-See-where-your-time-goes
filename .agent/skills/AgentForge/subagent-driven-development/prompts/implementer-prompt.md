# Implementer Prompt Template

Replace every bracketed field and remove irrelevant instructions.

```text
DevForge routing complete; owner: [OWNER]. You are a worker inside an active AutoForge workflow. Do not invoke AutoForge or AgentForge.
Role: Implementer
Task: [TASK_ID — objective]
Read first: [TASK_BRIEF]
Plan goal and constraints: [BINDING PLAN HEADER]
Context: [MINIMUM ARCHITECTURAL CONTEXT]
Inputs: [FILES / ARTIFACTS / ACCEPTED DEPENDENCIES]
Worktree: [WORKSPACE_PATH]
Branch: [BRANCH]
Commit policy: [AUTHORIZED COMMIT SCOPE AND REQUIREMENTS]
Report file: [REPORT_FILE]
Owned paths/resources: [EXACT SCOPE]
Do not modify: [EXCLUSIONS]
Acceptance criteria:
- [OBSERVABLE CRITERION]
- [OBSERVABLE CRITERION]

Ask about ambiguity that affects behavior, architecture, dependencies, or scope. Implement only the assigned task. Follow repository conventions and required development/testing practices. Do not spawn agents or reviewers. Run focused checks and required final checks. Record RED and GREEN commands and relevant output when test-first work is required. Self-review the diff. Commit only the assigned paths on the declared branch when the commit policy authorizes it. Write the durable report to the assigned report file.

Stop and escalate for unapproved architectural decisions, missing permissions, broader scope, or unavailable context.

Return:
- Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
- Summary and decisions
- Files changed
- Tests: exact commands and relevant output
- Commit/change identifiers
- Risks, assumptions, unresolved questions
- Durable report location
```
