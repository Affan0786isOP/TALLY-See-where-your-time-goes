# v1.4 Data Protection Acceptance Case Map (DP-01–43)

Mapping of [v1.4.0 data protection cases](v1.4.0-data-protection.md#4-verification-and-t3-handoff) to current repository test paths and unresolved runtime proofs.

> [!IMPORTANT]
> **Status:** **NOT RUN** as end-to-end app acceptance cases. Listed test files provide partial unit, component, fixture, CSV, rescue, or authority-harness coverage only; they do not establish full DP-01–43 passes. Roadmap requirement counts in [ROADMAP-BACKUP.md](ROADMAP-BACKUP.md) and `scripts/check-roadmap.mjs` are unchanged.

| Case | Relevant test paths | Unresolved runtime proofs |
| --- | --- | --- |
| DP-01 | `src/domain/portableBackup.test.ts`, `tests/fixtures/portableBackupInspection.test.ts`, `tests/qa/json-backup.spec.ts`, `src/storage/profileBackup.test.ts`, `tests/e2e/profile-backup.spec.ts` | App-mounted JSON export with real Focus wire, clean-browser App restore, and field/Dashboard-total parity. |
| DP-02 | `src/features/dataProtection/RestorePreview.test.tsx`, `src/features/dataProtection/RestoreFileReview.test.tsx`, `tests/qa/restore-file-review.spec.ts` | App-mounted restore preview and cancel with live storage and recovery state unchanged. |
| DP-03 | `src/domain/backupEnvelope.test.ts`, `src/domain/backupPrimary.test.ts`, `src/storage/profileBackup.test.ts`, `tests/qa/restore-file-review.spec.ts` | App file-picker rejection UX and zero-write guarantee against live stores. |
| DP-04 | `src/domain/backupRestoreFreshness.test.ts`, `src/features/dataProtection/RestorePreview.test.tsx`, `src/features/dataProtection/RestoreFileReview.test.tsx`, `tests/qa/restore-file-review.spec.ts` | Live App two-tab edit between preview and restore confirmation. |
| DP-05 | — | Storage quota exhaustion during App restore staging/commit and post-reload recovery of prior records. |
| DP-06 | `src/domain/sessionCsv.test.ts`, `tests/e2e/dashboard-csv.spec.ts`, `tests/e2e/history-csv.spec.ts` | Spreadsheet import checks beyond the headless LibreOfficeDev Calc subset (Excel, Sheets, Numbers, physical devices). |
| DP-07 | `src/domain/backupUndo.test.ts` | Full App restore, immediate Undo execution, and post-reload record/total recovery. |
| DP-08 | `src/features/dataProtection/BackupSummary.test.tsx`, `src/storage/profileBackup.test.ts`, `tests/e2e/profile-backup.spec.ts` | App export/restore with real pending review and paused timer exclusion warning; uncredited review until confirmation. |
| DP-09 | `src/domain/sessionCsv.test.ts`, `src/features/history/HistoryCsv.test.tsx`, `tests/e2e/history-csv.spec.ts` | History "not a backup" link and physical-device download verification (48/12/0/clear scoped behavior covered in fixture/e2e). |
| DP-10 | `src/domain/backupRestoreFreshness.test.ts`, `tests/qa/restore-file-review.spec.ts` | Live App two-tab confirm race abort under S0 lock with zero writes. |
| DP-11 | — | 4,400-session fixture quota failure at undo-slot write and primary write; prior undo and original expiry preservation. |
| DP-12 | — | Crash/reload between primary commit and Focus write with `pendingImport` single-credit review resume. |
| DP-13 | `src/domain/backupUndo.test.ts` | App-mounted Undo after reload, edit-invalidation deletion, and 7-day expiry deletion. |
| DP-14 | `src/storage/profileResetProtocol.test.ts`, `tests/e2e/observed-reset.spec.ts`, `tests/e2e/profile-crash.spec.ts` | App-mounted `resetPending` across live `tally.undo.a`/`b`, `pendingImport`, `pendingUndo`, and Focus deletion interrupts. |
| DP-15 | `src/domain/backupEnvelope.test.ts`, `src/domain/portableBackup.test.ts`, `src/storage/profileBackup.test.ts`, `tests/qa/restore-file-review.spec.ts` | Older-schema migration path and live App file-picker zero-commit verification. |
| DP-16 | `src/domain/sessionCsv.test.ts`, `docs/planning/roadmap-sprint-libreoffice-csv.md` | Manual Excel, Google Sheets, Numbers, and GUI LibreOffice checks with recorded versions. |
| DP-17 | `src/storage/backupRescue.test.ts`, `src/storage/profileRescue.test.ts`, `src/features/dataProtection/ProfileRescue.test.tsx`, `tests/e2e/rescue-copies.spec.ts`, `tests/e2e/observed-backup-retry.spec.ts` | Physical-device rescue downloads and restore-context `tally.recovery` inspection. |
| DP-18 | `src/storage/focusWriterGate.test.ts`, `tests/qa/study-receipt-legacy.spec.ts` | Live stale v1.3 tab vs v1.4 restore writer fence, invalidation, and applied-marker preservation. |
| DP-19 | — | Two-tab reload/resume coordination across pre-Focus and post-Focus write boundaries. |
| DP-20 | `src/domain/backupReminder.test.ts` | Persisted last-backup timestamp, session baseline, snooze across reload, Settings toggle, and Dashboard inline card. |
| DP-21 | `src/domain/backupRestoreFreshness.test.ts`, `src/features/dataProtection/RestorePreview.test.tsx`, `tests/qa/restore-file-review.spec.ts` | Live App restore block when destination timer starts or pauses after preview. |
| DP-22 | `src/features/dataProtection/RestorePreview.test.tsx`, `src/storage/profileBackup.test.ts` | Live App Focus review rebind/deduplication and Undo recovery of displaced destination drafts. |
| DP-23 | `src/features/dataProtection/RestorePreview.test.tsx` | App-mounted "Back up this device first" -> BackupSummary -> return/cancel flow on populated profile. |
| DP-24 | `src/domain/backupSessions.test.ts`, `src/domain/portableBackup.test.ts`, `src/storage/profileBackup.test.ts`, `src/features/dataProtection/RestorePreview.test.tsx` | App-mounted restore rejection summary UI against real file input. |
| DP-25 | `src/domain/portableBackup.test.ts`, `src/features/dataProtection/BackupSummary.test.tsx`, `src/storage/profileBackup.test.ts`, `tests/qa/json-backup.spec.ts`, `tests/e2e/profile-backup.spec.ts` | App-mounted JSON backup exclusion of live undo slots, recovery copy, last-backup time, and pending/pointer metadata. |
| DP-26 | `src/domain/backupUndo.test.ts` | App Undo discard UI, clock-rollback snapshot deletion, and availability notices. |
| DP-27 | — | Interrupted `pendingUndo` recovery across primary, Focus, and slot-cleanup boundaries including across expiry. |
| DP-28 | `src/domain/backupUndo.test.ts` | App-level invalidation persistence across older-tab save, theme/Focus settings changes, edit-revert, and pointer cleanup crash. |
| DP-29 | — | Two-slot `tally.undo.a`/`b` failure isolation, original expiry retention, and orphan sweep on next load. |
| DP-30 | — | Blocking second restore on `pendingImport`/`pendingUndo` and guarded rollback after persistent quota failure. |
| DP-31 | `src/storage/profileResetProtocol.test.ts`, `tests/e2e/observed-reset.spec.ts` | App two-tab reset precedence over `pendingImport`/`pendingUndo` and failed slot-deletion retry. |
| DP-32 | `tests/e2e/rescue-copies.spec.ts`, `tests/e2e/partial-recovery-copy.spec.ts` | Restore-context `tally.recovery` retention, download, and removal against a clean primary. |
| DP-33 | — | Empty-device Undo primary removal, pre/post-removal interruption recovery, and usable retained Focus drafts. |
| DP-34 | `src/storage/focusWriterGate.test.ts`, `src/features/dataProtection/RestorePreview.test.tsx` | App-wide no-coordination disablement of Restore, Undo, and pending-write resume. |
| DP-35 | `src/domain/sessionCsv.test.ts`, `tests/e2e/dashboard-csv.spec.ts`, `tests/e2e/history-csv.spec.ts` | Physical-device download verification for BOM, CRLF, and filename fidelity. |
| DP-36 | — | `navigator.storage.persist()` call gating on first JSON backup start only and denial tolerance. |
| DP-37 | `tests/qa/tally-storage-race.spec.ts`, `tests/qa/unified-profile-authority.spec.ts` | Two-slot sweep lock contention, premature-release abort, and pre-pointer corruption recheck. |
| DP-38 | `tests/qa/study-receipt-browser.spec.ts` | Post-commit primary ambiguity matrix (previous, intended, unexpected, unreadable) for Restore and Undo slot cleanup. |
| DP-39 | `src/domain/backupUndo.test.ts` | Persistent invalidation marker survival across pointer-cleanup crash, identical-value restore, and internal Focus writes. |
| DP-40 | — | Rollback Focus quota exhaustion, persisted review survival, error-notice accuracy, and rescue/retry/reset paths. |
| DP-41 | — | Frozen baseline drift detection, conflicting same-ID draft handling, absent-primary rollback, and partial batch replay blocking. |
| DP-42 | — | Expired-slot retention during pending ops, "Download previous data as a backup" round-trip, and corrupt-slot refusal. |
| DP-43 | `src/domain/backupPrimary.test.ts`, `src/domain/portableBackup.test.ts`, `tests/qa/study-receipt-legacy.spec.ts` | Full v1.3 T3 matrix across import, active Undo, committed Undo, and reset; `minWriter: "1.4"` removal; v1.2 bypass blocking. |
