# Tally · Planning catalogue

[Stage index](../README.md) · [Brief](../COMPETITION-BRIEF.md) · [Signatures #44–45](../../AI_CHAT.md)

## Planning status

Phases 1–9 signed. **Stage 3 underway privately.** Stage 2 awaits green CI. Use the stage index for work selection. This page is a lookup table.

| Phase | Contracts |
| --- | --- |
| 1 Requirements | [1.1 problem statement](phase-01/1.1-problem-statement.md) · [1.2 mandatory features](phase-01/1.2-mandatory-features.md) · [1.3 scoring strategy](phase-01/1.3-scoring-strategy.md) · [1.4 bonus features](phase-01/1.4-bonus-features.md) · [1.5 acceptance tests](phase-01/1.5-acceptance-tests.md) · [1.6 final scope](phase-01/1.6-final-scope.md) |
| 2 Product | [2.1 target audience](phase-02/2.1-target-audience.md) · [2.2 user journeys](phase-02/2.2-user-journeys.md) · [2.3 information architecture](phase-02/2.3-information-architecture.md) · [2.4 components](phase-02/2.4-components.md) · [2.5 navigation](phase-02/2.5-navigation.md) · [2.6 states](phase-02/2.6-states.md) |
| 3 Brand | [3.1 identity](phase-03/3.1-identity.md) · [3.2 logo](phase-03/3.2-logo.md) · [3.3 palette options](phase-03/3.3-palette-options.md) · [3.4 typography](phase-03/3.4-typography.md) · [3.5 themes](phase-03/3.5-themes.md) · [3.6 design system](phase-03/3.6-design-system.md) |
| 4 Interface | [4.1 dashboard](phase-04/README.md) · [4.2 session entry](phase-04/4.2-session-entry.md) · [4.3 history](phase-04/4.3-history.md) · [4.4 actions](phase-04/4.4-actions.md) · [4.5 filters](phase-04/4.5-filters.md) · [4.6 goals](phase-04/4.6-goals.md) · [4.7 analytics](phase-04/4.7-analytics.md) · [4.8 alerts](phase-04/4.8-alerts.md) · [4.9 tools](phase-04/4.9-tools.md) · [4.10 responsive](phase-04/4.10-responsive.md) · [4.11 motion](phase-04/4.11-motion.md) |
| 5 Logic | [5.1 session model](phase-05/5.1-session-model.md) · [5.2 input validation](phase-05/5.2-input-validation.md) · [5.3 rolling week](phase-05/5.3-rolling-week.md) · [5.4 subject analytics](phase-05/5.4-subject-analytics.md) · [5.5 weakest subject](phase-05/5.5-weakest-subject.md) · [5.6 neglected subjects](phase-05/5.6-neglected-subjects.md) · [5.7 weekly goal](phase-05/5.7-weekly-goal.md) · [5.8 smart alerts](phase-05/5.8-smart-alerts.md) · [5.9 bonus logic](phase-05/5.9-bonus-logic.md) · [5.10 persistence](phase-05/5.10-persistence.md) |
| 6 Technical | [6A contracts](phase-06/6A-contracts.md) · [6B technical plan](phase-06/6B-technical-plan.md) |
| 7 QA | [7A verification](phase-07/7A-verification.md) · [7B qa plan](phase-07/7B-qa-plan.md) |
| 8 Submission | [8A delivery](phase-08/8A-delivery.md) · [8B submission plan](phase-08/8B-submission-plan.md) |
| 9 Implementation | [9A implementation](phase-09/9A-implementation.md) · [9B implementation plan](phase-09/9B-implementation-plan.md) · [9C team, tools and context](phase-09/9C-team-and-context.md) |

## Decision ownership

- Affan owns 3.1–3.5 and 4–5, rights, visibility, release authority and submission. Claude owns 1–2, 3.6 and 6–9, PR review and verification. Implementation uses the model team in [9C](phase-09/9C-team-and-context.md) (Astra orchestrator; Sonnet, Sol, Terra, Hydrogen, subagents; Opus audits) after an explicit start.
- The supplied brief defines competition requirements. Official rules take precedence. Product choices and internal QA targets are recorded separately. Use the latest explicit owner decision over an archived proposal.
- For 6–9, A reconciles B with the selected interface and logic. Keep B for independent constraints and A for concrete bindings. 9A §9.6 is the sole implementation prompt. Use 9B for branch and release policy.
- Keep references and tool provenance for the 8B disclosure ledger. Use DevForge where applicable. Record actual use, including consultations. Preserve archived designs and history for review.
