# Implementer Prompt Template

Replace every bracketed field and remove irrelevant instructions.

```text
Role: Implementer
Task: [TASK_ID — objective]
Read first: [TASK_BRIEF]
Context: [MINIMUM ARCHITECTURAL CONTEXT]
Inputs: [FILES / ARTIFACTS / ACCEPTED DEPENDENCIES]
Owned paths/resources: [EXACT SCOPE]
Do not modify: [EXCLUSIONS]
Acceptance criteria:
- [OBSERVABLE CRITERION]
- [OBSERVABLE CRITERION]

Ask about ambiguity that affects behavior, architecture, dependencies, or scope. Implement only the assigned task. Follow repository conventions and required development/testing practices. Do not spawn agents or reviewers. Run focused checks and required final checks.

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
