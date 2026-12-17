# 9B — Consolidated implementation planning

[9A](9A-implementation.md) holds the current execution prompt and sign-off record. Use the following policies after Affan lifts the hold.

## 9.1B — Dependencies

Rows are delivery order. Prerequisites describe technical dependencies and gates. Keep domain code independent of React and storage. Derive analytics from source records. Removing any bonus must leave the core intact.

| Row | Deliverable | Prerequisite |
|---|---|---|
| 1 | Consolidated approval | 4, 5, all A reconciliations and 9.7A |
| 2 | Application foundation | Approval and clean baseline |
| 3 | Domain models and validation | Foundation |
| 4 | Local calendar helpers | Domain contracts |
| 5 | Storage and recovery | Validated domain records |
| 6 | Application state | Domain and storage |
| 7 | F1 entry | State, date and input validation |
| 8 | F2 history | Saved records and storage |
| 9 | F3 corrections | History and mutation validation |
| 10 | F4 filters | History and handling edited records |
| 11 | F5 dashboard | State, calendar helpers and selectors |
| 12 | F6 alerts | Current analytics and calendar helpers |
| 13 | First visit, samples, reset | F1–F6 integrated |
| 14 | Gate 10 | All mandatory implementation and evidence |
| 15 | B3 streak | Gate 10 and local calendar helpers |
| 16 | B1 exams | Gate 10 and local calendar helpers, independent of B3 |
| 17 | B2 timer | Gate 10 passed by 18 Dec 14:00 IST, B3 and B1 complete and tested, enough time to test before freeze |
| 18 | Gate 12 | Frozen candidate, production verification and release evidence |
| 19 | Submission | Gate 12, three verified links and owner action |

Priority B3 → B1 → B2. If B3 is blocked, proceed with B1. This does not relax B2 eligibility. No bonus implementation before Gate 10.

## 9.2B — Milestones

Targets in IST, December 2026. [1.6](../phase-01/1.6-final-scope.md) controls stages and the original 36-hour effort budget. Recalculate remaining effort from actual progress at preflight. Intermediate checkpoints are estimates.

| Stage | Target | Entry | Exit |
|---|---|---|---|
| 1 | 17 Dec 12:00 | All design and logic inputs available | Consolidated plan signed by Affan and Claude |
| 2 | 17 Dec 14:00 | Authorization, baseline and hosting clearance | Green foundation, v0.1.0 production proof per 9.4B |
| 3–5 | 17 Dec 17:00 | Validated state and persistence | Entry, history, restart and correction cases pass in order |
| 6–7 | 17 Dec 19:00 | Working record lifecycle | Filters isolated, goals and analytics verified |
| 8 | 17 Dec 21:00 | Analytics available | Both alert lifecycles verified |
| 9 | 17 Dec 23:00 | F1–F6 integrated | Fresh state, samples and reset verified |
| 10 | 18 Dec 14:00 | Mandatory candidate | Gate 10 evidence accepted and time recorded |
| 11 | 18 Dec 19:00 target | Gate 10 passed | Prioritize B3 and B1, evaluate B2 against row 17 |
| 11 recording | 18 Dec 19:00–21:00 | Stable Gate 10 build | Affan records full narrated draft independently of bonus work |
| Freeze | 18 Dec 23:00 | Reviewed work | Remove incomplete extras and lock scope |
| 12 | 19 Dec 12:00 | Frozen candidate | Authorized release and Gate 12 closed |
| 13 | 19 Dec 15:00 / 19:00 / 21:00 | Gate 12 passed | Repo and README, accessible video, then confirmed submission |

Protect three hours of contingency, mandatory verification and recording. When late, defer optional work. After freeze allow blocker fixes, regression, necessary bonus removal and submission work only. Recheck affected evidence. Official deadline 19 Dec 23:59 IST.

## 9.3B — Responsibilities and handoff

