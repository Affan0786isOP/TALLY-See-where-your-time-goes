---
name: requesting-code-review
description: Use when completing tasks, implementing major features, or before merging to verify work meets requirements
---

# Requesting Code Review

Prepare the change for review. Share a bounded review brief with an independent reviewer when that review is authorized and available.

**Core principle:** Review early, review often.

## When to Request Review

**Mandatory:**
- After completing major feature
- Before merge to main

**Optional but valuable:**
- When stuck (fresh perspective)
- Before refactoring (baseline check)
- After fixing complex bug

## How to Request

**1. Pin the comparison.** Resolve the intended target branch from PR metadata or the user. Pin the reviewed head and its merge base against that target. Use the agreed base commit when the task requests a fixed range. Resolve a missing target before claiming complete PR coverage.

```bash
: "${TARGET_REF:?Set the local ref for the intended target branch}"
HEAD_SHA=$(git rev-parse --verify 'HEAD^{commit}') || exit 1
BASE_SHA=$(git merge-base -- "$TARGET_REF" "$HEAD_SHA") || exit 1
git diff --stat "$BASE_SHA" "$HEAD_SHA"
```

**Verify checks and deployments when they are part of the review.** Pin each required result to the reviewed SHA and its intended target (push, PR merge candidate, preview, or production). An older commit's green run is historical evidence, not a pass here. If the PR workflow tests a generated merge commit, record both SHAs and verify exactly which base/head pair it covers.

| What the evidence shows | What to tell the reviewer |
|---|---|
| A named step ran and an assertion or build command failed | Report the failing step and its log. Attribute a code regression only with evidence; don't infer one from the run's red badge. |
| No matching run, no started steps, a skipped job, or unavailable logs | Coverage is **not verified**. Record what actually ran, if known. Call it a quota, billing, runner or policy block only if the provider identifies that reason. |
| A commit status is green but the deployment record is skipped or canceled | **No ready deployment from that attempt.** Link the deployment record and any reported reason. Check for a distinct READY deployment of the exact SHA before offering a preview. |
| A build is READY but the intended production domain still points elsewhere | Report the build as ready and promotion as unverified or incomplete. A preview URL, alias or successful build alone doesn't prove the requested public domain serves it. |

Report **passed / required** for this exact candidate (e.g. 4/6 passed, 1 failed, 1 not verified). Link the run, job or deployment behind each exception. Keep local test results and hosted checks distinct. A read-only review must not trigger a paid retry, change billing or ignore rules, redeploy, promote, or weaken a gate merely to turn the report green.

**2. Review the change.** Apply [the review checklist](code-reviewer.md) directly.

When independent review is authorized and available, dispatch a reviewer using the same brief and checklist.

**Placeholders:**
- `[DESCRIPTION]` - Brief summary of what you built
- `[PLAN_OR_REQUIREMENTS]` - What it should do
- `[BASE_SHA]` - Starting commit
- `[HEAD_SHA]` - Ending commit

**3. Act on feedback:**
- Fix Critical issues immediately
- Fix Important issues before proceeding
- Note Minor issues for later
- Push back if reviewer is wrong (with reasoning)

## Common Rationalizations

| Excuse | Reality |
|--------|---------|
| "The reviewer needs my whole session history to understand the change" | Hand it precisely crafted context, never your session's history. That keeps the reviewer on the work product, not your thought process. |

## Red Flags

**Never:**
- Skip review because "it's simple"
- Ignore Critical issues
- Proceed with unfixed Important issues
- Argue with valid technical feedback

**If reviewer wrong:**
- Push back with technical reasoning
- Show code/tests that prove it works
- Request clarification

See template at: [code-reviewer.md](code-reviewer.md)
