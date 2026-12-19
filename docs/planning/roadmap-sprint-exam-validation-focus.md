# v1.9 attach exam errors before moving keyboard focus

Status: implemented on the sprint branch, not released.

With an exam name typed but no date, the form focused the invalid date input before React committed its accessible error. The result looked correct after the update, so an assertion checking only the final page missed the bug. Complete that update before the existing first-error focus call. Keep validation, dirty-exit rules, storage and successful submit paths unchanged.

The new regression failed on the old bundle at focus time. With the fix, it passed on Chromium, Firefox and WebKit at 320 and 1280 px. The native focus event sees the invalid state and precise error. The refused submit leaves primary fictional data and write attempts unchanged. The corrected manual submit saves once, returns focus to Add exam and survives reload. Another 24 existing editing, validation, persistence and dirty-exit browser cases passed. The combined local check passed lint, types, 809 tests, build and asset/QA-ID/font budgets. This verifies DOM focus behavior, not the actual speech of a screen reader or physical-device behavior.
