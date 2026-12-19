# History filter keyboard position

Private v1.3.0 roadmap sprint, 19 December 2026. This implements part of the v1.9 wider-use accessibility milestone; it is not a release.

At the phone breakpoint, History replaces the desktop filter fields with a Filters button. The old control disappeared while focused and keyboard position fell back to the document. The reverse transition had the same problem. The mobile sheet now has an explicit opener even when pointer activation does not focus a button. Crossing the breakpoint transfers focus only when the focused control disappears: inline fields to Filters, Filters to the desktop Subject field. Other controls keep their focus, and drafts and filter criteria are unaffected.

The new local regression failed in all three desktop-to-phone baseline cases, then passed both cases each in Chromium, Firefox, and WebKit after the patch (six total). Local build, lint and typecheck passed. Emulated viewports are not physical devices or spoken assistive technology.
