---
name: uiforge
description: Route frontend design, UI craft, redesign, prototyping, stress testing, dark mode, mobile web, library selection, and interface audits to the smallest relevant nested specialist skill.
---

# UIForge

Lightweight composite entrypoint for DevForge's frontend design and engineering skills. Twelve specialist skills are nested beneath this directory; load only the selected nested `SKILL.md` and the references it explicitly requires.

Follow `.agent/rules/frontend-design-defaults.md` and existing project constraints across all UIForge specialists.

## Specialist Skill Index

| Specialist | Invoke when | Mode & boundary |
|---|---|---|
| [`ui-craft`](ui-craft/SKILL.md) | Designing, critiquing, auditing, polishing, hardening, removing AI slop, or applying component-level micro-interaction craft | Unified skill (`critique`, `audit`, `polish`, `unslop`, `component-craft`) |
| [`ui-ux-pro-max`](ui-ux-pro-max/SKILL.md) | Searching design-system intelligence, palettes, typography, charts, or stack-specific UX guidance | Searchable reference; does not override user brief |
| [`landing-page-design`](landing-page-design/SKILL.md) | Creating or refining landing pages, hero sections, or marketing visual rhythm | Page-level structure & conversion |
| [`visual-redesign`](visual-redesign/SKILL.md) | Redesigning an existing interface while preserving features, behavior, data, and brand | Behavior-preserving incremental redesign |
| [`prototype`](prototype/SKILL.md) | Comparing functional UI variants in a picker or inspecting reachable states of an existing component in a local workbench | Explicit opt-in only |
| [`pixel-perfect`](pixel-perfect/SKILL.md) | Recreating a UI from supplied screenshots or visual references | Explicit opt-in only |
| [`apple-design`](apple-design/SKILL.md) | Building or reviewing Apple-style direct manipulation, depth, typography, and restraint | Interaction & material principles |
| [`break-ui`](break-ui/SKILL.md) | Stress-testing a component or screen with worst-case data and edge cases | Request-driven adversarial testing |
| [`dark-mode-engineering`](dark-mode-engineering/SKILL.md) | Designing dark themes, preventing theme flash, or auditing dark-mode contrast | Dark-mode implementation & audit |
| [`mobile-native`](mobile-native/SKILL.md) | Fixing phone-browser behavior, touch targets, safe areas, overscroll, or viewport units | Platform/hardware concerns only |
| [`pick-ui-library`](pick-ui-library/SKILL.md) | Choosing a frontend library (charts, tables, DnD, command menus, etc.) | Only when user asks for or authorizes a library choice |
| [`web-design-guidelines`](web-design-guidelines/SKILL.md) | Auditing frontend source files against Vercel Web Interface Guidelines | Read-only unless fixes are explicitly requested |

## Explicit Exclusions

- **Motion & animation implementation:** Route to `AnimForge` (`.agent/skills/AnimForge/SKILL.md`).
- **Browser screenshot-inspect loops:** Route to `screenshot-driven-ui` (`.agent/skills/screenshot-driven-ui/SKILL.md`).
- **Image & brand-kit generation:** Route to `imagegen-frontend` and `brandkit-gen`.
- **Sonner toast troubleshooting:** Route to `ask-sonner`.

## Direct Specialist Invocation

All nested specialist names and frontmatter are preserved so they remain independently invocable.


## Optional creative direction

For genuinely open visual choices, CreativeForge may contribute a project-grounded concept before UI craft. UIForge retains accessibility, responsive behavior, design tokens, approved palettes (including explicit Fibonacci requests), pixel-perfect recreation and implementation. Unslop remains the diagnostic/refinement workflow.

## DevForge Orchestration (Mandatory)
- When this skill is invoked directly, invoke the `AutoForge` skill first to route the task through DevForge's central workflow, approval gates, and verification standards.
- If invoked within an already active AutoForge workflow, do not re-enter AutoForge; continue within that workflow. This prevents recursive orchestration.
- `AgentForge` is used only when AutoForge determines that subagents are actually needed. Do not invoke AgentForge for single-agent work.
