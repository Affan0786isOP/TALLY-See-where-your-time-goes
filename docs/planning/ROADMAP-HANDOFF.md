# Development handoff

Branch `v1.4.0-roadmap-completion` starts at 2eddf9d1226b8f2977ae164646bff69058dd2312. The selected profile UI was pushed at ddb8964e51ac7e0b66fac1acd152dab9576fe1ff. Resolve the latest tip with `git ls-remote origin refs/heads/v1.4.0-roadmap-completion` and compare with `git rev-parse HEAD`. Leave unrelated debug.log and docs/stage-notes alone.

## Current work

Dashboard offers Local profiles. Keep adoption explicit. The active pointer selects one isolated IndexedDB profile. Original profile writes still use the legacy adapter. A failed profile verification must never reroute a write. Profile creation is limited to a supported original record with no unresolved recovery or timer. Returning to the original does not merge divergent records.

1. Run node scripts/check-roadmap.mjs and inspect ROADMAP-VERIFY for failing or pending checks. Use VITEST_MAX_WORKERS=3 on this host. Run Playwright configurations sequentially with one worker. The legacy archive is in the Windows temp directory under tally-legacy-24e5a4f-isolation/dist.
2. Complete the remaining storage gates, including full browser interruption, repair and rollback. Retain both themes and the WebKit crash regression. Use only fictional data.
3. Bind Focus to the selected profile through the transaction API. Never mount the separate Focus store as a second authority. Complete the review ledger, frozen confirmation, designs and acceptance cases before enabling navigation.
4. Continue the backup, feature, quality and exploration tables in order. No release, merge, deployment, site-wide clear or competition action is authorized.

The source SHA for each increment is recorded in the next ledger update to avoid self-reference. Package and lockfile stay at 1.3.0 until release preparation.
