---
name: ui-craft
description: "Design, critique, audit, polish, and harden frontend interfaces, remove generic AI-looking UI patterns, and apply component-level micro-interaction craft. Combines Impeccable, Unslop, and Emil Design Engineering into five core modes: critique, audit, polish, unslop, and component-craft."
license: Apache-2.0 AND CC-BY-4.0
---

# UI Craft

Unified frontend design-direction, anti-slop cleanup, and component-craft skill. Combines:
- **Impeccable** (Apache 2.0): design direction, `PRODUCT.md`/`DESIGN.md` context loading, UX critique, technical audit, and refinement playbooks.
- **Unslop** (CC-BY-4.0, Damir Sokolovsky / [@heydamir](https://x.com/heydamir) — keep this attribution in any copy or adaptation): anti-generic AI-slop diagnosis and 9-layer redline pass.
- **Emil Design Engineering**: Emil Kowalski's component craft, spring/micro-interaction judgment, and invisible UI details.

## Setup & Context

1. **Project context:** Run `.agent/skills/UIForge/ui-craft/scripts/impeccable context` (or `.cmd` on Windows) once per session with `--target <path>` when available to load `PRODUCT.md`, `DESIGN.md`, and surface briefs. If the launcher is unavailable, read existing `PRODUCT.md` and `DESIGN.md` directly without inventing missing context.
2. **Craft floor:** Read [references/craft-floor.md](references/craft-floor.md) immediately before any UI edit.
3. **Repository defaults:** Follow `.agent/rules/frontend-design-defaults.md`, the user brief, and existing product constraints before stylistic preferences.

## Core Modes

Load only the references needed for the active mode:

| Mode | When to use | Primary references |
|---|---|---|
| **`critique`** | UX design review, heuristic scoring, or diagnosing what feels off | [references/critique.md](references/critique.md), [references/critique-rubric.md](references/critique-rubric.md) |
| **`audit`** | Technical quality checks (a11y, perf, responsive, contrast) | [references/audit.md](references/audit.md) (native: [references/audit.native.md](references/audit.native.md)) |
| **`polish`** | Final quality pass, hierarchy, typography, color, layout, hardening, or copy | [references/polish.md](references/polish.md), [references/typeset.md](references/typeset.md), [references/layout.md](references/layout.md), [references/colorize.md](references/colorize.md), [references/harden.md](references/harden.md), [references/clarify.md](references/clarify.md) |
| **`unslop`** | Generic AI-looking UI (glows, emoji labels, gradient text, template copy) | [references/signs.md](references/signs.md), [references/steps.md](references/steps.md), [references/tokens.md](references/tokens.md), [references/effects.md](references/effects.md), [references/visuals.md](references/visuals.md) (live URL: `scripts/snapshot.mjs`) |
| **`component-craft`** | Component polish, origin-aware popovers, micro-interactions, CSS transforms | [references/component-patterns.md](references/component-patterns.md), [references/animation-framework.md](references/animation-framework.md), [references/css-transforms-and-clip-path.md](references/css-transforms-and-clip-path.md), [references/performance-and-checklist.md](references/performance-and-checklist.md) |

For new surfaces or replacement visual worlds, also load [references/new-work.md](references/new-work.md) (and [references/new-work-world.md](references/new-work-world.md) or [references/new-work-comp.md](references/new-work-comp.md) as needed).

## Ownership Boundaries

- **Motion & animation:** `animate` ([references/animate.md](references/animate.md)) and `animation-framework.md` are **intent-only**. Route production motion implementation, timing, gesture physics, and reduced-motion behavior to **AnimForge** (`../../AnimForge/SKILL.md`). Shared thresholds live in `../../AnimForge/references/motion-policy.md`.
- **Video walkthroughs:** Route launch or walkthrough videos to **DemoForge** (`../../DemoForge/SKILL.md`).
- **Sibling UIForge specialists:** Keep `break-ui` (worst-case data stress testing), `mobile-native` (phone-browser platform behavior), and `web-design-guidelines` (Vercel guideline audits) separate—do not duplicate their workflows here.


## DevForge Orchestration (Mandatory)
- When this skill is invoked directly, invoke the `AutoForge` skill first to route the task through DevForge's central workflow, approval gates, and verification standards.
- If invoked within an already active AutoForge workflow, do not re-enter AutoForge; continue within that workflow. This prevents recursive orchestration.
- `AgentForge` is used only when AutoForge determines that subagents are actually needed. Do not invoke AgentForge for single-agent work.
