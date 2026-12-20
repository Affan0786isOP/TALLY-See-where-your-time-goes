# Development handoff

Branch `v1.4.0-roadmap-completion` starts at 2eddf9d1226b8f2977ae164646bff69058dd2312. Profile export was pushed at 6e5e31de594874517015b81fbb7bb455d82af54b. Resolve the latest tip with `git ls-remote origin refs/heads/v1.4.0-roadmap-completion` and compare with `git rev-parse HEAD`. Leave unrelated debug.log and docs/stage-notes alone.

## Parallel work

The verified reminder commit is cc1fccf881f7af09c9f1a5f744b49a273b0439cb. See ROADMAP-QUEUE.md. Verify Restore and Undo across crashes and engines before activation. X-01 through X-07 passed exploration review. Integrate planning, personalization and progress only through the profile transaction and portable format. Keep the separate coach branch untouched.

## Integration update

Pushed Restore at 8ae11edb8071a17fc7d29b3c5a925b226af0b431, Help at 9eceeab4e9708c70069f4f73c5f3d866e1a9e109 and feature modules at e1aa2b04c67b4cb875186cc0478ab7fd8994cd67. Study tools now consume a verified profile snapshot. Plans, progress choices and preferences participate in one transaction, backup, restore, reset and Undo. The original profile remains separate. Follow ROADMAP-FEATURES for remaining verification. Next verify saved Pomodoro choices, timing estimates and quick settings. Recheck older profile writers, stale review provenance, Undo housekeeping outside Dashboard, and conflicting frozen reviews before release. Never treat profile-only coverage as protection for original tabs.

## Current work

Dashboard offers Local profiles. Keep adoption explicit. The active pointer selects one isolated IndexedDB profile. Original profile writes still use the legacy adapter. A failed profile verification must never reroute a write. Profile creation is limited to a supported original record with no unresolved recovery or timer. Returning to the original does not merge divergent records.

1. Run node scripts/check-roadmap.mjs and inspect ROADMAP-VERIFY for failing or pending checks. Use VITEST_MAX_WORKERS=3 on this host. Run Playwright configurations sequentially with one worker. The legacy archive is in the Windows temp directory under tally-legacy-24e5a4f-isolation/dist.
2. Complete the remaining storage gates, including non-Chromium interruption, repair and rollback. Retain both themes and the WebKit crash regression. Use only fictional data.
3. Focus runs in selected profiles. Keep the separate candidate store out of normal boot. Keep draft persists incomplete edits explicitly. Check Dashboard fullscreen launch, temporary consent across engines, sound fallback, restart and fullscreen interactions, mobile layout and the remaining B2, FT, V3 and S0-S9 gates. Retest the real route across all three engines.
4. Continue the backup, feature, quality and exploration tables in order. No release, merge, deployment, site-wide clear or competition action is authorized.

The source SHA for each increment is recorded in the next ledger update to avoid self-reference. Package and lockfile stay at 1.3.0 until release preparation.

### Focus credit and Undo expiry

Last verified Pomodoro push ecb168f50cbf693e8fa07c2f621738130145c5f4. See VERIFY for review linkage and expiry evidence. Continue Focus acceptance reruns, cross-engine restore checks and current S0 verification. Unlinked historic sessions cannot be attributed to runs without matching evidence.

### Focus and reporting checkpoint

Storage push 09ecebfa1e40efb93400a1dd2f6476de65f68d38 and reports push baf685baa4643e83df0113ce44143e031e980090 verified. Continue V17 formats, then run npm run check and the QA matrix with one browser worker. Review FT-15 under Firefox and WebKit, especially restart persistence. S0 and manual device gates remain open. GPT workers returned workspace credit errors on the V17 batch. Sonnet received the three independent assignments.

### Progress and privacy

Last verified remote before this increment was 09089537b9739056540f0b8376aedd4c497b3070. V18-001 through 007 passed selected-profile review. GPT workers resumed. Check offline CSV, enlarged text, interaction timings and current S0 evidence next. The original profile still has legacy storage limits. Use the latest VERIFY entries over earlier checkpoint instructions.

### Legacy reset guard

Remote verified at 94e57ab471f91a78e2e3227b979758b73385627e. Guard both Focus storage locations. Next, isolate pending candidates until post-write checks pass. Previously created unmarked profiles have no provenance proof. Continue Q-020 and Q-022 evidence, then resume the S0 and migration gates.

### Candidate gallery

Verified remote app 799405ceff15e98497185405d947f0698ba757d7. New copies are isolated until verification. A diverged source still prevents retry and leaves the candidate intact. Q-020 images refer to this build. Profile dense History, address long frames without losing browser Find, and retain the S0 gate.

### Focus timing and controls

Last verified push before this increment cee2549d4eab2aa29bcf3ef5c64964ba5570e1cf. See VERIFY for the targeted Focus results and limitations. Recheck AF-08 through paused and waiting phases, measure dense History and repeat the integrated suite. Keep experimental lock paths disabled.

Verified remote 97c782fbdcbef8c51c5e0eaf2d0cfcf06231055e. DP-24/36 browser checks passed on three engines. Next work covers DP-11 capacity and rollback faults, then DP-18 writer compatibility. Keep the original profile separate. Release gates remain open.

At af30ff6d9b0dfd4f7cba7b679bc6cfeca2b7fa00 capacity tests passed. DP-18 protects the selected Undo row. Test actual older deployments separately. Next verify Undo write faults, navigation parity with main cad5b59 and appearance controls.

Parent 515cf9606b89b32fcc82bffd9f5f048e029eab7f. V17-001 through V17-003 verified for selected profiles. Next finish local-midnight and matching exam regression evidence and V17-004 reminders. Navigation follows cad5b59 while release metadata stays unchanged.

Parent ee8c1f4b7c2401c55d2b41557f2cb5ce094ff476. V15-002 and V16-002 verified on three engines. Undo after importing an older pending review restored History exactly once. Continue V17-004 reminders, F-004 launch destinations and F-009 selection.

V17-004 complete on parent ec641a40f62192f4e188db76e6fecd0c5e79b96c. Continue with reset fault injection, Focus destination and subject keyboard cases. Original profile and release gates remain open.

Parent 0bb76ed3651e0e437b18ca730668f49baa9a24fd. F-004 and F-009 verified on three engines. Next finish F-013 keyboard returns, F-014 and F-015 audio and permission cases and F-006/007 confirmation abort.

Parent cb6a94ad254428cd6408104a1a60335ab074d7f5. Verified fullscreen, mini permission boundaries and sound fallback. Cross-browser rounding and temporary mode checks in progress. Dirty reviews and explicit draft persistence remain under test.

## Competition-first handoff

Branch v1.4.0-roadmap-completion. Competition app and tests pushed and verified at 9cb6961de4b01e3543d723061b33cdbe2b43f0d4. See [competition checklist](COMPETITION.md) and [walkthrough](../submission/competition-demo.md). All 15 repository delivery items verified. Original ledger 61/118, with 12 explicitly deferred. Run node scripts/check-roadmap.mjs to reproduce both counts. Later documentation commits do not change the tested application.

Use fictional data in a fresh browser. Demo F1-F6 in the original profile, then review and select a separate local copy for bonuses. Profiles do not sync. Use one editing tab for the original. Browser tests cover emulated phone widths. No physical-device, live-site, recorded-video, submission or production release claim. The brief's deadline has passed. No further product expansion is planned under this scope.
