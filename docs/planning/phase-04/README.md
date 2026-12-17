# 4.1 — Dashboard · A approved by Affan

Affan selected A on 17 December 2026. Goal progress and the most useful revision cue appear together on laptop, in that order on mobile. The primary action is always Add session. B and C are archived alternatives.

Fictional comparison fixture, separate from the approved sample S: 16 Dec Maths Algebra 90 min 4/5, 15 Dec English 60 min 3/5, 13 Dec Science 30 min 1/5. Total 180/600 min, 30%, 420 min short. The unequal durations make bar lengths comparable. In S all three bars will be equal. Dates are frozen for these mockups only.

## Dashboard behaviour

- Static SVG proposals, not interactive builds. Desktop 1280×720. Phone is a scrolling 320px-wide document. Pin Add session above the bottom safe area, reserve scroll clearance and maintain 44px targets. Keep the action visible within the first 640px. Header uses approved logo and theme behaviour. Add Study tools only when applicable. B/C include an optional desktop last-session summary.
- Goal text uses the actual floored percentage, bar fill caps at 100%. Edit goal opens in one tap. Replace shortfall with an icon plus completion text when reached.
- Bars start at zero, scale to the largest subject, show durations directly and sort by time then name. Wrap long labels and make every subject accessible. Include a text equivalent. Chart detail remains 4.7.
- Pair a due reminder with the lowest rating only when the subjects coincide. Keep the all-history lowest score and date after a recent session clears inactivity. When different, show separate labelled rows. If no reminders are due, use a neutral weakest-subject treatment. Keep all due reminders and ties reachable. Presentation details remain 4.8.
- First visit: keep 0 h, 10 h editable target, 0% and 10 h short. Replace empty analytics with “Log your first session to see how your time adds up” and a one-tap Load sample data action labelled fictional. Preserve SD2, including Dark-only eligibility. No invented low rating or overdue reminder. Show storage failure explicitly and avoid a fake fresh state.
- Verify 320×640, 1280×720, zoom, keyboard, default/active states, motion fallbacks and real shipped tnum during implementation. These are pending, not SVG test results.

## Sources and checks

DevForge 1a23ae6: AutoForge → UIForge. Used Impeccable layout/adapt/distill guidance and Unslop signs/steps/tokens via ui-craft (Unslop by Damir Sokolovsky, CC BY 4.0). One primary action, direct labels, no repeated metric tiles. Ran UI UX Pro Max search.py for chart comparison and touch targets. Retained the stricter Tally 44px rule. See [design system](../phase-03/3.6-design-system.md), [navigation](../phase-02/2.5-navigation.md) and [states](../phase-02/2.6-states.md).

Parsed and rendered all 12 SVGs using Python, librsvg and local DM Sans. Inspected a contact sheet of desktop Light and phone Dark for all three using Pillow. GitHub may substitute fonts. No live app audit or implementation.

[Visual references](visuals.md#view-41)
