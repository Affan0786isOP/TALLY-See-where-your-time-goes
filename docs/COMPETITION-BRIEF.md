# IAIB 2026 · StudySprint — Smart Study Planner

Checked against the IAIB 2026 StudySprint problem statement supplied by Affan on 17 Dec 2026. Formatting normalized for Markdown. Section 6 permits AI tools and app builders and requires full disclosure in both the README and submission form. The document refers to separate Screening Round Guidelines & Rules of Participation that take precedence if they differ. Those guidelines remain unverified.

Students often do not know where their study time goes, which subjects receive the least attention, or which subjects need more revision. Build a simple personal study tracker that turns daily study logs into clear feedback and helpful reminders.

**Your task** — Build a browser-based study planner that helps students log study sessions, identify weaker or neglected subjects, and track progress towards a weekly study-hours goal.

## 1. What the user will log

| Field | What it means |
| --- | --- |
| Date | The date of the study session |
| Subject | The subject studied |
| Minutes studied | A positive number of minutes |
| Confidence | A rating from 1 to 5 |

## 2. Goal

Study hours per week.

## 3. Dashboard must show

- Total hours studied in the last 7 days
- Study time per subject (chart)
- Weakest subject, based on the lowest recorded confidence
- Progress towards the weekly study-hours target

## 4. Smart alerts must include

- “You haven’t studied Science for 3 days. Time to revise it!” The alert should disappear or change when a recent Science session is added.
- “You’re 7 hours short of this week’s target.” Calculate the remaining time from the current week’s total.

## 5. Six features required in every project

Your app must include all six features below. They are mandatory, regardless of the problem statement you choose.

- **F1 — Add an entry** — Provide a form to add a new record. Validate required fields and reject invalid values such as blank fields, negative numbers, or impossible dates.
- **F2 — Saved history** — Show all saved records, newest first. Records must remain available after the browser is refreshed or reopened. Store data in the browser. No account or server is required.
- **F3 — Edit and delete** — Allow the user to correct or remove any record. Dashboard totals, charts, progress and alerts must update immediately.
- **F4 — Filter or search** — Allow the user to filter by category and by a date range, or provide a search box that makes it easy to find records.
- **F5 — Goal and dashboard** — Let the user set a relevant goal. Show key totals, at least one chart, and a progress bar showing progress towards the goal.
- **F6 — Smart alerts** — Show at least two useful messages that change when the underlying data changes. At least one alert must use dates (for example, detecting an inactive period or calculating a daily amount needed to reach a dated goal).

## 6. Rules and technical requirements

- Works on both laptop and phone. Judges may test it on a small phone screen.
- No login or sign-up. Anyone with the live link must be able to open and use the app.
- Save data in the browser. Entries must remain after refresh. No account or backend server is required.
- Use sample or fictional data only. Do not enter anyone’s real personal details.
- AI tools and app builders are allowed. List every AI tool, app builder, library and other tool used in your README and submission form.
- Do not include passwords, API keys or other secrets in your public GitHub repository.
- “This week” means the last 7 days, including today and the 6 days before it.

## 7. Optional bonus ideas

- Exam countdown
- Focus timer
- Study streak or revision reminders
- AI study coach that uses the student’s own dashboard data to give relevant suggestions

Bonus features are optional and can earn up to 5 marks. Complete and test all six mandatory features before spending time on extras.

## 8. Example user journey

Riya sets a goal of 10 study hours per week. She logs “Maths · Algebra · 45 minutes · confidence 3”. If she has not studied Science for three days, the dashboard reminds her to revise Science. Her weekly progress and subject chart update whenever she adds, edits or deletes a session.

## 9. What to submit

- Public GitHub repository containing all app code and a README with the app description, features, screenshots, and every tool/library used.
- Live app link that opens without login or password. Test it in a private/incognito window and keep it live until 27 December 2026.
- A 2–3 minute explanation video (maximum 3 minutes watched), shared through an Unlisted YouTube link or Google Drive link accessible to anyone with the link. English or Hindi. Showing your face is optional.

Suggested video structure: 0:00 introduce yourself and the problem, 0:20 explain who it helps, 0:50 demonstrate all six features, 2:00 explain how you built it and one problem you solved, 2:40 describe what you would add next.

## 10. Evaluation — 100 marks

| Criterion | Marks |
| --- | ---: |
| Six required features work | 36 |
| Correct results and validation | 12 |
| How well the app solves the problem | 12 |
| Design, usability and mobile experience | 12 |
| Code and GitHub repository | 10 |
| Explanation video | 13 |
| Optional extras | 5 |
| **Total** | **100** |

Each of the six features can receive up to 6 marks. A 6 works fully on laptop and phone, 4 works with one small issue, 2 partly works or a key part is missing, and 0 is missing or not working. A feature that only works on a laptop and breaks on a phone will not get full marks.

## 11. Important dates

- Problem-statement selection: 30 November – 19 December 2026.
- Project submission deadline: 19 December 2026, 11:59 PM IST.
- Grand Finale shortlist announcement: 27 December 2026.

Submit all three working links before the deadline.
