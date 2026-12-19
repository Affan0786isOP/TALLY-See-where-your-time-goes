# Focus · pending Countdown review fixture (QA only)

Baseline: private sprint checkpoint `3a287ec37196fc35a71f6b337fcf2f2cdc90719f`. The existing restart spec and config, timer, run validator and imported modules in the isolated copy matched recorded Git blob hashes; no runtime file changed. The fixture creates a version-1 single-slot IndexedDB record in its own test-only database under a random loopback port, with either an active Countdown run or one pending review. No app, runtime Focus store, study/History adapter, route, or Save control is loaded. The fixture validates the replacement and requires both transaction completion and a checked read before acknowledging the review. The production schema and activation decisions remain open.

- Confirmed: a 25-minute synthetic countdown starting at 23:50 IST and reconciled eight minutes after its due time records exactly 25 minutes, dated at its deadline (00:15 IST on Dec 20, not at later observation), with recovered provenance and elapsed-time warning. It moves from active revision 0 to one pending review. After a full clean Chromium restart on the same disposable disk profile and origin, repeat reads and replay converge on it without put requests or extra records. There is no automatic History write or storage integration in the fixture; the two seeded study/backup strings were unchanged, and only the fixture database existed.
- Atomic abort: after a successful put request but before native transaction completion, a voluntary test-only abort leaves the prior active record byte-equivalent, no pending record, and no visible acknowledgement. A separate explicit retry uses the same normal expected run and revision and successfully persists exactly one pending review. It survives the same clean restart check.
- Verification: pinned Node 24.18.0, Linux Headless Chromium 158.0.8127.0, one worker; six tests passed across two runs of each new scenario plus two prior pre-deadline restart regressions. Focused ESLint, strict TypeScript and patch applicability passed. No actual profile, other engine, device, app release, unattended background/OS/crash, editable review, multiple queued runs, timer pause/stop variants, or study batch tested. Recovery uses injected timestamps and does not infer a verified away interval.

```sh
PW_CHROME_PATH=/path/to/chromium node node_modules/@playwright/test/cli.js \
  test -c tests/qa/focus-run-restart.config.ts --workers=1 --repeat-each=2
```

Integrated replay on the assembled branch: six Chromium cases passed in 4.2 seconds (one worker, two iterations), with the pinned Node 24.18.0 check at 809/809 and normal JS/CSS byte-identical to the previous 541-pass app. Only the opt-in QA fixture changed.
