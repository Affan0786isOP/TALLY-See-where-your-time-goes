# 8B — Submission plan

Claude approved the amended plan on 16 December 2026. This is planning, not evidence of delivery. See [scope and budget](../phase-01/1.6-final-scope.md), [hosting](../phase-06/6B-technical-plan.md) and [QA gates](../phase-07/7B-qa-plan.md). The supplied brief requires a public code repository with README, an unrestricted live app and a 2–3 minute explanation video. Verify the official screening guidelines before submission. All internal targets below are recommendations.

## 8.1B — README

Lead with Tally — StudySprint, the live app and explanation video links, then “See where your time goes.” Describe how students track study sessions, identify revision needs and work towards a weekly target without an account.

1. Problem and intended student audience.
2. Features: F1 validated entry, F2 saved newest-first history, F3 corrections and deletion, F4 filters and search, F5 editable goal and analytics, F6 reminders. Include samples, reset and themes. List only tested, shipped extras.
3. Screenshots and gallery with descriptive alternative text.
4. Try it in 60 seconds: load the fictional sample, inspect 3 h, 30% and both alerts. Add Science 30 minutes today. Expect 210 minutes, 35%, 6 h 30 min left and the Science reminder cleared. Find the new record in History and edit or delete it.
5. Explain calculations with the table below.
6. Stack, prerequisites and local setup. Verify actual Node version and commands from a clean checkout. Proposed sequence: `npm ci`, `npm run dev`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run preview`, `npx playwright install`, `npm run test:e2e`. Document separate terminals and server lifecycle where needed. Publish only working commands.
7. Verification evidence, limitations and privacy. Records are local to browser and origin. No sync. Clearing storage or ending private browsing can remove data.
8. Every tool and library, asset credits, licences and future improvements.

| Calculation | Reader explanation |
|---|---|
| Weekly totals and chart | Today and six preceding local dates |
| Weakest | Lowest rating across history, then lower average, latest low rating and alphabetical order |
| Inactivity | Three or more local calendar days since latest session |
| Goal | Whole minutes, nonnegative shortfall |
| Overachievement | Floor percentage text without capping it. Cap bar at 100%. Studying 12 h towards 10 h gives 120% text and a 100% bar. |
| Daily limit | At most 1,440 minutes across all subjects |

## 8.2B — Screenshots

Automate actual release-build captures with Playwright at 1280×720 and 320×640, Light and Dark, scale 2, reduced motion. Fix local date to 16 Dec 2026 and use [1.5](../phase-01/1.5-acceptance-tests.md) fictional fixtures. Wait for fonts and chart. Preserve actual values, omit browser chrome and use separate QA evidence for real viewport checks.

| Slug | State |
|---|---|
| dashboard | S, both alerts |
| session-entry | DEFAULT draft |
| history | H, four records |
| filtered-history | H, F4-04 one match |
| empty | Fresh default |
| study-tools | Only if shipped, fictional exams or timer |

20 core captures plus four conditional. Save lossless WebP or PNG under `docs/assets/screenshots/{slug}-{desktop|mobile}-{light|dark}.webp` using the correct extension. Highlight desktop dashboard in both themes, phone dashboard, phone entry, desktop filtered history and phone history or tools. Link full gallery. Regenerate after relevant changes.

## 8.3B — Disclosure ledger

Maintain `docs/submission/tool-disclosures.md` during implementation. Fields: name, version or revision, category, purpose, evidence, status (planned, consulted, executed, shipped), README and form inclusion. Add tools on first use. Distinguish source inspection from execution. Exclude planned-only items from actual-use claims.

- Planning record: ChatGPT, Claude, ChatGPT image generation, CreativeForge, DevForge AutoForge and UIForge, meodai/skill.color-expert, Python, fontTools, librsvg, GitHub and connector, Vercel connector (Claude's read-only check), web research. Record QualityForge and DemoForge guidance consulted separately from any later runs.
- Reconcile actual React, React DOM, TypeScript, Vite, Node, npm, CSS, SVG, fonts, reused components, testing and accessibility tools, browsers, CI, hosting, DevForge specialists, recording, editing and upload services. Name any app builder actually used. Do not invent a chart library.
- Compare manifests, lockfile, source imports, asset notices, workflows, QA evidence, AI log and video credits. Keep a dependency report for transitive packages. Generate README and form lists from the same verified ledger. Check field limits early and compare names after pasting.

## 8.4B — Repository release checklist

- [ ] Phase 4 decision, Gate 12 verification: GitHub metadata and URLs confirm the same owner for Upgrad-Project, PULSE-2.1 and ComponentForge. Affan to confirm (a) permission for his own repos, and (b) the licence or permission for any third-party-derived code. If (b) is unavailable, implement that behaviour independently. Common repository ownership does not prove ownership of every contribution.
- [ ] Trace ComponentForge a29ffae theme-switcher and its Saad-Portfolio reference snapshot to the actual source and PULSE 5c2bc3a. Record permitted files, authority, required notices and evidence. PULSE's licence file reserves rights pending owner selection. Do not assume an open-source grant or that Saad material belongs to a third party without checking.
- [ ] Include DM Sans copyright and full SIL OFL 1.1 with the font. Retain applicable dependency notices. Check redistribution of every asset.
- [ ] Scan tracked files, public branches, tags and reachable Git history for secrets, tokens, credentials and private information. Review configs, traces, browser profiles, screenshots, voice tracks and video exports. Keep private working files outside public history.
- [ ] Explicitly check AI_CHAT.md and all planning docs for email addresses and account identifiers, including hosting team/account details. Do not expose them. Review public source attribution links separately. Preserve the private append-only original. If sensitive history exists, stop publication and obtain Affan's decision on a sanitized public copy and history. Deleting a line at HEAD alone is insufficient.
- [ ] Test clean checkout, README commands, package lock, relative links and default branch. Resolve findings before visibility change.
- [ ] Affan approved eventual publication of planning docs and AI_CHAT.md after privacy clearance. See 9.4B. Only Affan authorizes the public switch. Verify public code, README, screenshots and links signed out. No planning action authorizes publication.

## 8.5B — Hosting

- Stage 2: Affan resolves Hobby eligibility. Check import, commit-author access, branch tracking, preview authentication and production configuration. Release the authorized v0.1.0 foundation on main on 17 Dec and verify anonymous access, hash reload and assets at both widths. Keep main release-only. Protected previews can establish functional readiness.
- Release: deploy approved main to stable Vercel production domain. Pages fallback only after Affan approves public source and the repository base path is tested. Record build, SHA, URL and time. Never submit a protected preview, temporary URL or access token.
- Gate 12: fresh signed-out private contexts at both widths, no login or bypass. Check empty UX-01, load S, verify both alerts, add Science, open and reload History, verify persistence, filters, edit and delete. Check assets and console. Complete physical phone P0. Retest the precise URL copied into the form.
- Verify before and after submission, daily 20–26 Dec and morning/evening 27 Dec IST. Keep live through 27 Dec inclusive, avoid domain changes, retain a known-good rollback and repeat smoke after any restoration. Affan owns availability. No automation scheduled.

## 8.6B — Narration draft

Use Affan's voice. Verify all claims on the actual build before recording. Count whitespace-separated words including contractions as one. Total 294 words. At 125–140 wpm the demo leaves about 16–22 seconds for pauses. Rehearse against the actual screen recording. The technical segment takes 39.4 seconds at 125 wpm. If it runs over, trim about five words and recount. Preserve the five start times and finish by 2:45.

### 0:00–0:20 Introduction (37 words)

> Hi, I'm Affan. I built Tally for the StudySprint challenge. After a long evening of revision, it's easy to remember how busy you felt. But how much time did you spend on the subject you find hardest?

### 0:20–0:50 Audience (57 words)

> Imagine a student who enjoys Maths but keeps putting off Science. Even if they study every day, that gap can be hard to spot. Tally lets them record each session and rate their confidence. They can see where their time went, which subject needs attention, and how much study time remains before they reach their weekly goal.

### 0:50–2:00 Demo (112 words)

> I'll load three fictional sessions. That's three hours out of ten. Here's the subject breakdown. Science has the lowest confidence, and I haven't studied it for three days.
>
> Changing my goal to twelve hours drops progress to twenty five percent. Nine hours remain. I'll switch back to ten.
>
> Let's log Science today. Zero minutes is rejected. I'll enter thirty minutes, rate my confidence four, and save.
>
> Now I'm at thirty five percent, with six hours and thirty minutes left. The Science reminder clears.
>
> In History, I'll filter by Science, correct the new session to forty five minutes, then delete it. The reminder returns. After a refresh, the original sessions are still here.

### 2:00–2:40 Build and problem solved (82 words)

> I built Tally with React, TypeScript and Vite. Sessions stay in browser storage. The chart uses SVG.
>
> One challenge was deciding when a study day ends. Just after midnight in India, the UTC date can still be yesterday. That could keep an old session in the weekly total for an extra day.
>
> I used local calendar dates. This test advances the clock past midnight and checks that the oldest day drops out. I documented the AI tools I used in the README.

### 2:40–2:45 Next step (6 words)

> Next, I'd add a focus timer.

Only if B2 ships, replace the closing line with “Next, I'd add personalised revision suggestions.” (six words). Use only verified implementation examples. Keep an English or Hindi delivery and a final length of 2:00–2:45.

## 8.7B — Shot list and production

| Time | Evidence | Visible action |
|---|---|---|
| 0:00–0:20 | Intro | Tally identity and dashboard |
| 0:20–0:50 | Audience | Show subject imbalance and confidence |
| 0:50–0:58 | F5 | Load S, show total, chart, weakest and 30% |
| 0:58–1:03 | F6 | Show Science inactivity and 7 h short |
| 1:03–1:11 | F5, F6 | Edit 10 h to 12 h, hold on 25% and 9 h short, restore 10 h |
| 1:11–1:17 | F1 | Enter Science, today, confidence 4 |
| 1:17–1:21 | F1 validation | Submit 0 minutes, show inline rejection and no saved entry |
| 1:21–1:27 | F1 | Correct to 30 minutes and save |
| 1:27–1:33 | F5, F6 | Show 35%, 6 h 30 min short and cleared Science warning |
| 1:33–1:39 | F2, F4 | Show newest entry, filter History to Science |
| 1:39–1:46 | F3 | Edit new record to 45 minutes and show saved correction |
| 1:46–1:54 | F3, F6 | Confirm deletion of new record, show restored Science reminder |
| 1:54–2:00 | F2 | Return to unfiltered History, refresh and show three original sessions |
| 2:00–2:40 | Build | Show real local-date logic and passing midnight test, acknowledge tools |
| 2:40–2:45 | Future | One short closing sentence |

| State | Studied min | Goal min | Text | Remaining min |
|---|---:|---:|---:|---:|
| S | 180 | 600 | 30% | 420 |
| Goal raised | 180 | 720 | 25% | 540 |
| Restored and zero rejected | 180 | 600 | 30% | 420 |
| Added | 210 | 600 | 35% | 390 |
| Edited | 225 | 600 | 37% | 375 |
| Deleted | 180 | 600 | 30% | 420 |

Original Science 1/5 stays weakest. Only its inactivity warning clears and returns. Keep real footage, use cuts to remove waiting, never fabricate results. No bonus footage required.

- Use DemoForge for source-grounded shot planning and genuine capture review. Playwright or OBS for real recordings, simple cuts, legible captions, optional FFmpeg/ffprobe QA. Omit music by default. Face optional. Record used tools. Keep raw media private.
- After Gate 10 on 18 Dec capture the entire core demo and Affan narration from a fixed passing build. Export and play through a complete draft that evening. If delayed, prioritize recording over optional work after the gate. Escalate any missed slot immediately. Reserve 19 Dec for affected retakes, polish and contingency.
- Target 1080p 30 fps H.264 MP4 with AAC. Check duration, audio, privacy, readability and sync. With authorization upload Unlisted YouTube or Drive anyone-with-link viewer. Wait for processing. Independently verify start, middle, ending, sound and seeking without login. Retest the URL pasted in the form.

## 8.8B — Submission register

All dates December 2026 IST. Targets from [1.6](../phase-01/1.6-final-scope.md). Split the existing 3.5 h video allocation into 2 h draft and 1.5 h polish. Extra time is contingency.

| Slot | Owner | Exit |
|---|---|---|
| 17 by 12:00 | Affan + Claude | Consolidated approval before implementation |
| 17 by 23:00 | ChatGPT + Claude | Core substantially complete |
| 18 by 14:00 | Claude + ChatGPT | Gate 10 target, timestamp B2 eligibility |
| 18 19:00–21:00 after Gate 10 | Affan + ChatGPT | Complete narrated draft, playback checked |
| 18 23:00 | All | Scope frozen |
| 19 09:00–11:00 | Claude + ChatGPT | Regression, audits, Gate 12 preparation |
| 19 11:00–12:00 | Affan + ChatGPT, Claude verifies | Authorized production and anonymous Gate 12 evidence |
| 19 12:00–13:30 | ChatGPT + Claude | README, gallery and disclosures |
| 19 13:30–15:00 | Affan + Claude | Rights and privacy clearance, authorized public switch and signed-out repo check |
| 19 15:00–16:30 | Affan + ChatGPT | Changed segments only, polish, captions and final QA |
| 19 16:30–18:30 | Affan | Contingency and early upload if ready |
| 19 by 19:00 | Affan + Claude | Authorized upload processed, playback verified |
| 19 19:00–20:30 | Claude + Affan | Add final video link and credits to README, recheck deployed revision, all three URLs and form |
| 19 20:30–21:00 | Affan | Submit and save confirmation privately |

- [ ] Official rules checked, Gates 10 and 12 evidenced, rights and eligibility resolved.
- [ ] Record exact public repo URL and SHA, stable app URL and deployment SHA, video URL, duration and visibility. Record signed-out checks and IST timestamps for each.
- [ ] Match tool disclosures. Verify final documentation changes do not invalidate release evidence. Recheck any redeployment.
- [ ] Submit by 21:00 IST. Deadline 23:59 IST. Never mark submitted without confirmation. Record receipt and timestamp privately. Maintain live access through 27 Dec.

See [8A](8A-delivery.md) for final screen states, video choices and release checks.
