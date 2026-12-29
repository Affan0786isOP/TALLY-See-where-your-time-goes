# Upstream provenance

[mankidev/antialgorithm](https://github.com/mankidev/antialgorithm), plugin 1.1.0, pinned commit `8e00a8ef02820454e02553e4af3f2ab597122455`. Copyright (c) 2026 mankidev. MIT notice in [LICENSE](../LICENSE).

Adapted SKILL.md and visuals.md into progressive local references. Seed vocabulary and compatibility logic and moves interface are adapted. Replaced global JSONL persistence with explicit project-specific SQLite; no migration. Vendored rough and check algorithms as private workers, with bounded renderer execution and public guarded wrappers. Retained optional dependency manifest. Excluded upstream plugin packaging, translations and showcase assets. No automatic downloads or installs.

Reviewed through `71e13cd50228f9191d941e969ed5cb4b3f952224`. The private checker includes the later [contrast-ring fix](https://github.com/mankidev/antialgorithm/commit/361b8842a896014153b65b5725583b685be8190d), with a local radius cap at a quarter of the shorter canvas side (two pixels minimum). The release pin remains [v1.1.0](https://github.com/mankidev/antialgorithm/tree/8e00a8ef02820454e02553e4af3f2ab597122455). Review provenance, security and behavior on future updates. The checker has renderer-dependent limitations; creative quality improvements must be measured separately.
