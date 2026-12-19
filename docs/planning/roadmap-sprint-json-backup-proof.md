# Synthetic JSON backup download proof

Opt-in QA only. This rounds a fictional, positively verified snapshot through a concrete implementation of the browser's local download mechanism. It is not exposed on Dashboard, does not add a runtime exporter or a file picker, and cannot restore anything.

## Proven path

1. A separately built loopback fixture renders the existing Back up summary and its privacy/excluded-timer notice. The student-facing **Download** button is clicked through the browser. It requests one local JSON Blob download, using a deterministic local-time filename with no personal text. A repeated click cannot request a second Blob. The fixture says **Backup started**, not that a person kept the file.
2. The QA source is an in-memory fictional confirmed primary, with an explicitly observed known-empty **fictional** Focus value. The existing current-primary projector validates and copies only schema version 1 business data. The fixture excludes the paused timer, recovery/Undo data, previous backup timestamp, and unrelated nested fields. The independently constructed expected UTF-8 file matches byte-for-byte. It preserves order, UUIDs and timestamps, two otherwise identical rows with distinct IDs, Unicode and punctuation (including combining accents), an omitted optional topic, a past exam, the goal and the theme.
3. The test runner reopens only the downloaded bytes. The existing UTF-8/outer framing preflight returns a v1 **candidate**; the primary projector separately validates the primary payload and preserves all approved primary fields. This is not complete backup or restore validation. The metadata `appVersion` identifies the fixture's app package version, not a storage schema or a writer capability check.
4. Separate cases prove Cancel, unsupported or unversioned primary, absent or unverified Focus, pending or unconfirmed source, newer writer floor, and over-limit UTF-8 never request a Blob or show an export success status. The large input has fewer than 5,000,000 JavaScript code units but more than 5,000,000 UTF-8 bytes. The fixture only admits its explicit synthetic current writer and rejects the presence of any `minWriter`; it never strips a compatibility marker to make a source eligible.
5. Harness guards throw and count any attempted local/session storage, IndexedDB, CacheStorage or StorageManager access. The fixture attempts none. The browser allows only the exact loopback fixture GET and generated JS/CSS assets, blocks any other HTTP or WebSocket attempt observable in this path, and records no requests after Download. No upload, account, browser permissions, backup timestamp, reminder, or real profile is involved.

## Limits and policy

- [v1.4.0 backup planning](v1.4.0-data-protection.md) §§1.2, 1.3b–d, 1.5, 2.2, 3: an eventual full backup includes confirmed records plus supported Focus settings, presets and persisted pending reviews. Active/paused timers, temporary or unsynced work, and recovery/Undo copies are excluded. Unknown/pending live source and ownership must be handled by its own reviewed release gate.
- `src/domain/backupEnvelope.ts` validates byte/UTF-8/outer framing only. `src/domain/backupPrimary.ts` and `src/domain/backupSessions.ts` validate only current allowlisted primary fields. `src/features/dataProtection/BackupSummary.tsx` is a presentational component; `RestorePreview.tsx` remains read-only with replacement disabled.
- The test metadata `focus: { qaFixture: 'known-empty' }` is deliberately a **fixture-only sentinel**. It defines no interoperable Focus payload and must never be treated as real or offered for restore. A genuinely missing Focus observation does not become empty. There is no legacy translation, storage coordination/freshness claim, restore, Undo, reset, app activation or user-interface decision here.
- This does not establish zero egress globally, or make claims about browser/OS telemetry, extensions or remote hosting; only the observed fixture/application attempts in this local operation. It does not imply a hosted release or permission to distribute personal files.

## Verification

Node 24.24.0, Vite 8.4.4, Playwright 1.66.0. Eight browser tests passed with one worker: two each on Chromium 158.0.8127.0 desktop, Chromium 158.0.8127.0 at 320px (mobile emulation), Firefox 162.0 desktop and WebKit 27.2 desktop. Full TypeScript and scoped ESLint passed.

Build identities (SHA-256): fixture HTML `10986049c294ffb79aec9fe1b47016ec769bc71d6eeb005c854cb492b2193fd7`, JS `387862ed01aaf5af97bbb178c9dd95d3d38d9c8916cc128ecae11de190a2ad5e`, CSS `b7ea282a487604e834cb93182a647ddb02985f9d7de34adf35da2dacf3ded7a4`. These identify the isolated QA bundle, not the normal app build.

```sh
npx playwright install chromium firefox webkit
npx playwright test --config tests/qa/json-backup.config.ts
```

The config builds only the fixture under `test-results/`; the default app build and browser suite are unchanged. Override the loopback port with `TALLY_JSON_BACKUP_QA_PORT` if 4226 is in use.

Integration on the current sprint app with both large-text fixes: the same eight fixture cases passed again (12.1 seconds, one worker). The combined `npm run check` passed all 809 tests, lint/types/build and budgets. Normal app JS/CSS hashes remained identical to the 531-pass revision. This independently verifies that the opt-in fixture is not in the normal build.
