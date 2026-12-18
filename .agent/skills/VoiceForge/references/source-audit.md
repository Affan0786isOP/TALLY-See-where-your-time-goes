# Source audit and migration decisions

Audit snapshot: 17 November 2026. Source revisions are pinned below so future updates can be compared deliberately.

| Source | Revision | Scope reviewed | License | Integration decision |
|---|---|---|---|---|
| DevForge Humanizer copied from PULSE-2.1 | PULSE-2.1 `07afaf86f42e035a8c6fd38e4901048b4c073451` | SKILL, 32-pattern reference, examples, README, AGENTS, changelog, package validator, regression tests, manifests and workflow | MIT, Siqi Chen | Restored every missing support file; retained catalogues/examples as supporting reference, not a second rewrite pass |
| Blader Humanizer | `b48c832f0f809c1b5658edbb838c2521b72f2413` | 26-pattern SKILL, AGENTS, README, changelog, package manifest, package validation script, plugin/manifests inventory | MIT, Siqi Chen | Sole rewrite engine. Upstream SKILL retained verbatim; canonical no-invention rule overrides its v4.0.0 detail-addition clause |
| Shir Humanize | `024aa193966341e0706e96f0277f914092bed2c7` | 39-pattern SKILL, patterns/vocabulary/voice references, AGENTS, command, linter, tests, fixtures, README and CI inventory | MIT, Shirhussain Danishyar | Independent validator. Upstream SKILL is retained for its catalogue and validation guidance; generation/rewrite instructions are disabled by the composite wrapper |
| Sloptrim | `738fa1230cc7ea2b0510d461fc7d50e886d07319` | 71-pattern SKILL/catalogue, detector, benchmark helper/results, ethics, licence/NOTICE, detector/test inventory, scripts/hooks/assets inventory | Apache-2.0, Seyed Ehsan Hadi | Detector, optional benchmark helper and relevant offline tests integrated. Hooks, plugin activation, platform statusline, visual assets, external benchmark dataset and repository-specific docs checks are excluded |

## DevForge missing-file repair

The DevForge Humanizer entrypoint matched the PULSE-2.1 copy exactly, but its references and package support files were missing from the DevForge tree. Restored from the pinned PULSE source: references/patterns.md, references/examples.md, AGENTS.md, CHANGELOG.md, LICENSE, README.md, agents/openai.yaml, three plugin/marketplace manifests, three issue templates, the package validation workflow, and the two Python validation scripts. The source prompt is preserved at UPSTREAM-SKILL.md; the active SKILL.md is now a compatibility router. The original README and AGENTS guide are preserved as UPSTREAM snapshots, with local guidance files describing the compatibility-only role.

## Conflict decisions

1. Blader 4.0.0 says a rewrite may add a detail the model knows to be true. The composite forbids adding details absent from source text or user brief.
2. Shir's upstream skill supports both generation and rewriting. Its composite role is validation only.
3. Sloptrim's source skill is a complete rewrite workflow. Only the detector and optional benchmark helper are integrated; Sloptrim is never a rewrite engine.
4. DevForge Humanizer's watch list overlaps heavily with Blader and Shir. It remains useful as a source catalogue and example bank, not another editing stage.
5. Shir's voice reference describes automatic voice-profile persistence. The composite requires explicit user permission before creating or storing such a file.
6. Sloptrim's --clean mutates characters and spaces. It is not part of the automatic validation pipeline.

## Deliberately excluded components

Blader's agent-specific plugin/package manifests were reviewed but not copied; the upstream prompt, licence, README, AGENTS guide, and changelog are retained. Source README/AGENTS files are preserved as UPSTREAM-README.md and UPSTREAM-AGENTS.md, with local DevForge-specific README/AGENTS files clarifying the sole-writer boundary. Shir's slash command and plugin manifests were reviewed but excluded because they would expose its rewrite role and duplicate the composite's routing. Shir's validator, references, test suite, fixtures, and upstream README/AGENTS snapshots are retained alongside local validator-only guidance.

Sloptrim's detector and benchmark helper have no network dependency and use the Python standard library. The benchmark helper can reproduce results only when the user supplies the external dataset at its pinned revision; the dataset itself is not redistributed. The aggregate benchmark-results JSON and its tests are retained. Hooks, trackers, statusline scripts, install commands, plugin activation, and logo assets are excluded because they could introduce agent-host side effects. check_docs.py checks the original Sloptrim repository's manifests/hooks/README and would not be a meaningful DevForge validator. The original Apache license and NOTICE are retained.
