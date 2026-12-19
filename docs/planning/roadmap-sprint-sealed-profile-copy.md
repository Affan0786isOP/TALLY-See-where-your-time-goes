# Sealed snapshot copy · opt-in test

This tests a selected, immutable, fictional staged snapshot, **not a live copy of legacy localStorage**. Legacy apps do not join our write gate and can change live source data after any last read. One test-only IndexedDB transaction checks the exact previewed bytes/stamp and verified explicit-empty destination marker before a single destination-only write. Require a synthetic explicit COPY confirmation, wait for transaction completion, and verify readback in a fresh observer. Source staging is unchanged. Copy only the fixture’s allowed sessions, goal and theme. No auto-merge or actual profile activation.

`npx playwright test --config tests/qa/sealed-profile-copy.config.ts` passed **15/15**, five each in Chromium 158, Firefox 162 and WebKit 27.2. Preview/Cancel/wrong confirmation, exact new data and replay refusal, source bytes/revision drift, unknown/nonempty destination, and injected transaction abort passed. Even an abort after the queued target request succeeds leaves the original empty destination and no acknowledgement. Tests enforce no access to legacy storage keys. Whole TypeScript and lint passed.

Only QA files are added, no actual migration, import route, user files, legacy-live freshness guarantee, merge, silent switch, or production write. Continue from the [reviewed-profile recommendation](roadmap-sprint-profile-rollout.md) only after explicit product review and its remaining gates.

## Explicit retry after abort

In the existing fictional IndexedDB transaction fixture, an intentionally aborted request acknowledges nothing. A new tab sees unchanged source and a still-empty destination. Rerunning the preview starts no write-capable transaction. One fresh, explicit Copy confirmation makes exactly one committed copy at destination revision 1, with exact fictional session, goal and theme fields and the source unchanged. Reloading reads that result without another write. The full opt-in matrix passed **15/15** across Chromium, Firefox, and WebKit. It does not activate migration, test goal editing or simulate actual failing devices.
