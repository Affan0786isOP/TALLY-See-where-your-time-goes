# History CSV export

History uses one scope-labelled action based on the rows actually shown. Invalid dates or zero results disable download instead of widening the scope. Files are generated locally on explicit click and never affect stored records or backup status. This is a spreadsheet copy, not a restorable backup.

Evidence: 28 focused unit/component tests, whole copied-baseline typecheck, lint, build and bundle budgets passed. Chromium 158 History/filter/CSV checks: 75 passed, three expected mobile-only skips on desktop. Tested real browser download bytes at 320 px and desktop: expected UTF-8 BOM/CRLF, scope-specific names and visible row order, non-Latin and formula-like fields, unchanged localStorage and no upload. NOT RUN: DP-16 native spreadsheet import, physical phone, non-Chromium.
