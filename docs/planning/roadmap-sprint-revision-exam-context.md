# v1.6 revision and exam context · isolated review candidate

The current app already suggests the first overdue subject under the existing three-day minimum, longest logged gap, and stable tie order. Its manual shortcut is unchanged.

**Option A, recommended:** After choosing that same first subject, optionally show the nearest saved exam today or later whose nonblank subject matches the existing normalized subject key. No fuzzy match, confidence inference, reorder, reminders, automatic scheduling, storage reads/writes, or claim of readiness. The candidate withholds all added context if either supplied snapshot is unverified. The fixture opens the explanation only on request.

**Option B, unimplemented:** Let a matching upcoming exam affect ranking. An owner decision would need to define the horizon, relative weight, and ties. If Maths was last logged eight days ago and Science three days ago with an exam tomorrow, A keeps Maths first; B might elevate Science. Exams alone do not establish a revision gap.

This is pure domain logic and an isolated component-test fixture. Normal app code does not import the candidate. Product approval, exact verified exam authority, placement, and a normal-route browser/accessibility check are required before activation. Neither the wider v1.6 roadmap nor exam-priority policy is complete.
