# Shir validation specialist: local integration

This folder is part of DevForge's Humanization composite and is a validator, not a standalone rewrite skill.

- `SKILL.md` is the active local validation wrapper.
- `UPSTREAM-SKILL.md`, `UPSTREAM-README.md`, and `UPSTREAM-AGENTS.md` preserve the source project's original documentation. Treat their generation and rewrite guidance as source material only.
- Never run the upstream humanizer command or generate a second rewrite. Blader is the only rewriting specialist.
- Read the composite's `../references/canonical-rules.md` before validating.
- The linter is `scripts/ai_pattern_lint.py`; original references and offline fixtures are retained.
- Treat linter hits as review signals, not proof of authorship. Do not optimize against AI detectors.
- Do not create a persistent voice profile unless the user explicitly requests it.
- Preserve the MIT license in this folder.
