# Atomic study authority through real Edit/Delete exam (QA only)

The optional Study Tools authority accepts an explicit edit of a validated exam with stable identity, or delete of one precisely identified previous exam. App scopes the mutation to the opened dialog and candidate port, verifies the exact committed exam list, and does not issue a second default write. The ordinary wizard still uses the existing synchronous path. The opt-in test fixture freezes the authority stamp and its exam row before opening each real dialog, and does not retry an unknown write automatically.

Three tabs in a separate synthetic IndexedDB profile hold an edit, hold a delete confirmation and commit a version change to the same exam ID. The other two commands are refused against their original stamp: the edit retains name, subject and date; the delete does not remove the replacement. A fresh tab observes the replacement and can intentionally delete that version. The fixture proves receipt presence and revisions for both committed changes and receipt absence for both stale commands. Study sessions, goal, theme, default write counters and the legacy sentinel keys are unchanged.

Run `npx playwright test --config tests/qa/exam-change-authority.config.ts --workers 1`. This is not a normal-entry writer, full profile migration, cross-product reset, Restore, Undo, or physical-device verification.
