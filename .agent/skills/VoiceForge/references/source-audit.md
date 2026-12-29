# Source audit and migration decisions

The November 2026 baseline and December 2026 source refresh are recorded here. The upstream revisions below are pinned.

| Source | Revision | Scope reviewed | License | Integration decision |
|---|---|---|---|---|
| DevForge Humanizer copied from PULSE-2.1 | PULSE-2.1 `07afaf86f42e035a8c6fd38e4901048b4c073451` | SKILL, 32-pattern reference, examples, README, AGENTS, changelog, package validator, regression tests, manifests and workflow | MIT, Siqi Chen | Restored every missing support file; retained catalogues/examples as supporting reference, not a second rewrite pass |
| Blader Humanizer | v5.0.2 (`772ddef05eaca885ea74a24eb3ff56c96a200a3b`) | 26-pattern SKILL, AGENTS, README, changelog, package manifest, package validation script, plugin/manifests inventory | MIT, Siqi Chen | Sole rewrite engine. Prompt, README, AGENTS, changelog, and license match the pin. Canonical rules override the detail-addition clause and arithmetic suggestions |
| Shir Humanize | `024aa193966341e0706e96f0277f914092bed2c7` | 39-pattern SKILL, patterns/vocabulary/voice references, AGENTS, command, linter, tests, fixtures, README and CI inventory | MIT, Shirhussain Danishyar | Validation specialist. The source prompt and catalogues are retained as references. DevForge adapts linter stdin handling for UTF-8 and adds a separate literal preservation checker |
| Sloptrim | v0.9.8 (`e40398ff32fd6aaa90cd40ad3bca5e8ba33bc040`) | 71-pattern SKILL/catalogue, detector, benchmark helper/results, ethics, licence/NOTICE, detector/test inventory, scripts/hooks/assets inventory | Apache-2.0, Seyed Ehsan Hadi | Detector, optional benchmark helper and relevant offline tests integrated. Hooks, plugin activation, platform statusline, visual assets, external benchmark dataset and repository-specific docs checks are excluded |

## DevForge missing-file repair

The DevForge Humanizer entrypoint matched the PULSE-2.1 copy exactly, but its references and package support files were missing from the DevForge tree. Restored from the pinned PULSE source: references/patterns.md, references/examples.md, AGENTS.md, CHANGELOG.md, LICENSE, README.md, agents/openai.yaml, three plugin/marketplace manifests, three issue templates, the package validation workflow, and the two Python validation scripts. The source prompt is preserved at UPSTREAM-SKILL.md. The active SKILL.md points to VoiceForge. The original README and AGENTS guide are preserved as UPSTREAM snapshots, with local guidance files describing the compatibility-only role.

## Conflict decisions

1. Blader v5.0.2 suggests adding known details or doing arithmetic for the reader. The composite limits style edits to stated facts and figures. Review-only requests return findings and leave the draft untouched.
2. Shir's upstream skill supports both generation and rewriting. Its composite role is validation only.
3. Sloptrim's source skill includes a structure pass that may break triads and move content. The composite preserves genuine triads and uses Sloptrim for diagnostics only.
4. DevForge Humanizer's watch list overlaps heavily with Blader and Shir. It remains useful as a source catalogue and example bank, not another editing stage.
5. Shir's voice reference describes automatic voice-profile persistence. The composite requires explicit user permission before creating or storing such a file.
6. Sloptrim's --clean mutates characters and spaces. It is not part of the automatic validation pipeline.

## Deliberately excluded components

Blader's agent-specific plugin/package manifests were reviewed but not copied; the upstream prompt, licence, README, AGENTS guide, and changelog are retained. Source README/AGENTS files are preserved as UPSTREAM-README.md and UPSTREAM-AGENTS.md, with local DevForge-specific README/AGENTS files clarifying the sole-writer boundary. The verbatim Blader README links to `assets/cfo-ai.svg` and `assets/undo-send.svg`. Its agent guide links to `tests/edits.md`. Those assets and upstream manual checks are omitted. Shir's slash command and plugin manifests were reviewed but excluded because they would expose its rewrite role and duplicate the composite's routing. Shir's validator, references, test suite, fixtures, and upstream README/AGENTS snapshots are retained alongside local validator-only guidance.

Sloptrim's detector and benchmark helper have no network dependency and use the Python standard library. The optional benchmark helper requires the external dataset at its pinned revision. The dataset is excluded. The published aggregate results predate this detector refresh, and reproduction against v0.9.8 has not been verified. The aggregate benchmark-results JSON and its tests are retained. Hooks, trackers, statusline scripts, install commands, plugin activation, and logo assets are excluded because they could introduce agent-host side effects. check_docs.py checks the original Sloptrim repository's manifests/hooks/README and would not be a meaningful DevForge validator. The original Apache license and NOTICE are retained.