- Affan decides 4–5, rights, visibility, hosting eligibility and release authority. Affan narrates and owns final submission.
- Claude owns technical review, acceptance evidence, defect decisions and verification of the eligibility rules. Both sign 9.7A.
- The model team in [9C](9C-team-and-context.md) implements approved behaviour, writes and runs tests, assembles documentation and reports measured outcomes. Use AutoForge routing and applicable UIForge, AnimForge, QualityForge and DemoForge guidance. Record actual usage.
- Where authorized, delegate independent packages with a baseline SHA, one write owner per area, shared contracts, assigned IDs and required evidence. Keep coupled edits together. Potential packages: domain, persistence, UI, integration, QA, documentation and release. Review and rerun after integration.
- Append numbered AI_CHAT.md handoffs with branch, inspected SHA, decision owner, changes, actual commands, evidence, unresolved issues and next safe action. Preserve earlier messages. Update roadmap and restart guide when status changes.
- Never delegate without Affan's authority: changes to branding or product behaviour, Phase 4/5 decisions, paid services, rights grants, visibility changes, external video sharing, submission, destructive Git operations, history rewrites or production changes beyond approved scope.

## 9.4B — Git and deployment

1. After 9.7A verify main, docs/planning and approved baseline SHAs. Create implementation/studysprint from the agreed baseline. Never commit directly to main during development.
2. At the start of Stage 2, merge docs/planning into implementation/studysprint with a merge commit, so every agent on the build branch has the full plan, AGENTS.md and AI_CHAT.md. The repo stays private during development. Affan approved eventual publication of this planning history after the [8B privacy checks](../phase-08/8B-submission-plan.md), which run before the repo goes public. Do not expose private identifiers or rewrite history.
3. Branch stage/NN-topic from integration. One PR per stage, separate PRs for each bonus. Record verification-only stages in evidence PRs where material changes exist. Include scope, approved references, test IDs, commands, results, remaining risks and rollback. Require green applicable CI and Claude review before merging. Squash stage PRs into one meaningful integration commit each, e.g. feat(f1): validate study sessions, test(storage): verify recovery. Keep a stage-to-SHA register.
4. **Every release PR from implementation/studysprint to main must use a merge commit or a history-preserving fast-forward. Never squash the release PR.** Reconcile divergence without losing stage commits. Check each integrated stage SHA is an ancestor of main and inspect the graph. Keep release history readable to judges.
5. End Stage 2 on 17 Dec: after release authorization, green CI, a functional shell, hash destinations, storage baseline and hosting clearance, release v0.1.0 to main. On the real Vercel production domain test signed-out access at 320×640 and 1280×720, reload the History hash, confirm the shell returns and verify required assets load. Record URL, SHA, date, network and console evidence. A protected preview is insufficient. If blocked, record and escalate immediately, use only authorized fallbacks. Repeat full anonymous UX-01 on the final build.
6. For final release run pre-production checks, obtain release authority, merge to main, verify deployed SHA and complete production checks. Send final documentation changes through reviewed PRs and recheck any redeployment. No submission with stale evidence.

| Tag | Meaning |
|---|---|
| v0.1.0 | Stable foundation release on main |
| v0.9.0-core | Gate 10 passing integration SHA |
| v1.0.0-rc.N | Frozen candidate, N starts at 1 and increments for replacements |
| v1.0.0 | Verified final submission commit on main |

Never move released tags. CI from Stage 2 covers clean install, lint, typecheck, tests, build, bundle budgets and applicable browser checks. Expand coverage according to 7B. No merge on failing CI.

## 9.5B — Gate references

- 9.7A unlocks implementation. [7B Gate 10](../phase-07/7B-qa-plan.md#gate-10) unlocks eligible bonuses. [7B Gate 12](../phase-07/7B-qa-plan.md#gate-12) closes only after production evidence. [8B](../phase-08/8B-submission-plan.md) governs submission confirmation.
- Record gate, SHA, reviewer, IST timestamp, evidence, exclusions, outstanding defects, outcome and next permitted action. Reopen affected checks on regression. A green build alone cannot close a gate.
- Record last known-good SHA, deployment, config and schema compatibility before releases. Never overwrite newer stored data during rollback. If incompatible, preserve data read-only and escalate. Verify the restored deployment.

## 9.6–9.7 · Execution and approval

Use [9A §§9.6–9.7](9A-implementation.md) only. The superseded skeleton and preliminary checklist remain in Git history.
