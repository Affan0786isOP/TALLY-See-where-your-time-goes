# Legacy Humanizer: local integration

This folder is a supporting reference package within DevForge's Humanization composite.

- `SKILL.md` is a compatibility entrypoint that routes to `../humanization/SKILL.md`.
- The original prompt is preserved in `UPSTREAM-SKILL.md`.
- `references/patterns.md` and `references/examples.md` are the 32-pattern supporting catalogue and example bank.
- `UPSTREAM-README.md` and `UPSTREAM-AGENTS.md` preserve the original PULSE/DevForge source documentation.
- The active writer is `../humanization/blader-rewrite/SKILL.md`. Shir validates and Sloptrim diagnoses; neither is a second rewrite engine.
- Do not restore the old standalone rewrite flow or update upstream snapshots in place. For an upstream refresh, pin the source revision and review the full source and support files.
- The preserved `scripts/validate-package.py` and `scripts/test-humanizer.py` validate the legacy source package and catalogue. Keep them aligned with `UPSTREAM-SKILL.md` and the reference files.
- Preserve the original MIT license and attribution.
