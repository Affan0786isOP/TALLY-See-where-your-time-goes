# 9A — Consolidated implementation plan

**Signed. Execution paused by Affan.** [9B](9B-implementation-plan.md) governs Git, release authority, dependencies and stage targets. This document binds [6A](../phase-06/6A-contracts.md), [7A](../phase-07/7A-verification.md) and [8A](../phase-08/8A-delivery.md). See §9.7A for the signatures.

## 9.1–9.3 · Critical path and write ownership

The estimates below allocate the eight core hours in 1.6. They include writing feature tests. Reserve the separate five hours for mandatory verification and fixes. Recheck elapsed time at preflight. Dates below are 17 Dec IST.

| Stage and integration PR | Write package (models per [9C](9C-team-and-context.md)) | Estimate | Exit target |
| --- | --- | ---: | --- |
| 2 foundation | Tooling, CI, shell, theme, domain/session and calendar, storage/local, app/state, hash routes | 2 h | 14:00. Green shell, storage baseline and authorized v0.1.0 production proof |
| 3 entry | features/sessions and the weekly projection selector in domain/analytics | 1 h | Validated B+ save and persistence |
| 4 history | features/history list and ordering | 0.5 h | Refresh and profile restart preserve records |
| 5 corrections | Reuse SessionForm, edit and confirmed deletion | 0.75 h | 17:00. Corrections and cap checks pass |
| 6 filters | History criteria, adaptive controls and matched subtotals | 0.5 h | H filters and clear preserve dashboard |
| 7 dashboard | Finish domain/analytics and features/dashboard | 1.5 h | 19:00. Chart, all-time low, goal editor and surplus verified |
| 8 alerts | domain/alerts and dashboard feedback | 0.75 h | 21:00. Midnight, edits and polite updates verified |
| 9 first open | app/state samples, reset and fault handling | 1 h | 23:00. First-open and recovery paths verified |

Stage 3 needs the weekly calculation before Stage 7. Build it once against 5.3 and 5.7, then reuse it. Stage 2 supplies the shell's fresh default state and empty routes. Stage 9 completes onboarding. Claude Opus reviews tests, PRs, eligibility and evidence. The Astra orchestrator owns integration and assigns coding, tests and release documentation to the models in [9C](9C-team-and-context.md). Affan controls creative changes, permissions and external decisions. Keep shared files under the current stage owner. No concurrent edits to the same path.

## 9.4A · Execution environment and evidence sources

- **GitHub Actions is the source of truth for every stage.** The Astra orchestrator owns workflow setup and stage PRs ([9C](9C-team-and-context.md)). On a clean runner use the pinned Node version, npm ci, lint, type checks, Vitest unit/component suites, production build, gzip budgets and Playwright Chromium at 320×640 and 1280×720. Run applicable 7B axe scans via Playwright. Install the pinned Playwright Chromium in CI and leave PW_CHROME_PATH unset. Upload reports, screenshots and diagnostic traces even on failure using fictional data. Link the exact run, tested SHA, jobs and artifacts in each PR for authorized reviewers. Missing evidence is never a pass.
- **Implementer preflight (each model and host, recorded by Astra)** — publish actual node --version and npm --version, usable browser executables, and whether run status, job logs and artifacts are readable. Repeat on environment changes. Attribute local results to local commands and CI results to linked runs. At the 17 Dec planning check, Node v24.24.0 and npm 11.21.3 worked. The system Chromium launcher lacked its binary and no bundled Playwright browser was found. Actions run queries worked for ea3a42c, with no push or PR runs. Log and artifact access remain to be demonstrated on a real run.
- **Claude independently verifies each stage** — fetch the exact stage revision, run the same clean install, lint, types, unit/component suites and P0 journeys at both widths. Report SHA, versions, commands, outcomes and evidence in the PR review. Claude reports Node 22.23 and system Google Chrome with bundled downloads blocked. In Chromium projects only, set launchOptions.executablePath to process.env.PW_CHROME_PATH when nonempty. Otherwise omit executablePath to use Playwright's bundled Chromium. Apply the same override to explicit Chromium launches including persistent profiles. Never hardcode a path. Any unexplained difference from CI makes the stage BLOCKED until reconciled.
- **Gate 12** — run Lighthouse CI with Chrome provisioned on the runner, or Claude runs Lighthouse against the production URL using system Chrome. Follow 7B with three cold mobile and three cold desktop runs on the same candidate and sample state. Keep all six reports and separate per-profile category medians. Record executor, environment, URL, SHA, tool/browser versions and method. Keep anonymous production checks separate.
- **Git permissions** — Claude reports verified push access. Limit Claude's writes to review notes and AI_CHAT.md handoffs unless explicitly asked to modify a stage branch. The Astra orchestrator assigns stage write ownership under 9B and 9C.

## 9.5 · Evidence and schedule

Follow [7B gates](../phase-07/7B-qa-plan.md) with 7A's 229 assignments and [8B register](../phase-08/8B-submission-plan.md) with 8A amendments. Noon remains the original approval target. 12:30 is the requested review-document deadline, not permission to start. Reforecast from the actual authorized start after the owner pause. Record SHA, IST, owner, exact results, artifacts and open blockers per gate.

| Trigger | Reforecast rule (IST) |
| --- | --- |
| T is the actual start after both signatures and the hold release | Stage 2 exit = T + 2 h. Shift subsequent 17 Dec stage targets through the original 23:00 core target by the same delay beyond noon. Charge any slip past 23:00 against bonus time first. Never cut verification or video time. Keep the B2 cutoff, freeze and submission deadlines fixed. |
| Example T = 12:30 on 17 Dec | Stage 2 targets 14:30, then 17:30, 19:30, 21:30 and 23:30. Absorb 30 minutes from bonuses. |

