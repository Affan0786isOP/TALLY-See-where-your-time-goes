# Rationalizations and Workflow Examples

## Common rationalizations
- "I can start editing on the default branch and branch later." Establish the feature branch before the first edit unless the user explicitly authorizes working on the default branch.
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
Task A updates the parser and its tests. Task B updates the unrelated archive index and its tests. They share no interfaces or mutable files. With verified host concurrency, each writer uses a separate worktree and branch. The coordinator verifies both ranges, integrates them serially, and runs combined tests.

## Dependent tasks
Task B consumes an API created by Task A. Dispatch A first, review and accept it, then give B the actual interface and accepted change reference. Do not parallelize dependent work.

## Shared file
Two tasks need the same central configuration file. Assign it to one worker and have the other return a proposal, or serialize edits. Never grant simultaneous write ownership.

## Blocked task
A worker finds that the requested behavior conflicts with an undocumented public API. It reports BLOCKED with evidence and the decision needed. The coordinator obtains direction, revises the brief, and resumes only after clarification.
