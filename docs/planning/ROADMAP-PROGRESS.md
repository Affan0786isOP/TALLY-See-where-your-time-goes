# Roadmap completion ledger

Baseline credit was 12/118 (10.2%). Selected profile integration, backup persistence, reviewed exploration proposals in-app guidance and optional private progress bring this to 61/118 (51.7%) including the DP case mapping and capacity projection. Guarded writer credit applies to the explicitly selected profile. The original workspace remains separate and lacks transaction protection. IA-02 includes Chromium desktop restart F2-05, F2-07 and F3-11. Recheck all completed rows after integration.

Run `node scripts/check-roadmap.mjs` to count the five requirement tables and detect duplicate IDs, missing fields and unknown statuses.

[Parallel work queue](ROADMAP-QUEUE.md) and [v2 feasibility proposals](ROADMAP-EXPLORATION.md) track implementation dependencies and exploration separately. X-01 through X-07 passed independent review as exploration deliverables only. No implementation or service was authorized.

Each row counts once. Only COMPLETE earns credit. Partial integration, candidate-only evidence and open exploration earn zero. Keep acceptance case IDs in the linked plans as mandatory subchecks. Recalculate after each verified increment. Original scope lives in [ROADMAP](ROADMAP.md).

[Data protection](ROADMAP-BACKUP.md) · [v1.5 through v1.8](ROADMAP-FEATURES.md) · [Quality](ROADMAP-QUALITY.md) · [Focus](ROADMAP-FOCUS.md) · [Verification](ROADMAP-VERIFY.md) · [Decisions](ROADMAP-DECISIONS.md) · [Handoff](ROADMAP-HANDOFF.md)

| ID | Status | Requirement | Dependencies | Acceptance | Verification |
|---|---|---|---|---|---|
| IA-01 | COMPLETE | Add | baseline | Reject invalid dates, minutes, confidence and blanks, persist valid data | core-gate and SessionEntry |
| IA-02 | COMPLETE | History | IA-01 | Newest first after refresh and reopen | core-gate and restart |
| IA-03 | COMPLETE | Edit and delete | IA-02 | Recompute totals and alerts immediately | edit and core-gate |
| IA-04 | COMPLETE | Filters | IA-02 | Combine date and subject without changing totals | history and core-gate |
| IA-05 | COMPLETE | Goal and charts | IA-01 | Show rolling seven-day hours, subjects, weakest rating and weekly progress | dashboard and core-gate |
| IA-06 | COMPLETE | Alerts | IA-05 | Recompute inactivity and remaining time after changes | reminder-integration and core-gate |
| S-01 | PARTIAL | Profile discovery | baseline | Absent reads and refused writes leave no database, reject unknown layouts | Study authority and explicit copy inventory checks passed in three engines. Normal routing now uses explicit selection. |
| S-02 | PARTIAL | Shared authority | S-01 | Study, Focus and recovery use one validated transaction, identity, revision and epoch | profile-database runs a real two-tab Add and timer race across three engines. Study routing active. Focus UI and repair remain open. |
| S-03 | COMPLETE | Receipts | S-02 | Require completion, original token and exact postcondition before acknowledging uncertain writes | Study candidate compares the full expected projection and receipt chain. profile-receipts covers dropped acknowledgement and mismatched token or timer. profile-temporary covers peer changes during retry. profileReceiptWindow.test.ts verifies eviction, JSON reload and stale replay after reset. |
| S-04 | COMPLETE | Guarded Add | S-03 | Check day capacity and collisions inside transaction | real-editor-authority and profile-switch in the running app |
| S-05 | COMPLETE | Edit and delete | S-03 | Compare original row and reject stale commands | change-editor-authority and profile-switch in the running app |
| S-06 | COMPLETE | Goal | S-03 | Compare previous value before changing target | goal-editor-authority and profile-switch in the running app |
| S-07 | COMPLETE | Theme | S-03 | Public and app changes preserve concurrent records | theme-authority and profile-switch in the running app |
| S-08 | COMPLETE | Exams | S-03 | Guard add, edit and delete against stale snapshots | exam-editor-authority and exam-change-authority and profile-switch in the running app |
| S-09 | PARTIAL | Dirty drafts | S-04 through S-08 | Preserve typed fields and focus on refusal or cross-tab change | concurrent editor journeys |
| S-10 | PARTIAL | Recovery and repair | S-02 | Retain rescue copies and block unsupported states | profile-recovery and profileRescue verify identity-bound text preservation including repeated receipt stamps. Repair remains open. |
| S-11 | PARTIAL | Reset | S-02 | Count all affected records, recheck and invalidate prior epoch atomically | profile-crash covers both commit boundaries. profile-database rejects older epochs. profile-focus exercises timer completion during confirmation. Revisit scope with Restore Undo and rescue. |
| S-12 | DEFERRED-COMPETITION | Sealed migration | S-02 | Preview exact source and empty target, opt in, revalidate, verify durable copy, retain original | copyCandidate.ts isolates unfinished rows. profile-pending-copy.spec.ts verifies explicit retry, refusal on divergence and blocked direct startup. Legacy unmarked provenance remains unknown. Previous status PARTIAL. |
| S-13 | PARTIAL | Legacy isolation | S-12 | Old Add, repair and Clear cannot modify adopted profile | Fixed v1.2.1 tab and reopened app passed in three engines. Chromium also passed with a debugger-suspended writer. OS suspension remains open. |
| S-14 | DEFERRED-COMPETITION | Rollback | S-12 | Explicit transfer preserves both profiles and discloses divergence | revert after later legacy edits Previous status PARTIAL. |
| S-15 | DEFERRED-COMPETITION | Concurrent writers | S-03 | No acknowledged write disappears across supported engines | Chromium, Firefox and WebKit simultaneous actions Previous status PARTIAL. |
| S-16 | DEFERRED-COMPETITION | Crash and quota safety | S-03 | Never replay on ambiguous storage failure | profile-database, profile-crash and restart. Full Chromium termination during reset passed at both commit boundaries. Other engines have transaction fault evidence only. Previous status PARTIAL. |
| S-17 | COMPLETE | Sample data | S-02 | Insert all sample records once into an eligible profile | race sample and manual Add and profile-sample in the running app |
| X-01 | COMPLETE | Optional accounts | local profile | Document identity separation, consent and deletion | review data flows and costs |
| X-02 | COMPLETE | Encrypted sync | X-01 | Specify key recovery, conflicts and device revocation | review offline and loss scenarios |
| X-03 | COMPLETE | Calendar | consent | Compare file and scoped integrations | review timezone and duplicate handling |
| X-04 | COMPLETE | Native clients | profile format | Compare packaging, device storage and platform costs | review capability matrix |
| X-05 | COMPLETE | AI planning | consent | Assess offline alternatives and data minimization | review errors and operating costs |
| X-06 | COMPLETE | Collaboration | X-01, X-02, moderation | Document permission boundaries and revocation | review abuse and privacy cases |
| X-07 | COMPLETE | Architecture and cost | X-01 through X-06 | Map dependencies, consent and variable cost drivers | decision review without provisioning |

See [competition delivery](COMPETITION.md) for the separate 15-item checklist. DEFERRED-COMPETITION rows stay in the original denominator and receive no completion credit.
