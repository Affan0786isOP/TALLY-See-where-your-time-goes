# Contributing to Tally

Use Node 24.18.0 and install the locked packages with npm ci. Work on a branch and describe the behavior change in the pull request. Add a regression test for each fix. Use fictional study records in fixtures and screenshots.

Run npm run check before review. For UI changes, build the app and run npm run test:e2e at both configured widths. Run the cross-browser suite separately as described in the [README](README.md). Record any failed attempts and the result of each rerun.
