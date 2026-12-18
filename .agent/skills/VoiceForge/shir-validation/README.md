# Shir validation specialist

Shir independently validates text rewritten by Blader. It does not write or rewrite prose.

Use the local `SKILL.md` and the composite's canonical rules. The unmodified upstream skill, README, and agent guide are kept as `UPSTREAM-SKILL.md`, `UPSTREAM-README.md`, and `UPSTREAM-AGENTS.md` for attribution and audit only. Their original rewrite workflow is intentionally not active in this composite.

The pattern, vocabulary, and voice references support semantic review. The local linter can be run from the DevForge repository root:

```bash
python .agent/skills/VoiceForge/shir-validation/scripts/ai_pattern_lint.py --json < candidate.txt
```

A lint score is only a pattern-density signal. It does not establish whether a person or model wrote the text.
