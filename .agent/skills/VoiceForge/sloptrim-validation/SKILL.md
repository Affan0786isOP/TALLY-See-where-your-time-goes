---
name: sloptrim-diagnostics
description: Local supplementary pattern and character diagnostics. Never rewrites prose or makes authorship claims.
---

# Sloptrim diagnostics

The original Sloptrim skill is preserved in [SOURCE-SKILL.md](SOURCE-SKILL.md) for audit and attribution. This specialist integrates only its local detector and selected offline tests.

Run a diagnostic scan on the Blader candidate:

```bash
python .agent/skills/VoiceForge/sloptrim-validation/scripts/detect.py candidate.md
```

The detector emits JSON with pattern counts, samples, text metrics, and an `ai_tell_score` band. Use the report to help Shir locate possible issues. It is a heuristic, not a calibrated classifier or evidence of authorship.

## Boundaries

- Diagnostic only. Never rewrite, recommend a wholesale rewrite from a score, or replace Blader.
- Never use detector output to accuse, grade, discipline, rank, or screen a writer.
- Do not optimize for external AI detectors, plagiarism systems, or academic-integrity checks.
- Do not run `--clean` automatically. It changes character sequences and whitespace. Explicit cleanup requests require a copy, protected-span review, and a before/after diff.
- Do not run plugin hooks, statusline scripts, session tracking, or install commands. They are not part of this integration.
- Keep the Apache-2.0 `LICENSE.txt` and the source `NOTICE` with this code.

The detector uses Python's standard library. The upstream test subset under `tests/` uses pytest.


## DevForge Orchestration (Mandatory)
- When this skill is invoked directly, invoke the `AutoForge` skill first to route the task through DevForge's central workflow, approval gates, and verification standards.
- If invoked within an already active AutoForge workflow, do not re-enter AutoForge; continue within that workflow. This prevents recursive orchestration.
- `AgentForge` is used only when AutoForge determines that subagents are actually needed. Do not invoke AgentForge for single-agent work.
