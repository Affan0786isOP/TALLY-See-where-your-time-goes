---
name: animforge
description: Route animation and motion tasks to the smallest relevant specialist skill for implementation, discovery, review, performance, motion reduction, or scroll choreography. Load only the selected skill and its task-relevant references.
---

# AnimForge

A lightweight composite entrypoint for the DevForge motion skill family. The nine specialist skills and their supporting files are nested beneath this directory; this file routes to them without duplicating their instructions. The shared rules and cross-skill exceptions live in [motion-policy.md](references/motion-policy.md); consult it whenever a task needs shared timing, accessibility, property, or performance decisions.

**Do not preload the specialist skills.** Identify the user's goal and target platform, select the smallest useful skill set, then read only the selected nested `SKILL.md` files and the references they explicitly require. Specialist entrypoints live at `AnimForge/<specialist>/SKILL.md`.

## Specialist skill index

| Specialist | Invoke when | Mode and boundary |
|---|---|---|
| [`animation-engineering`](animation-engineering/SKILL.md) | Building or implementing component animations, transitions, gestures, springs, micro-interactions, or native/web motion | Implementation; routes by platform and stack |
| [`animation-performance`](animation-performance/SKILL.md) | Web motion is janky, drops frames, stutters, or needs browser rendering-pipeline diagnosis | Web performance diagnosis and recommendations; not React Native thread diagnosis |
| [`animation-vocabulary`](animation-vocabulary/SKILL.md) | The user describes an effect but wants its correct motion term | Naming and explanation only |
| [`find-animation-opportunities`](find-animation-opportunities/SKILL.md) | Finding places in an existing interface where motion would genuinely help | Read-only discovery; proposes, does not implement |
| [`improve-animations`](improve-animations/SKILL.md) | Auditing existing motion and producing a prioritized improvement plan | Audit/planning is read-only on application source; an explicit `execute <plan>` is a separate delegated implementation workflow |
| [`remove-animations`](remove-animations/SKILL.md) | Reducing over-animation or deleting motion that has no user benefit | Subtractive implementation only; never adds or retunes motion |
| [`review-animations`](review-animations/SKILL.md) | Reviewing a motion diff or implementation against explicit craft standards | Suggest `/review-animations`. Require explicit user invocation before loading or running it, including nested calls. Review only. |
| [`scroll-animations`](scroll-animations/SKILL.md) | Designing or implementing scroll-triggered or scroll-linked motion on the web, including cinematic films, layered stages, drawn paths and reels | Scroll-specific implementation; use its platform and accessibility checks |
| [`awwwards-motion`](awwwards-motion/SKILL.md) | The user explicitly asks for an award-caliber, editorial, immersive, or highly choreographed motion direction | Optional creative extension; not a default engineering requirement |

## Routing procedure

1. **Classify the job.** Distinguish creation, implementation, naming, discovery, audit/planning, review, performance diagnosis, subtraction, and scroll-specific behavior.
2. **Identify the platform.** Web, React Native/Expo, or another native stack changes the implementation route. Do not load platform references for a different stack. For React Native/Expo, use `animation-engineering` for implementation and thread/frame diagnosis; do not route native jank to the web-only `animation-performance` skill.
3. **Choose one primary specialist.** Start with the skill that owns the requested outcome. Add a second only when the task crosses a real boundary.
4. **Load references progressively.** Read the selected skill's `SKILL.md`; follow only the reference links needed for the actual platform, technique, or finding.
5. **Keep execution boundaries intact.** A read-only advisor must not implement. A reviewer must not silently fix code. A subtractive skill must not add or retune animations.
6. **Verify motion in context.** Check real interaction, reduced-motion behavior, responsiveness, performance, and the project's target browsers/devices where applicable.

## Fast routing rules

- **Build a new web or React Native animation or interaction:** `animation-engineering` (load only the matching platform references).
- **Web scroll effects:** `scroll-animations`; add `animation-engineering` only when general component or platform-specific implementation guidance is needed.
- **Audit/improve existing motion across a codebase:** `improve-animations` (read-only audit and plans). If the user wants a specific fix implemented now, route to `animation-engineering`; use `improve-animations execute <plan>` only when the user explicitly invokes an existing plan's execution workflow.
- **Find missing motion opportunities:** `find-animation-opportunities` only when the task is to identify currently static moments that may benefit from motion. If the request is to improve existing motion, use `improve-animations` instead.
- **Remove unnecessary motion:** `remove-animations` (edits only to delete/reduce and clean up).
- For a motion diff, offer `/review-animations` and wait for the user to invoke it.
- **Diagnose web dropped frames/rendering cost:** `animation-performance`. For React Native/Expo frame drops, UI-thread/worklet issues, or device-specific jank, use `animation-engineering` and its React Native reference.
- **Name an effect:** `animation-vocabulary`.
- **High-concept marketing/editorial choreography:** optionally add `awwwards-motion`, but only when the user wants that aesthetic.

Router acceptance examples live in [routing-smoke-tests.md](references/routing-smoke-tests.md).

## Conflict and overlap handling

- Do not run `improve-animations` and `remove-animations` as if they have the same authority. The former audits and plans broadly; the latter may implement only deletion/reduction.
- Do not ask `find-animation-opportunities` to modify code. It is read-only.
- Do not ask `review-animations` to fix the findings it reports. Hand implementation to `animation-engineering` or a suitable specialist after the review.
- `animation-performance` is web-only and diagnoses browser frame delivery; it is not the authority for whether an animation should exist or what its intended feel should be. React Native performance diagnosis belongs to `animation-engineering`.
- Treat `awwwards-motion` as an optional creative extension, not permission to override project architecture, accessibility, performance, or user intent.
- `find-animation-opportunities` is for additive discovery; `improve-animations` is for auditing/fixing existing motion; `remove-animations` is the only subtractive implementation skill. Do not substitute one for another.
- Never apply Awwwards-style choreography by default. Product UI should remain restrained unless the user asks for a more expressive direction.
- If two specialist rules appear to conflict, preserve accessibility and user intent first, then project constraints and the narrowest task-specific guidance. Explain material trade-offs rather than silently combining incompatible rules.

## Awwwards decision: retained as optional

`awwwards-motion` stays in DevForge because its choreography, implementation, and anti-pattern references provide useful specialist material for expressive landing pages and narrative sequences. It is deliberately excluded from the default path: load it only when the requested visual direction justifies the additional complexity. The ordinary motion workflow remains grounded in the shared [motion policy](references/motion-policy.md): purpose, restraint, performance, interruptibility, and reduced-motion support. Awwwards examples are optional inspiration, not acceptance criteria for ordinary product UI.

## Context budget

The index should remain the first and usually only file read for routing. Do not load the entire motion family. In most tasks, one specialist skill is sufficient; two is the normal upper bound unless the user explicitly requests a multi-stage audit or production workflow.


## Optional creative direction

Use CreativeForge only when motion concepts are genuinely open, not for animation fixes or prescribed references. AnimForge owns motion policy, timing, implementation, performance and reduced-motion verification.

**Direct invocation** — route through `AutoForge` once for approval and verification. In an active workflow, do not re-enter AutoForge. Use `AgentForge` only for authorized, supported delegation.

For reusable frontend animation runtimes and presets, reuse the owning workflow's [ComponentForge selection](../AutoForge/references/componentforge.md). Skip unrelated lookups.
