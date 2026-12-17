# Tally · Stage index

**17 Dec 2026 · Stage 7 underway.** Affan requested a separate branch per stage and private pushes without new pull requests. See [Dashboard](stage-notes/stage-07.md) and [AGENTS.md](../AGENTS.md). Release, deployment and publication require separate approval.

## Read only what you need

Use the latest [handoff](../AI_CHAT.md) for changes. From a checkout with current refs, read it without loading the archive:

```sh
git show origin/docs/planning:AI_CHAT.md | awk '/^## Message [0-9]+ /{msg=""} {msg=msg $0 ORS} END{printf "%s",msg}'
```

For one feature, open its row below. Numbers refer to filenames under `docs/planning/phase-NN/`. [Catalogue](planning/MASTER-ROADMAP.md) links every document. A files bind product decisions to B policies. Use the [brief](COMPETITION-BRIEF.md) for competition wording. Fixed dates and comparison data are fictional. Open only the selected design asset when needed.

| Stage | Design and logic to read | Acceptance IDs or sections |
| --- | --- | --- |
| 2 Foundation | 6A modules + v1, 6B CI/fonts/hosting, 5.1, 5.10, 2.5, 3.5–3.6, 4.10 B | ST, NAV, ERR and MOB-07–08 as routes become available |
| 3 Add | 4.2 B+, 5.2, 5.3, 5.7 preview, 2.5 dirty exit | F1, SEC, UX-18a–c, NAV-01–02, MOB-F1 |
| 4 History | 4.3 A, 5.1 ordering, 5.10 restart | F2, NAV-06, MOB-F2 |
| 5 Edit/delete | 4.4 A, 5.2 capacity, 5.3 replacement | F3, V-05, MOB-F3 |
| 6 Filters | 4.5 C, 1.2 F4, 5.2 range errors | F4, V-05, MOB-F4 |
| 7 Dashboard | 4.1 A, 4.6 A, 4.7 A+B, 5.3–5.5, 5.7 | F5, V, DT, MOB-F5, MOB-09 |
| 8 Reminders | 4.8 A+B, 5.6, 5.8 | F6, DT-05, MOB-F6 |
| 9 First open/reset | 1.2 sample rules, 2.6, 5.10 | UX, ST |
| 10 Core gate | 7A + 7B gates and evidence, 1.6 freeze | All applicable core cases, 12 feature/width outcomes |
| 11 Conditional extras | 4.9 A+B, relevant 5.9 section, 1.6 | B3 then B1, conditional B2, UX-14 and NAV variants |
| 12–13 Release | 7B Gate 12, 8A/8B, 9B Git | Anonymous production, release evidence and three links |

Stage numbers refer to delivery order, not planning phases. The table points to relevant cases, not a new assignment of test layers. All applicable 1.5 cases remain required.

For UI work use 3.3 A, 3.4 DM Sans, 3.6 accessibility, 4.10 top tabs and 4.11 A+B as applicable. For test work use [1.5](planning/phase-01/1.5-acceptance-tests.md) by ID and [7B §7.1](planning/phase-07/7B-qa-plan.md) for the primary layer. Filter the whole table by ID so late additions are included. Example for goal editing:

```sh
git show origin/docs/planning:docs/planning/phase-01/1.5-acceptance-tests.md | grep -E '^Unless overridden|^Fixture H |^G1 is |^\| (F5-|V-|MOB-F5 |MOB-09 )'
```

## Once per authorized kickoff

- Read [9C](planning/phase-09/9C-team-and-context.md) first: model routing per stage, codebase-memory-mcp and Ponytail use, token and context-window rules, and the stage brief at `docs/stage-notes/stage-NN.md`.

- Signatures in Messages 44–45 cover `b85b6da6bfb561bd9454caa620a88c4002df552f`. Verify both and later changes. The signature and editorial commits are not replacement candidates. Use [9A](planning/phase-09/9A-implementation.md) for preflight, schedule, execution and stop conditions, [9B §9.4](planning/phase-09/9B-implementation-plan.md) for Git. Reforecast in IST after the pause. Do not repeat approvals.
- Claude requires a shared Node major or both versions in CI, workflow and PW_CHROME_PATH review before Stage 2 merges, and secure UUID verification on the first Vercel deploy. Cite Actions runs. Planning checks are not runtime evidence.
- Verify official rules, Hobby eligibility, third-party rights and privacy before the affected actions. Affan permits his code and eventual publication of reviewed planning history. Keep the repo private in development. No publication now. B2 defaults to future work. If shipped, Finish early is approved after one whole minute.
- Freeze 18 Dec 23:00 IST. Target submission 19 Dec 21:00, deadline 23:59 IST. Keep the app live through 27 Dec 2026.
