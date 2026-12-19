# Tally roadmap sprint · 19 December 2026

Branch: `v1.3.0-roadmap-sprint`. Baseline: private `main` at `24e5a4f3eef8b551018aec0ab643b629047e5dfb` (v1.2.1). This is a review branch, not a release. Use this single branch for all commits; separate local working directories are not separate branches. No GitHub Actions checks, PR merge, production promotion, public visibility change, or IAIB submission. Competition requirements must remain testable on the existing baseline.

## Sequence and decisions

1. **Baseline and v1.3 Focus.** Read [the roadmap](ROADMAP.md) and [T3 handoff](v1.3.0-T3.md). Record the exact toolchain and run the existing checks locally. Run the S0 storage and cross-tab checks before Focus writes. Implement Pomodoro, Countdown, and Stopwatch with explicit review before any completed interval becomes a study record. Use the approved screens and acceptance IDs. Test recovery, reload, concurrent tabs, invalid input, both themes, keyboard and mobile. Run an independent review before labeling the slice ready.
2. **v1.4 Data Protection.** Follow the [approved safeguards](v1.4.0-data-protection.md). Design backup summary first; list actual record categories and counts, and state what will not move. Use fictional data. Implement local JSON export and CSV independently where possible; require preview, atomicity and durable undo evidence before wiring active restore. Do not sync or transfer live timers. Record browser fallback behavior instead of weakening guards. Verify failed and interrupted restores and preservation of prior data.
3. **v1.5–v1.9.** Treat proposed roadmap items as candidates. Scope and test one local, reversible student outcome at a time. Prioritize clear weekly comparisons and revision suggestions over predictions, and preserve independent study records and accessible defaults. Keep user-facing content non-commercial and SEO deferred. Document deferred work explicitly rather than calling the roadmap complete.
4. **v2.0.** Keep accounts, cloud sync, AI, collaboration, and third-party data movement exploratory; no implementation that connects a service, collects data, incurs cost, or publishes anything without separate approval.

## Continuous improvement loop

After each verified slice: inspect mobile and desktop entry points, record actionable findings with observations and priority, select the next small improvement, write its plan and tests, implement it, then record the exact SHA, commands, results, and remaining risks. Keep unresolved issues visible here or in the linked evidence log. Stop on Affan's instruction; never start a destructive or irreversible operation as part of an improvement pass.

## Evidence and assumptions at kickoff

- Confirmed: the sprint branch starts at v1.2.1 from main. Design approval is not proof of runtime correctness. No local run has been completed at this checkpoint.
- Requested: GPT-6.3 Astra subagents. Both launches were rejected by the account; no substitute has been used without Affan's answer. Branch preparation and baseline work can proceed.
- Dedicate one writer to storage. Parallel dev is limited to isolated pure modules, fixtures, tests, and review with no conflicting runtime edits.
- Protect the existing local-first app, offline records, and exact contest baseline. Record skipped cases as NOT RUN, not PASS.

## Current handoff

Affan approved available subagents after the requested Astra launches were unavailable. Local baseline and branch checks have since run. For current implementation, isolated proofs, test evidence and blockers, use the [checkpoint](roadmap-sprint-checkpoint.md) and [review](roadmap-sprint-review.md). The plan remains single-branch and does not authorize release or submission.

## Sprint closed

Affan stopped this sprint on 19 December 2026. The branch is for review only; no remaining item is queued for automatic implementation, merge, deployment, publication, or submission. The original steps above describe the historical plan, not a live queue. Start with the [checkpoint](roadmap-sprint-checkpoint.md) and [backlog](roadmap-sprint-improvements.md) if Affan asks to resume.
