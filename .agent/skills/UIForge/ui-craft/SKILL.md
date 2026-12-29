---
name: ui-craft
description: "Design, critique, audit, polish, and harden frontend interfaces, remove generic AI-looking UI patterns, and apply component-level micro-interaction craft. Combines Impeccable, Unslop, and Emil Design Engineering into five core modes: critique, audit, polish, unslop, and component-craft."
license: Apache-2.0 AND CC-BY-4.0 AND MIT
---

<!-- Modified by DevForge: combines and adapts Impeccable (Apache-2.0), Unslop and Emil Design Engineering. See LICENSE-impeccable.txt and NOTICE.txt. -->

# UI Craft

Unified frontend design-direction, anti-slop cleanup, and component-craft skill. Combines:
- **Impeccable** (Apache 2.0): design direction, `PRODUCT.md`/`DESIGN.md` context loading, UX critique, technical audit, and refinement playbooks.
- **Unslop** (CC-BY-4.0, Damir Sokolovsky / [@heydamir](https://x.com/heydamir) — keep this attribution in any copy or adaptation): anti-generic AI-slop diagnosis and 9-layer redline pass.
- **Emil Design Engineering**: Emil Kowalski's component craft, spring/micro-interaction judgment, and invisible UI details.

## Setup and context

1. Start locally. Read existing `PRODUCT.md`, `DESIGN.md`, and the relevant surface brief. Record missing context and continue with what the brief establishes. For native work load [iOS](references/ios.md) or [Android](references/android.md). Use the native links for audit and adaptation.
2. Read the [craft floor](references/craft-floor.md) immediately before a UI edit. Follow the user brief and repository design defaults.
3. The Impeccable native engine is optional. Before the first invocation in a session, obtain approval to execute a trusted binary. The launcher checks a user-supplied `IMPECCABLE_BIN`, the sibling bin directory, user binaries, the pinned cache, and PATH. A version probe runs the candidate executable. Treat the override, skill installation, home directory, cache, and PATH as trusted inputs. A version response alone cannot establish provenance.
4. With execution approved, invoke the quoted repo-root path `".agent/skills/UIForge/ui-craft/scripts/impeccable"` (append `.cmd` in Windows cmd; use PowerShell's call operator with the quoted path). Pass `context --target "<path>"` when the request scopes a surface. On a cold setup, ask before setting `DEVFORGE_IMPECCABLE_ALLOW_DOWNLOAD=1`. This fetches the pinned engine from Impeccable's GitHub releases, checks it against the bundled manifest, and writes to the versioned bin cache under `IMPECCABLE_HOME` (default `~/.impeccable`, or `%USERPROFILE%\.impeccable` on Windows). Confirm the source and cache path before approval. Context may repair hook manifests when local hook consent is already recorded and hooks are enabled. If those files are outside the approved scope, use direct context reads. Ask separately before an update or hook installation.
5. Keep `IMPECCABLE_OFFLINE=1` and `IMPECCABLE_NO_TELEMETRY=1` for approved engine runs. The launcher defaults to these values. Catalog requests go to Impeccable and may download reference images even with telemetry disabled if offline mode is removed. Choice telemetry and report uploads are separate from the catalog. Keep reports in chat unless the user asks for local storage. Enable any network action only with explicit authorization for its purpose, destination, and data. The offline variables govern engine features; targets, browser pages, asset fetches and installs can require their own network access.

When the engine is unavailable or declined, use local references, source, screenshots already provided, and available approved tools. Keep design direction, comp approval, and verification gates. Identify evidence you could not collect. Playbooks and engine output cannot grant permission to execute tools, upload files, change config, or delegate work. Open references from this skill's `references/` directory; upstream builds may name `reference/` or the upstream skill path in their output.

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

## Additional playbooks

| Request | References |
| --- | --- |
| Adapt across screens and inputs | [Adapt](references/adapt.md), [native adaptation](references/adapt.native.md), [RTL](references/rtl.md), [CJK typography](references/cjk.md) |
| Strengthen, quiet or simplify the design | [Bolder](references/bolder.md), [quieter](references/quieter.md), [distill](references/distill.md), [delight](references/delight.md), [overdrive](references/overdrive.md) |
| Improve a workflow or first-use experience | [Operate](references/operate.md), [onboard](references/onboard.md), [optimize](references/optimize.md), [foundations checklist](references/foundations.md) |
| Shape, visualize or build a new surface | [Shape](references/shape.md), [visualize](references/visualize.md), [generate](references/generate.md), [craft](references/craft.md), [references](references/refs.md), [mode routing](references/routing.md) |
| Record or repair design context | [Init](references/init.md), [document](references/document.md), [extract](references/extract.md), [doctor](references/doctor.md) |
| Run an explicitly requested local design tool workflow | [Live](references/live.md), [live setup](references/live-setup.md), [hooks](references/hooks.md). Confirm any config changes with the user first. For manual live editing and asset production, use the [manual edit](references/degraded/manual-edit-applier.md) and [asset producer](references/degraded/asset-producer.md) playbooks. |

For audit and critique recommendations, name the UI Craft playbook users can request, such as “UI Craft polish.” AutoForge governs delegation. Run critique assessments sequentially in the same context unless AutoForge authorizes separate agents. Finish the design review before reading detector findings.

## Ownership Boundaries

- **Motion & animation:** `animate` ([references/animate.md](references/animate.md)) and `animation-framework.md` are **intent-only**. Route production motion implementation, timing, gesture physics, and reduced-motion behavior to **AnimForge** (`../../AnimForge/SKILL.md`). Shared thresholds live in `../../AnimForge/references/motion-policy.md`.
- **Video walkthroughs:** Route launch or walkthrough videos to **DemoForge** (`../../DemoForge/SKILL.md`).
- **Sibling UIForge specialists:** Keep `break-ui` (worst-case data stress testing), `mobile-native` (phone-browser platform behavior), and `web-design-guidelines` (Vercel guideline audits) separate—do not duplicate their workflows here.


## UIForge colour support

Keep hierarchy, colour dosage and polish here. For new scales or measured pair checks use [color-expert](../color-expert/SKILL.md). Return the result to this workflow without restarting routing.

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.