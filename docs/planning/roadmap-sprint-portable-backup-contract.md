# Portable Focus reviews and full backups: review contract

**Design proposal only.** Private sprint checkpoint `0bb836f65fd4ac4d9fcc07f843d0ef4ceaf4be60` on `v1.3.0-roadmap-sprint`. This defines what a future read-only inspection may say about records. It does not choose a storage engine, publish a Focus wire schema, enable a normal-app export, or authorize a write, migration, Restore/Undo, or release. See the [roadmap](ROADMAP.md) and [sprint checkpoint](roadmap-sprint-checkpoint.md).

## 1. What travels

[Focus §§1.13–1.14](v1.3.0-focus-timer.md) approve durable local pending reviews and no automatic History credit. Focus §1.15 and F2 provide engineering constraints for stable draft identity and exact frozen batch values/UUIDs where already present; they do not approve or prove the storage encoding or S0 readiness. [Data protection §§1.2, 1.3b–d, 1.5 and 3](v1.4.0-data-protection.md) settle the complete backup scope, versioned outer framing, privacy, validation and exclusions. The nested type and its adapters still need review; the table is a semantic allowlist, not exact field names.

| Area | Portable, after whole-source verification | Not portable / required inspection |
| --- | --- | --- |
| Study records | Confirmed sessions with original IDs, dates, creation times and business fields; saved exams, weekly goal and theme. Keep distinct IDs even on otherwise identical sessions. | No transient editors, partial recovery view or cached/derived analytics. Validate the entire dataset and the 1,440-minute daily cap. |
| Focus preferences | Supported saved settings and presets, including approved settings needed to resume a selected routine. | No runtime clocks, running/paused timer state or tab-only Focus. Show a known excluded timer before Download; an unknown observation is not “no timer.” |
| Persisted pending reviews | Stable draft identity, exact persisted review inputs and round selections needed to reopen the review, including existing frozen session UUIDs, creation times and reviewed values when present under F2. | No unsaved edits, active run, retry/replay command or implied acknowledgement. Do not invent batch IDs. Pending reviews contribute nothing to History, totals, goals, streaks or reminders. A partial or changed batch match remains unresolved; never replay it automatically. |
| File and authority | Approved outer fields `format`, `formatVersion`, `appVersion`, `exportedAt`, `data`, `focus`; local filename with no personal text and readable-file privacy notice. | Keep source identity/revision evidence out of the portable payload. Exclude internal receipt/fence fields, recovery/Undo slots, pending-operation markers and reminder/last-backup bookkeeping. Inspect required operation/reset and version evidence **before** projecting, not by stripping flags from an ineligible source. |

Before Download, tell the student that anyone with the file can read subjects and topics, that JSON also includes settings, presets and pending reviews, and that active/paused or temporary/unsynced work is excluded and may still need attention on this device. An unknown timer observation is not “no timer.” This is the privacy notice substance from data protection §1.3c, not a choice of placement.

## 2. What counts as a settled source

Choose **exactly one** source for the whole preview and export:

1. **One atomically read, committed authoritative profile revision** covering Study, Focus and the eligibility evidence. The source contract must establish that the revision was settled. If a current-profile preview's revision changes, stop and preview again.
2. **One explicitly chosen immutable sealed snapshot** with its exact bytes/identity rechecked and all approved components validated together. Label it as the selected snapshot, not the latest live profile. Do not replace any of its components with fresh reads from another store. A snapshot missing required Focus evidence is not a full backup.

A supported authority may positively attest that a field or component is empty, including explicit verified empty Focus collections. Missing evidence is different: a failed read, unbound absence, unsupported data/version, unresolved operation, changed source, foreign profile or ambiguous state blocks a full backup. No partial JSON labeled as complete. CSV remains a separate session-only action. Two successful reads, matching generation IDs across independently mutable stores, a Web Lock or one Focus fixture transaction cannot establish this shared snapshot. This full-export rule is separate from §3's tightly labeled previous-data rescue with empty reviews and no backup-timestamp change; the rescue is not enabled here. Existing v1.2 clients do not honor the new fence; see the [profile rollout proposal](roadmap-sprint-profile-rollout.md).

