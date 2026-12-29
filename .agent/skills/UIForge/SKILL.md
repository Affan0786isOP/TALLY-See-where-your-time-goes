---
name: uiforge
description: Route frontend design, UI craft, redesign, prototyping, stress testing, colour schemes, color palettes, dark mode, mobile web, library selection, website finishing, and interface audits to the smallest relevant nested specialist skill.
---

# UIForge

For component selection or implementation, use the [ComponentForge reuse guide](../AutoForge/references/componentforge.md) once per relevant task. Skip registry loading for unrelated work.

Lightweight composite entrypoint for DevForge's frontend design and engineering skills. Fourteen specialist skills are nested beneath this directory; load only the selected nested `SKILL.md` and the references it explicitly requires.

Follow `.agent/rules/frontend-design-defaults.md` and existing project constraints across all UIForge specialists.

## Specialist Skill Index

| Specialist | Invoke when | Mode & boundary |
|---|---|---|
| [`ui-craft`](ui-craft/SKILL.md) | Designing, critiquing, auditing, polishing, hardening, removing AI slop, or applying component-level micro-interaction craft | Unified skill (`critique`, `audit`, `polish`, `unslop`, `component-craft`) |
| [`ui-ux-pro-max`](ui-ux-pro-max/SKILL.md) | Searching design-system intelligence, product palette examples, typography, charts, or stack-specific UX guidance | Searchable reference; does not override user brief |
| [`color-expert`](color-expert/SKILL.md) | Choosing or comparing colour schemes, color palettes, gradients, OKLCH ramps, chart colours, token systems, image sampling or contrast calculations | UI colour decisions only. Skip for applying a known token, theme switching or unrelated layout edits. |
| [`landing-page-design`](landing-page-design/SKILL.md) | Creating or refining landing pages, hero sections, or marketing visual rhythm | Page-level structure & conversion |
| [`visual-redesign`](visual-redesign/SKILL.md) | Redesigning an existing interface while preserving features, behavior, data, and brand | Behavior-preserving incremental redesign |
| [`prototype`](prototype/SKILL.md) | Comparing functional UI variants in a picker or inspecting reachable states of an existing component in a local workbench | Explicit opt-in only |
| [`pixel-perfect`](pixel-perfect/SKILL.md) | Recreating a UI from supplied screenshots or visual references | Explicit opt-in only |
| [`apple-design`](apple-design/SKILL.md) | Building or reviewing Apple-style direct manipulation, depth, typography, and restraint | Interaction & material principles |
| [`break-ui`](break-ui/SKILL.md) | Stress-testing a component or screen with worst-case data and edge cases | Request-driven adversarial testing |
| [`dark-mode-engineering`](dark-mode-engineering/SKILL.md) | Designing dark themes, preventing theme flash, or auditing dark-mode contrast | Dark-mode implementation & audit |
| [`mobile-native`](mobile-native/SKILL.md) | Fixing phone-browser behavior, touch targets, safe areas, overscroll, or viewport units | Platform/hardware concerns only |
| [`pick-ui-library`](pick-ui-library/SKILL.md) | Choosing a frontend library (charts, tables, DnD, command menus, etc.) | Only when user asks for or authorizes a library choice |
| [`website-polish`](website-polish/SKILL.md) | Site-wide finishing checklist: error surfaces, scrolling, browser integration, utilities, print and sharing | Feature selection and verification; delegates specialist work |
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

**Direct invocation** — route through `AutoForge` once for approval and verification. In an active workflow, do not re-enter AutoForge. Use `AgentForge` only for authorized, supported delegation.