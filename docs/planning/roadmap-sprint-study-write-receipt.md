# Opt-in study write receipt experiment

An updated writer must reserve the known generation/revision against the observed pre-image, commit the receipt transaction, write the primary, and finish an exact matching receipt before noting success. An ambiguous or pending receipt cannot be silently retried or cleared merely because a reader appears to see old bytes. Store no raw study content in the experimental receipt. This is not part of an app save.

Evidence: 16 unit/fake-port tests; 12 fictional same-origin browser fixture tests (four each in Firefox 162, Chromium 158 and WebKit 27.2). Covered a participating contender, injected stale observation, a closed tab after a write, actual transaction abort, and an observed simulated legacy change. The fixture is opt-in and separate from normal app QA. No actual form or storage wiring, real legacy app bundle, real OS crash or guarantee against uncooperative old tabs. A known shared receipt cannot retroactively fence v1.2.1.
