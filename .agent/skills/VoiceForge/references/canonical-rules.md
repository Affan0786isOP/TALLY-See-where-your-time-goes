# Canonical shared rules

These rules govern every specialist in this composite. They take priority over conflicting upstream defaults.

## Priority order

1. The user's explicit instructions, audience, format, style guide, and supplied voice sample.
2. Factual and structural preservation rules in this file.
3. The genre's normal conventions and the author's existing voice.
4. Pattern catalogues and stylistic preferences from the source skills.

A pattern is a review prompt, not a command to remove every occurrence. Correct, useful prose wins over stylistic uniformity.

## Rewrite contract

A rewrite changes expression, not what the source says.

- Do not add facts, names, numbers, dates, examples, quotations, citations, comparisons, claims, context, or details that are absent from the source or user brief. This overrides Blader's permission to add known details. Leave calculated values and inferred deadlines out of style edits.
- Preserve every supported claim and its owner. Do not change an observation into an attributed claim, or an attributed claim into a fact.
- Keep each number attached to the same noun and unit. Preserve dates, rankings, sequence, simultaneity, causes, conditions, negation, scope, and comparison direction.
- Preserve the writer's uncertainty. Do not delete the last meaningful hedge or turn a criticism into praise.
- Keep direct quotations verbatim. Do not silently repair grammar or punctuation inside quoted evidence.
- Keep citations and references attached to the claims they support. Never fabricate or normalize a citation target.
- Do not expand a rewrite beyond 1.25 times the source word count unless the user explicitly asks for expansion. Concision is allowed; invented padding is not.

## Protected material

Do not rewrite code, inline code, commands, paths, URLs, API identifiers, YAML/frontmatter metadata, structured data, math, merge fields/placeholders, or quoted source material. In a file-editing task, change prose only and preserve document structure and link targets.

Preserve correct domain vocabulary, technical compounds, names, and units. Blader's pattern guidance applies to English prose. Preserve non-English passages verbatim. Do not flatten regional spelling, dialect, intentional fragments, contractions, humour, or punctuation that belongs to the writer.

## Voice and register

Use a supplied writing sample when available. Infer the requested genre before applying defaults: academic, legal, technical, factual, journalistic, marketing, email, social, fiction, or personal writing have different conventions. Match rhythm and register without inventing personality. Keep formal prose formal and casual prose natural.

Do not create or persist a `voice-profile.md` unless the user explicitly asks for a saved profile. A sample supplied for the current task is not consent to store it.

## Pattern judgement

- Strong structural tells may justify a focused edit; weak lexical or statistical signals need context and often a cluster.
- Preserve genuine triads, valid ranges, necessary signposting, real passive voice, deliberate repetition, and meaningful emphasis.
- Do not ban words in technical or literal use merely because they appear in a watch list.
- Do not remove every em dash, contraction, fragment, bullet, heading, table, or semicolon by rote.
- Prefer a natural sentence over a mechanical synonym replacement. If a flagged pattern is doing real work, keep it.

## Validation and detectors

Shir checks semantic preservation and writing patterns. Record source claims and protected spans before inspecting a rewrite. Label same-agent validation as a self-check. Sloptrim provides supplementary diagnostics. When its results could affect an edit, scan the source and candidate and review only new or worsened hits outside protected spans.

A detector hit is a prompt for human review. A score is a heuristic measure of catalogue-pattern density, never a calibrated authorship classifier. Clean scores do not prove human authorship; high scores do not prove model authorship. Never use scores to accuse, grade, discipline, screen, or make employment decisions.

Never target an external AI detector, plagiarism checker, or academic-integrity system. Do not present a lower score as evidence that text is human-written.

Use Sloptrim's scan mode only. Do not apply `--clean` to the user's source or final text automatically. It can alter characters and spaces. If the user explicitly requests character cleanup, operate on a copy, preserve quoted/protected spans, inspect a diff, and explain material changes.

## Completion

For a hard length limit, count the exact deliverable after the last edit, including any required formatting. Follow the user’s or destination’s convention for words, visible characters, code points or bytes. Reuse a detector’s count only if its language rules and exclusions match. State material assumptions or an unverified count. If protected text or meaning cannot fit, report the conflict and ask which constraint may change.

For review-only requests, return findings and leave text and files untouched. For rewrites, the default deliverable is the final text only. Provide validation findings, scores, or a change summary only when the user asks or when an unresolved factual or meaning issue must be surfaced. If a critical ambiguity prevents safe preservation, ask one focused question rather than guessing.
