---
name: website-polish
description: Audit, plan or implement a site-wide website finishing pass across error pages, recovery, scrolling, browser integration, utilities, print and sharing. Use for website polish, website finishing or a production UI completeness checklist; not for isolated component styling, SEO-only audits or redesigns.
---

# Website Polish

Own the cross-site finishing inventory, feature selection and acceptance evidence. Preserve the approved visual design and existing product behaviour. Use native platform capabilities first; this is a framework-agnostic workflow, not a component library.

## Scope and selection

- **Core:** review error/recovery states (404, 500, offline and connection failure where applicable), loading/feedback, native scrolling, keyboard and responsive access, reduced motion, favicon and applicable metadata. A review does not imply installing every feature.
- **Recommended when useful:** scrollbar styling, scroll progress, back-to-top, text selection styling, adaptive favicon, branded print, share dialog, image viewer/lightbox and tooltips.
- **Optional with a demonstrated purpose:** custom interactive scrollbar, custom context menu and keyboard shortcuts, pull-to-refresh, overscroll effects, page transitions, glass navigation and easter eggs. Theme support follows the product brief. Never add a feature merely to complete a checklist.
- **Adjacent owners:** SEO/GEO, sitemap, robots.txt and JSON-LD belong to RankForge; security/privacy and broad engineering quality belong to QualityForge. Motion implementation belongs to AnimForge. Record gaps and hand off only the separately authorized work; do not silently expand the task.

## Workflow

1. Identify page types, framework/hosting capabilities, browser/device targets, supported themes, existing components, and approved scope. Inspect actual routes and rendered states.
2. Inventory each applicable feature as present, missing, defective, not applicable or not verified; include evidence and impact. Audit requests are read-only. For planning or implementation, select only justified changes; get approval for consequential behaviour or scope changes not already authorized.
3. Load only the applicable reference below and the named existing specialist guidance it points to. Reuse the [ComponentForge handoff](../../AutoForge/references/componentforge.md) once if component implementation is relevant. Avoid parallel competing roadmaps, new dependencies without justification, or re-entering AutoForge.
4. Implement narrowly against the existing design system. Preserve native navigation, zoom, text selection, keyboard equivalents and user data. Keep real error semantics; do not add persistent caching or intercept browser gestures without assessing consequences.
5. Verify selected features using [verification](references/verification.md); distinguish source inspection, automated checks and live browser/device evidence. Report remaining gaps and intentional omissions.

## Reference selection

| Need | Read |
| --- | --- |
| Error pages and recovery | [error-recovery](references/error-recovery.md) |
| Scroll controls, navigation and gestures | [scroll-and-navigation](references/scroll-and-navigation.md) |
| Favicon, selection, context menu, keyboard shortcuts | [browser-integration](references/browser-integration.md) |
| Loading, share, lightbox, tooltips and optional delight | [utilities-and-interactions](references/utilities-and-interactions.md) |
| Print and social previews | [print-and-sharing](references/print-and-sharing.md) |
| Acceptance evidence | [verification](references/verification.md) |

For isolated component polish use [UI Craft](../ui-craft/SKILL.md); for mobile-browser problems use [Mobile Native](../mobile-native/SKILL.md); for theme engineering use [Dark Mode Engineering](../dark-mode-engineering/SKILL.md). Do not invoke all owners by default.

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge. Respect the target's invocation and approval boundaries.
