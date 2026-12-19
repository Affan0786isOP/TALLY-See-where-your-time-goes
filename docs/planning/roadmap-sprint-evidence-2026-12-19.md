# Roadmap sprint · decisions and evidence

## 10:14–10:18 IST · Scope and first implementation

- Affan approved using available subagents after both requested GPT-6.3 Astra launches were rejected. Three separate workstreams started: Focus storage and integration, independent verification, and pure CSV; a separate pure timer engine can proceed without changing browser storage. All remote changes stay on the one sprint branch.
- Keep all existing write paths in the Focus safety review, including hydration repair, theme/goal changes, recovery and reset, not just session saves. Synthetic baseline cases independently confirmed that v1.2.1 does not understand proposed future writer markers. This is not real data loss. A shipped v1.3 guard cannot retrofit a previously open v1.2 tab.
- Data Protection §2.2 sprint decision: inline Back up summary (option A). Show known session/exam counts, pending reviews, and separate timer exclusions; use Unavailable for an unreadable inventory. Record the time a download was started, not that a file was saved. CSV does not mark a backup as started. This is a delegated sprint choice, not direct design sign-off by Affan.
- Implemented pure CSV generation with UTF-8 BOM, quoted text and the contract’s safety prefix; the caller must supply confirmed rows in display order. The helper does not touch storage, read pending reviews, start downloads, or substitute full data for an empty filtered view. No UI or restore patch.

## Verification

- Base: v1.2.1 `24e5a4f3eef8b551018aec0ab643b629047e5dfb`, with runtime and test inputs reconstructed from verified GitHub blobs. Node 24.24.0. Exact lockfile install with a writable npm cache.
- On the CSV candidate, `npm run check` passed lint, type checks, **520 unit/component tests in 30 files**, production build, JS/CSS/font budgets, 229 QA IDs, and font verification. Separately, the 11 CSV tests passed in Asia/Kolkata and America/Los_Angeles; an independent strict CSV parser verified the emitted example bytes.
- NOT RUN for this slice: full browser suite, physical phone, real spreadsheet imports, downloadable UI and any storage/restore changes. The checks above do not establish Focus safety or production behavior.

## Next steps

1. Execute the cross-tab S0 trial and writer-guard tests, including staged reset with no primary data. Keep per-engine results and blockers.
2. Validate the standalone timer engine and integrate only after S0 and the relevant user-facing cases pass.
3. Build the backup summary with confirmed counts and unavailable states; defer any live restore mutations until existing data preservation is independently verified.
