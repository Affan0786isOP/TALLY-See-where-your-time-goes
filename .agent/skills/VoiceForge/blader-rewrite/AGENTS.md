# Blader rewrite specialist: local integration

This folder is part of DevForge's Humanization composite, not a standalone package.

- `SKILL.md` is the active local specialist wrapper.
- `UPSTREAM-SKILL.md` is the pinned upstream Blader Humanizer v5.0.2 prompt.
- `UPSTREAM-AGENTS.md`, `UPSTREAM-README.md`, and `CHANGELOG.md` preserve source documentation and history.
- The upstream README and agent guide reference demo and sponsor images under `assets/` and manual checks at `tests/edits.md`. Those files are outside this import.
- Shared rules live in `../references/canonical-rules.md`. They override conflicting upstream instructions.
- Blader is the only component allowed to rewrite existing prose. Shir validates; Sloptrim diagnoses.
- Do not update upstream snapshots in place. For an upstream refresh, pin the new source revision, compare the full source and support files, update the composite conflict audit, and rerun all tests.
- Preserve the MIT license in this folder.