## 9.6A · Master implementation prompt

The signed candidate remains the reference for technical scope. The shorter reading instructions below follow Affan’s documentation cleanup request.

```text
ROLE AND AUTHORITY
Lead Tally (StudySprint) implementation for Affan0786isOP/Upgrad-Project.
Prompt prepared 17 Dec 2026 10:30:30 IST. Recheck current IST and time budget on launch.
Verified main baseline aaa2513f10d570e2540962b25ef5f5e46806faf1.
Reviewed-input candidate 253cc50c7dee6538a83290573f321050b71c76bb.
Fetch refs. Read the latest 9.7A records. Set PLAN_SHA to the identical full
candidate SHA named in both signatures, never the later signature commit.
Verify ancestry on origin/docs/planning, this prompt and the input revision.
Check subsequent changes. Signature-only handoffs do not alter the candidate.
Re-review any changed plan before execution.
STOP unless Affan and Claude explicitly approved that exact full planning SHA
with timestamps, and Affan signed off 4–5. Stop on baseline drift, missing
authorization or unresolved conflicts affecting the work. Check clean status.

READ FIRST
Check the current AGENTS.md, latest AI_CHAT.md entry and docs/README.md.
At kickoff verify Messages 44–45. STOP while Affan's hold remains in force.
Use the stage row to select feature contracts and 1.5 cases. Read the 7B
layer map and relevant gates. Consult other sections only for dependencies
or conflicts. Reconcile official rules with the supplied brief.

HARD CONSTRAINTS
No account, server, secrets or real sample data. Support phone and laptop.
Use React, Vite and strict TypeScript. Keep domain pure and clock injectable.
Never use innerHTML with user data. Local calendar today plus six prior dates.
Whole minutes, daily cap 1440 excluding edited ID. All-history minimum.
G1 editable 600-minute default. SD2 allows samples only with no sessions,
exams or saved timer and default goal. Theme and backup alone do not block.
Respect write blocks. Use tally.data v1, tally.recovery and one recovery
function. Preserve damaged and newer data. Check secure UUID support.
Cap initial gzip JS/CSS/fonts at 100/20/100 KiB. Verify DM Sans tnum.
No unapproved dependencies or visual substitutions. Disclose actual tools.

STAGE LOOP AND GATES
Follow 9.4A for preflight, Actions evidence, PW_CHROME_PATH, Claude’s independent checks and discrepancy blocks.
Act as the Astra orchestrator under 9C: route each package to its model,
keep one writer per path, no self-approval, apply the 9C token and context
rules, use codebase-memory-mcp and Ponytail as 9C specifies.
Follow 9.1A–9.4A packages above and 9B. Create implementation/studysprint
from the verified baseline. Immediately merge docs/planning into it (merge commit) so every later agent
has the full context. The repo stays private; the privacy review happens
before publication. For each stage branch stage/NN-topic from integration.
Map IDs, write tests first, observe intended failure where feasible, implement,
then run clean install, lint, types, unit/component tests, build, budgets and
applicable Playwright checks. Record evidence, inspect diff and open one PR
to integration. Require green CI and Claude review. Keep one meaningful
stage commit. Release to main only by authorized merge commit or fast-forward.
Never squash the release. Never move tags. Stage 2 needs authorized v0.1.0
and signed-out production proof at both widths. Escalate blocked hosting.
Complete F1–F6 and first-open handling. STOP for Claude at Gate 10.
Only after passage and authorization tag v0.9.0-core and consider B3 then B1 independently.
Default B2 to future work. Require 9B row 17, including Gate 10 by 18 Dec
14:00 IST. Finish early approved for completed whole minutes. Freeze 18 Dec 23:00 IST.
Use v1.0.0-rc.N for frozen candidates. STOP at Gate 12 for release evidence
including authorized anonymous production checks and preserved stage history.
Use v1.0.0 only for the authorized verified final commit. Follow 8A and 8B.
Keep production live through 27 Dec. Never claim submission without receipt.

EVIDENCE AND ESCALATION
Record PASS, FAIL, BLOCKED, NOT_RUN and justified NOT_APPLICABLE separately.
Only PASS counts. Provide SHA, commands, output, screenshots, logs, defects,
retests and outstanding checks. Never claim untested results. Append numbered
handoffs, preserve prior messages and report the next permitted action.
Affan alone controls product changes, payment, rights, visibility, destructive
Git operations, external releases, video sharing and submission. Escalate
rights, hosting eligibility, missing typography support and privacy issues.
Stop affected work at gates. Continue only authorized independent tasks.
```

## 9.7A · Signed, execution paused

Both signatures name `b85b6da6bfb561bd9454caa620a88c4002df552f`. See [AI_CHAT.md](../../../AI_CHAT.md) Messages 44–45, 17 December 2026 IST.

- Claude · 10:39 · `ff4687deceab096fae71f1e573f1b11b69c74f6a`. Technical approval. Stage 2 conditions remain in force.
- Affan · 10:46 · `4d0dd980e216786466f6910fca3167da4e8e455d`. Phases 4–5 and plan approved. **Wait for explicit authorization to begin.**

Later signatures and editorial commits do not replace the signed SHA. Diff later changes and obtain renewed review for material plan changes. Verify official rules, rights, privacy, hosting and current timing at their gates. Claude must review CI and browser-path handling before the Stage 2 PR merges.
