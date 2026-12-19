# Exams unavailable is not an empty list

A fully unreadable or unsupported primary remains on its existing read-only path. It now exposes exams as unavailable to Study Tools rather than claiming there are no exams or offering an Add control that cannot save. A verified empty profile still offers Add, and known valid exams remain visible during partial session repair. No new recovery/write behavior or unsupported-format guessing.

92 scoped tests and 16 real-App browser cases passed (Chromium mobile/desktop plus Firefox and WebKit). Synthetic denied/unsupported primary values were not changed; validated partial-repair backup/write sequencing was preserved. No actual student records or physical-device claims.
