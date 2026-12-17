# 6A — Technical contracts

[6B](6B-technical-plan.md) governs tooling and budgets. These bindings use [2.4](../phase-02/2.4-components.md), 4.1–4.11 and 5.1–5.10. Execution paused.

## 6.1–6.3 · Component and module boundaries

Keep React and React DOM as the only runtime dependencies. Native forms, SVG, disclosure, calendar helpers and timestamp arithmetic cover the approved flows. Paths below are relative to src.

| Owner module | Components or functions | Contract |
| --- | --- | --- |
| app/App.tsx, app/state.ts | Shell, hash navigation, error boundary, clock, storage notices, theme, sample and reset actions | Restore #/dashboard, #/history or shipped #/study-tools. Guard dirty in-app exits. One committed snapshot and local form drafts. |
| features/sessions/SessionForm.tsx | Add and edit B+, date, presets, confidence, projection | Desktop drawer, phone full screen. One tap. Reuse for timer review. Validate → propose → persist → publish. Never commit previews. |
| features/history/History.tsx | Grouped list, matched subtotals, search, filters, Edit, More and delete confirmation | Inline desktop filters, phone sheet. Read saved sessions only. Keep criteria across edits. |
| features/dashboard/Dashboard.tsx | WeeklySummary, GoalEditor, SubjectChart, WeakestSubject, SmartAlerts, EmptyDashboard | Progress first, reminders beside or below. Goal dialog or phone sheet. Expand labelled SVG rows by day. Show dated low separately. |
| features/tools/StudyTools.tsx | Conditional exam list/editor and timer review | B3 strip belongs on Dashboard. B1 next exam there too. B2 first in tools if shipped. No tools route for B3 alone. |
| domain/session.ts, calendar.ts, analytics.ts, alerts.ts | Validation, identity, local window, subject rows, confidence ranking, goal result and due subjects | Pure inputs of records, goal and one injected local today. Return typed values. No DOM, clock reads or storage. |
| storage/local.ts, ui/, config/, styles/, assets/ | One adapter and recovery function, shared accessible controls, limits, copy, tokens, local assets | No chart cache, secondary preference store or recovery modules. |

## 6.4 · Version 1

Primary `tally.data`. Missing key resolves in memory to this shape. Optional bonus fields can be absent.

```json
{"schemaVersion":1,"sessions":[],"goalMinutes":600,"theme":"system","exams":[],"timer":null}
```

- Session fields follow [5.1](../phase-05/5.1-session-model.md). UUID via crypto.randomUUID requires a secure context. Check availability on Vercel HTTPS and localhost before writes. Preserve IDs and epoch-ms creation time on edit. Keep dates local YYYY-MM-DD.
- Theme is system, light or dark. Optional exams use id, name, subject, examDate. Timer is null or runId, subject, targetMs, accumulatedMs, status (running, paused, completed), segmentStartMs and completedAtMs, with inactive timestamps null. Preserve supported but hidden bonus data. Never silently strip unfamiliar data on rollback.
- Follow [5.10](../phase-05/5.10-persistence.md) in one function. Protect newer versions, backup exact raw damage once to `tally.recovery`, verify equality before repair, block conflicts and failed checks. No writes from pre-paint or crash fallback. Confirmed reset removes primary before backup. Timer confirmation replaces the pending run with one session in the same write. Compare-before-write cannot guarantee cross-tab locking.

## 6.5–6.9 · Integration checks

- Bind 3.3–3.6 tokens, 4.11 motion, 5.2 limits and 5.8 copy once. Include the exact excess above goal, top-only tabs with 4.10 release conditions and latest-created spelling per 5.4. Keep user values as literal text in HTML and SVG. No external data sinks, secrets or analytics.
- Stage 2 CI counts shell, core selectors, chart and interactions together within 100 KiB initial gzip JS, all initial styles within 20 KiB CSS, self-hosted DM Sans within 100 KiB fonts. No extra allowance for bonuses. Defer optional tools. Preload only first-view faces. Verify coverage, OFL and tnum before release.
- Use 6B hosting proof, asset paths and protected-preview exception. Check import and commit author. Keep Hobby eligibility and public fallback with Affan. Apply UIForge to 4.10, AnimForge to 4.11 and QualityForge to the 7B audits. Log only actual execution.
