# Phone History Filters focus

In Chromium, Firefox and WebKit, clicking nonfocusable filter sheet content could leave focus on the document. A narrowly opted-in Modal guard handles Tab and Shift+Tab from outside the active Filters sheet, without changing global route, pointer, scroll, stack, or Escape behavior. Wrap within visible controls, respect other dialogs and return to the opener on dismiss.

The new browser test failed on the original build and passed 3/3 at 320 px after the fix. Twelve existing focused browser checks across the three engines passed for filter apply/preview, Cancel/Escape, resizing and invalid date correction. Combined code through the Goal and Filters patches passed 774 unit/component cases, build, lint, types and budgets. No physical-device claim.
