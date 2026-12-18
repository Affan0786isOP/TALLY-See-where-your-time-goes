# Task Loop and Review

## Task brief
Every task brief identifies its objective, plan context, observable acceptance criteria, global constraints, owned paths/resources, exclusions, dependencies, required tests/evidence, report format, and escalation conditions. Do not dispatch work whose success cannot be judged.

## Implementer contract
The implementer asks about consequential ambiguity, changes only assigned scope, follows project conventions and required development practices, runs relevant checks, and self-reviews its diff. It does not spawn workers or reviewers. It reports DONE, DONE_WITH_CONCERNS, BLOCKED, or NEEDS_CONTEXT and provides changed paths, tests with exact commands/results, evidence, concerns, and change identifiers.

## Independent review
A separate read-only reviewer receives the brief, constraints, report, and exact diff/base/head. It checks:

**Spec compliance:** missing requirements, extra behavior, misunderstood requirements, and criteria that cannot be verified.

**Quality:** correctness, edge cases, separation of concerns, local conventions, error handling, maintainability, test quality, and unnecessary scope.

Findings identify path and line/hunk, impact, severity, and evidence needed to resolve them. Distinguish blocking defects from minor suggestions.

## Fix and re-review
Return actionable findings to the implementer. The implementer fixes the agreed scope, reruns tests covering amended code, and appends commands/results to the report. A separate re-reviewer checks every finding against the fix diff and looks for regressions introduced by that fix. It does not reopen unrelated code. Unresolved blocking findings prevent acceptance.

## Acceptance record
Record task ID, accepted change/commit, spec and quality verdicts, tests/evidence, remaining concerns, and follow-up dependencies. Accept only when required criteria are met and findings are resolved or explicitly dispositioned by the coordinator.