## 3. Bounded acceptance for design review

Earlier fixture passes are evidence for their isolated claim, not passes for the corresponding production gate.

| Check | Required result | Evidence / open work |
| --- | --- | --- |
| Exact confirmed data | Stable IDs, order, UTF-8, optional values, exams, goal and theme survive whole-file validation. Duplicate IDs or invalid daily totals refuse the whole input. | [Fictional download](roadmap-sprint-json-backup-proof.md) and existing primary validators cover the primary slice; full nested validation is open. |
| Known empty versus unknown | Verified empty Focus is valid. Missing, unreadable, unsupported or unconfirmed Focus refuses, without defaulting it to empty. | Fictional empty/refusal passed; real nested schema and provider evidence are open. |
| Pending-review isolation | A durable review reopens once with its fields preserved and creates no History record or earned progress. Exact frozen IDs are not regenerated; partial matches cannot authorize replay. | [Pending Countdown fixture](roadmap-sprint-focus-pending-review.md) proves one pending run and no History write. Editable queue, multiple drafts and full contract checks are open. |
| Current authoritative source | Mixed revisions or another profile, including independent reads with equal generation IDs, refuse. An unsettled operation or changed preview never authorizes export. | Normal concurrent-writer and old-tab gates are open; no current authoritative source shown. |
| Selected sealed source | Use exactly the confirmed immutable snapshot. Refuse changed bytes, missing components or mixed live inputs. Never claim a current legacy read. | [Sealed copy fixture](roadmap-sprint-sealed-profile-copy.md) proves exact selected synthetic snapshot handling, not full backup contents or a profile rollout. |
| File safety | Validate supported nested versions and the approved byte limit, reject unknown formats, omit all operational/temporary fields, and request only a local download. | Framing and fictional Blob round-trip passed. Actual portable Focus schema, compatibility and exclusion review are open. |
| No release effect | Read-only inspection does not create or mutate study/review records, acknowledges no save, and invokes no writer, Restore, Undo, automatic import or cloud sync. | Normal app still does not mount these fixture features. End-to-end app authorization and release are separate. |

## 4. Decisions and stop

Affan has already approved pending-review behavior and which categories a full backup includes. Review exact nested representations, allowed ranges, the read authority and stale/refusal behavior with the engineering reviewer without doing more browser demos of existing fixtures. A later pure validator could test fictional files after that review; it cannot turn a plain envelope preflight into a live-source guarantee.

Affan's [backup summary placement](v1.4.0-data-protection.md) §2.2 is still open. Recommend A, inline under **Back up**, before any mounting decision. Actual profile handoff, a reduced or otherwise changed backup scope, or activation would require separate approval. Production nested validation, authoritative snapshot evidence and the real simultaneous-write/older-profile gates remain open. Until then, keep these paths unmounted and stop at this contract review.

## Schema-neutral inspection fixture

The pure `tests/fixtures/portableBackupInspection.ts` comparator receives two already-attested fictional observations. It compares a quoted current authoritative revision or explicitly selected immutable snapshot, checks known settled Study and Focus evidence, and returns only an inspection match or a reason to refuse. Independent reads always refuse, even with identical IDs. No raw parser, proof minting, authoritative provider, data projection, Blob, export capability or write method exists here. This is not evidence that the real profile offers any of the typed attestations.

Twenty-five focused cases passed under pinned Node 24.18.0 and npm 11.16.0; the full check passed 834 tests (including the 25 pure cases), with the production source and build byte-identical to the earlier app. It tests explicit verified-empty vs missing/partial/pending, binding to the chosen snapshot, and replacement or changed evidence. No browser automation is required for this pure comparator; the normal browser suite is unchanged.
