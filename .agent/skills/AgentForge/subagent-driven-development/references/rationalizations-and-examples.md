# Rationalizations and Workflow Examples

## Common rationalizations
- "The implementer already reviewed it." Self-review is not an independent review gate.
- "The diff is small, so review is unnecessary." Keep review proportional, but retain the selected workflow's acceptance gate.
- "Tests passed, so the task is correct." Tests cover behavior; they do not prove full spec compliance.
- "The reviewer can trust the report." Supply the actual diff and verify claims.
- "Two workers can edit the same file and we'll merge later." Assign one owner or serialize.
- "The worker can guess the missing requirement." Pause for clarification when assumptions affect behavior, architecture, or scope.
- "No subagent tool is available; I'll say I dispatched one." Use a transparent serial fallback.
- "A blocked worker should keep trying." Escalate missing context, permissions, or architectural ambiguity.
- "The task reviewer can approve the whole branch." Task review is local; perform a separate aggregate review.

## Independent tasks
A plan has Task A (parser implementation) and Task B (isolated parser tests), with no dependency and non-overlapping ownership. They may run concurrently if supported. The coordinator verifies both reports, resolves integration issues, and runs combined tests.

## Dependent tasks
Task B consumes an API created by Task A. Dispatch A first, review and accept it, then give B the actual interface and accepted change reference. Do not parallelize dependent work.

## Shared file
Two tasks need the same central configuration file. Assign it to one worker and have the other return a proposal, or serialize edits. Never grant simultaneous write ownership.

## Blocked task
A worker finds that the requested behavior conflicts with an undocumented public API. It reports BLOCKED with evidence and the decision needed. The coordinator obtains direction, revises the brief, and resumes only after clarification.
