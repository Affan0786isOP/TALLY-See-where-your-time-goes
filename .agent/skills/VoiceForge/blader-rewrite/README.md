# Blader rewrite specialist

This is the sole writing specialist inside DevForge's [Humanization composite](../SKILL.md). It takes the original text and produces the candidate rewrite.

Read `SKILL.md` for the active local instructions. The original Blader prompt is preserved in `UPSTREAM-SKILL.md`; the original package documentation and agent guidance are stored as `UPSTREAM-README.md` and `UPSTREAM-AGENTS.md`.

The composite's canonical rules take priority over upstream defaults. In particular, the rewrite must not add details that were not present in the source or user's brief. Do not run Shir or Sloptrim as additional rewriting engines.
