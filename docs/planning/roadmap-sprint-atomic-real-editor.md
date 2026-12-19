# Atomic study authority through the real Add editor (QA only)

This is a test of the actual App editor through its existing guarded Add injection, using explicitly seeded fictional records in a separate IndexedDB namespace. It does not enable a normal App writer, copy legacy data, replace the app's storage adapter, or cover Edit, Delete, reset, Restore, Undo or Focus writes.

Two browser tabs open Add editors from the same stored revision. A test barrier aligns both genuine form submissions; it does not choose the outcome. Both edits would individually be valid. One transaction wins and reads back its exact receipt and committed snapshot before the editor reports success. The other is refused against its original stamp, keeps its raw draft in the open editor. Pressing Save again cannot silently advance that stamp. A fresh tab shows only the confirmed new session and the fictional baseline. Both legacy sentinel values and the default-write counter remain unchanged. The underlying IDB fixture covers other transaction behaviors independently; this test is about the Add editor path, not migration, cross-product safety or crash recovery.

Run: `npx playwright test --config tests/qa/real-editor-authority.config.ts --workers 1`. Uses pinned Node 24 in Chromium, Firefox and WebKit. A browser target close is separate from a storage assertion.
