---
name: pixel-perfect
description: "Recreate a UI from supplied screenshots or visual references with high visual fidelity. Use when matching layout, typography, spacing, color, assets and responsive behavior is the primary goal."
---

## Pixel-perfect Replication

> This skill fires only when the user explicitly asks for pixel-perfect replication, exact reference matching, or invokes Pixel Perfect by name. The reference image is the specification. Your role is translator, not designer. Every visual decision - font size, spacing, color, radius, shadow, layout proportion - comes from the image, not from your preferences. This skill is strictly opt-in: activate it only when the user explicitly requests pixel-perfect replication, exact reference matching, or invokes Pixel Perfect by name. Merely supplying a screenshot, mockup, Figma export, design image, or website URL is not sufficient. For general redesign, inspiration, critique, or improvement, use the ordinary UIForge route.

---

## Required phases

Complete each phase and its quality gate before starting the next. Use the relevant section as you work.

1. [Image intake](references/replication.md#phase-1-image-intake). Classify the reference and establish the target.
2. [Deep extraction](references/replication.md#phase-2-deep-extraction). Record the seven layers before coding.
3. [Build](references/replication.md#phase-3-build). Build from the measured reference.
4. [Visual diff](references/replication.md#phase-4-visual-diff). Compare the result with the reference and verify the final gate.

Use [artistic asset guidance](references/replication.md#handling-artistic-assets-photographs-illustrations-textures) and [edge cases](references/replication.md#edge-cases) when they apply.

## UIForge colour support

Within an opted-in recreation, preserve the reference. For measured image samples only use [color-expert](../color-expert/SKILL.md). Return the result to this workflow without restarting routing.

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.