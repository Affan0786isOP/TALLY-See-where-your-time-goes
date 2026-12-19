# Focus · clean browser restart QA

Source baseline: sprint commit `8ca70f1e309dadd75a4d8be33690016d0a879162`. The six real timer, validator and Focus-store module blobs in the isolated checkout matched that commit. The patch adds only a standalone Chromium QA config and one test under `tests/qa/`. The default app was not mounted.

- Node 24.18.0, Headless Chromium 158.0.8127.0 on Linux, one worker. Two isolated repetitions passed (no failures, skips or flaky retries). Targeted lint, strict typecheck and patch applicability passed.
- Each run used a new disposable persistent Chromium profile and a loopback server with an independently assigned port. The first context closed completely; the second launch used the same on-disk profile and exact origin. Only fictional study and backup values were seeded.
- A 25-minute countdown had 5:00 active and 20:00 remaining before closing. At an injected epoch two minutes later, the restarted process read the same run and revision, projected 7:00 active and 18:00 remaining, and retained the elapsed-time review warning. These reads did not persist a transition.
- An explicit Pause ten injected seconds later produced revision 1, 7:10 active and 17:50 remaining. No completion was produced. Fictional study and backup bytes matched the initial values, with no study write or remove attempts after setup or after restart.

Reproduce from the tested source and patch with pinned Node:

```sh
PW_CHROME_PATH=/path/to/chromium node node_modules/@playwright/test/cli.js \
  test -c tests/qa/focus-run-restart.config.ts --workers=1 --repeat-each=2
```

This is B2-03-style clean-restart evidence for one pre-deadline Countdown in the isolated Focus store. It is not proof of crash or OS-sleep behavior, real-world elapsed-time accuracy, another engine or device, completion or durable pending reviews, or any production rollout. The timer never saved a History record.

The integrated checkout independently repeated both cases on Node 24.18.0, one worker. Its full local check passed all 809 tests, lint/types/build and budgets. Normal app JS/CSS matched the exact 541-pass candidate byte for byte. This suite is not included in the default app build or default browser discovery.
