# Frame-by-frame motion diagnosis

Use this reference when normal-speed playback shows a visual jump or makes the cause unclear. First reproduce at intended speed. Check both directions (for example open and close), then rapid reversal if the control allows it. Look for one-frame shifts, clipping during size changes, early mount/unmount, and visible gaps between the outgoing and incoming content.

- **CSS and Web Animations API:** On a local development surface, use the browser's animation inspector to replay slowly or scrub frames when it captures the transition. If using `getAnimations()` to inspect a target, it only captures animations exposed to the browser at that moment, after the interaction starts. Restore any temporary playback controls or reload once done.
- **JavaScript-driven values:** The browser's animation inspector or playback rate does not necessarily slow animations whose library drives values directly from JavaScript. Use an existing development-only control if available, or record normal playback and step through the recording frame by frame. Do not edit shipping durations or introduce a runtime dependency just to slow down diagnostics.
- **Report the evidence:** Name the trigger, both directions tested, the engine or tool, and the observed frame or transition phase. A recording can miss frames; say when frame-level behavior remains unverified. Recheck both directions at intended speed and with the project's reduced-motion alternative. Never disable reduced motion or treat slow playback as a production setting.

Adapted from [better-motion's slow-motion guide](https://github.com/jakubkrehel/skills/blob/672ae44ace6aaed65b86cbb1e2fd6fbea0e79578/skills/better-motion/slow-motion.md). See [the upstream MIT notice](jakub-krehel-MIT.txt).
