---
name: sloptrim-diagnostics
description: Local supplementary pattern and character diagnostics. Never rewrites prose or makes authorship claims.
---

# Sloptrim diagnostics

The original Sloptrim skill is preserved in [SOURCE-SKILL.md](SOURCE-SKILL.md) for audit and attribution. This specialist integrates only its local detector and selected offline tests.

Run these commands from this specialist's folder, using the actual file paths. For review of a single draft, run just the candidate scan.

```bash
python scripts/detect.py source.md
python scripts/detect.py candidate.md
```

The detector emits JSON with pattern counts, samples, text metrics, and an `ai_tell_score` band. When the result could affect an edit and a source exists, compare pattern counts and examples against the source scan. Consider only new or worsened hits outside protected spans. Unchanged scores and intentional wording need no correction. The report is a heuristic and cannot establish authorship.

## Boundaries

- Diagnostic only. Never rewrite, recommend a wholesale rewrite from a score, or replace Blader.
- Never use detector output to accuse, grade, discipline, rank, or screen a writer.
- Do not optimize for external AI detectors, plagiarism systems, or academic-integrity checks.
- Do not run `--clean` automatically. It changes character sequences and whitespace. Explicit cleanup requests require a copy, protected-span review, and a before/after diff.
- Do not run plugin hooks, statusline scripts, session tracking, or install commands. They are not part of this integration.
- Keep the Apache-2.0 `LICENSE.txt` and the source `NOTICE` with this code.

The detector uses Python's standard library. The upstream test subset under `tests/` uses pytest.


If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.