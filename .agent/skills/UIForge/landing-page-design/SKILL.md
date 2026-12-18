---
name: landing-page-design
description: "Create or refine distinctive, high-quality landing pages and hero/marketing sections. Use for page-level structure, hero composition, visual rhythm, and conversion-focused presentation."
---

## Landing Page Design

Unified architecture for building Awwwards/FWA-tier landing pages and high-impact web sections.

## When to Use & Routing

Evaluate what part of the landing page is being built or redesigned, and consult the appropriate reference file:

1. **Hero Section Development & Extraction**
   - **Scope:** First-screen experience, viewport-scale typography, visual direction from reference images, dominant focal points, and hero layout architectures (Split Editorial, Massive Type, Kinetic Canvas, Card Cloud, Minimal Monolith, Asymmetric Grid).
   - **Reference File:** Read [hero.md](references/hero.md) for full blueprints, CSS rules, and quality gates.

2. **Below-The-Fold Sections & Full-Page Choreography**
   - **Scope:** Feature showcases, social proof & testimonials, pricing comparison tables, process/how-it-works flows, case study carousels, stat counters, visual break sections, and conversion CTA footers.
   - **Reference File:** Read [sections.md](references/sections.md) for architectural blueprints, rhythm rules, and section transition diffs.

3. **Full Landing Page Projects**
   - Start with [hero.md](references/hero.md) to establish typography scale, color tokens, and focal points.
   - Proceed sequentially with [sections.md](references/sections.md) to build subsequent sections following the page-level rhythm and pacing guidelines.

## Core Universal Invariants
- **No AI Slop / Generic Grids:** Avoid defaulting to a standard 3-card equal-height grid with centered icon + bold heading + paragraph. Choose asymmetry when it clarifies hierarchy; equal or repeated layouts remain valid when they make genuinely parallel content easier to compare.
- **Coherent Color System:** Start with one product-appropriate accent and a coherent neutral ramp; define enough tonal values for accessible text, surfaces and borders. Semantic status colors may be added when the interface needs them. Do not treat this as a limit on the number of tonal values, and do not add unrelated hues or gradients for decoration.
- **Viewport Typography:** Hero headings use viewport-relative units (clamp(...)) to ensure monumental scale without overflowing.
- **Content Precedence:** Use verified product content and real evidence where available. For prototypes, use clearly labelled illustrative placeholders. Never fabricate customer logos, testimonials, metrics, performance claims or endorsements.


---


Apply the repository-wide frontend defaults in `.agent/rules/frontend-design-defaults.md`. Follow the user brief, existing product constraints and behavior-preservation requirements before stylistic preferences.


## DevForge Orchestration (Mandatory)
- When this skill is invoked directly, invoke the `AutoForge` skill first to route the task through DevForge's central workflow, approval gates, and verification standards.
- If invoked within an already active AutoForge workflow, do not re-enter AutoForge; continue within that workflow. This prevents recursive orchestration.
- `AgentForge` is used only when AutoForge determines that subagents are actually needed. Do not invoke AgentForge for single-agent work.
