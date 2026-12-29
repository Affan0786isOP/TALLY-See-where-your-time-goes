---
name: code-review-workflow
description: Complete end-to-end code review workflow for requesting, performing, and receiving code reviews. Use to review a PR, branch or patch, or to formulate structured review requests for completed changes, or when receiving code review feedback to evaluate suggestions with technical rigor, verify before implementing, and push back constructively against flawed recommendations.
---

# Code Review Workflow

Unified workflow for initiating, executing, and responding to code reviews with engineering rigor.

## When to Use & Phase Routing

Choose the lane that matches the request.

1. **Requesting Code Review (Pre-Merge & Completion Phase)**
   - **Scope:** Completed a major feature, bugfix, or refactor; verifying that work meets all acceptance criteria; generating diff summaries, test evidence, and PR review requests.
   - **Reference File:** Read [requesting.md](references/requesting.md) for self-review checklists, diff scoping, and review submission procedures.
   - **Reviewer Persona:** Read [code-reviewer.md](references/code-reviewer.md) for the specialized code-reviewer agent role prompt.

2. **Receiving & Processing Code Review Feedback**
   - **Scope:** Received review comments from human reviewers, peers, or automated review bots; evaluating whether suggestions are sound, edge-case safe, and aligned with project constraints before applying edits.
   - **Reference File:** Read [receiving.md](references/receiving.md) for technical verification protocols, pushback guidelines, and anti-performative agreement rules.

3. **Performing a Code Review**
   - Pin the proposed revision and comparison from the request. For a PR or branch review, compare the proposed revision with its merge base against the intended target branch. Inspect affected callers, paths, and tests to verify whether each finding was introduced by the change.
   - Apply the checklist in [code-reviewer.md](references/code-reviewer.md). Report concrete findings in priority order with file and line, consequence, and relevant verification. If none are substantiated, state which checks ran and identify material coverage gaps.
   - Use a read-only review. Do the review directly unless an independent reviewer is authorized.

When asked for a **change-scoped interface review**, use the [interface diff review](references/interface-diff-review.md). Use that read-only route to attribute user-facing findings to the requested comparison.

## Core Universal Invariants
1. **Never Performative Agreement:** Do not blindly say "You're completely right!" and paste unverified code. Inspect the codebase, verify claims against tests, and explain the technical rationale.
2. **Fresh Verification Before Claiming Resolution:** Never mark a review comment resolved without executing the relevant tests or build commands to prove the fix works.
3. **Surgical Diff Scope:** Review requests must highlight the minimal diff necessary to fulfill the requirements, clearly calling out any deliberate tradeoffs (`shortcut:` flags).


If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.