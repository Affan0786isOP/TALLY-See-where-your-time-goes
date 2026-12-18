# Native-Capability-First Skill Design

When creating, editing, auditing, consolidating, replacing, or removing a DevForge skill, follow the canonical [Native-Capability-First Skill Design guideline](../../docs/skill-design-guidelines.md).

Use verified capabilities from the active AI environment instead of duplicating generic instructions. Preserve DevForge-specific policies, specialist expertise, authorization and safety boundaries, and unique functionality. Prefer one authoritative policy owner, progressive loading, portable fallbacks, and validation of all dependencies and mirrors.

Do not delete or shorten a skill solely because part of its workflow is native or because a smaller file is preferred. Inspect its consumers and preserve valuable behavior before changing its architecture.
