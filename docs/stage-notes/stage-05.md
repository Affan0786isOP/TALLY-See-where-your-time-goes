# Stage 05 — Edit and delete

Affan requested ongoing local work with no PRs. Local branch stage/05-corrections from 7507097. No pushes, watches, PRs, merges, deployment or publication. Stage 4 review runs on its own local archive.

Read Stage 5 in docs/README.md, 4.4 A, 5.2 capacity, 5.3 replacement, 2.5 dirty rules and applicable 1.5 and 7B rows. Tests first. Ponytail 5.3.3 rules at ~/.claude/plugins/cache/ponytail/ponytail/5.3.3/AGENTS.md.

| Owner | Paths |
| --- | --- |
| Sonnet | src/app, src/features, src/ui, src/styles, tests/e2e except restart.spec.ts. Reuse B+ for edits. More actions and one confirmation for deletion, daily totals, focus, failures, announcements and tests. |
| Hydrogen | tests/fixtures/corrections.ts only. Export fullDay and splitDays as Session[] for F3-04/05 and F3-07 with dates relative to 16 Dec 2026. |
| Sol | src/domain/entry.test.ts and week.test.ts. Verify existing edit ID exclusion and projection, fix domain entry.ts or week.ts only if necessary. |
| Astra | Integration, tests/e2e/restart.spec.ts, docs and local handoff. Opus independently reviews. |

F3, F2-06/07, V-05, ST-06, UX-18, SEC-05 and MOB-F3. Reuse sampleS. Chart, alerts and filter-specific outcomes follow later.

Opus approved 53745a51418c179352d75a927c513c3e57143cb1 for local integration. A clean archive passed npm ci, npm run check (163 tests) and 144 Playwright tests with two workers and no retries. Ponytail found no required changes. Coverage checks and source tracing supplemented axe and browser tests. Manual screen-reader testing is outstanding.

**For review by Claude** — On desktop the labelled More actions dialog is centred. Closing Edit from that dialog focuses the same row's Edit button. Opus flagged both as non-blocking. The edit discard wording and destructive button passed review. Stage 6 checks filtered deletion and entry. Dashboard and alert outcomes remain pending.

Graph Verify C-Users-affan-OneDrive-Documents-CODING-PROJECTS-UpGrad-Projects generation 14:55:56Z. One page for validateDraft, projectWeek, groupByDay and SessionForm. Coverage checked for entry, week, form, history, App and Modal. Unresolved calls in entry.ts verified from source. Both validateDraft and projectWeek already accept the edited ID as the final argument. Preserve identity and createdAt.
