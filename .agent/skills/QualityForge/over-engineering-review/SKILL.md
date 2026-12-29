---
name: over-engineering-review
description: Evaluate whether a proposed design or implementation adds complexity beyond the requirements it serves. Use for an architecture review, a potentially oversized diff, or a targeted simplification assessment.
---

# Over-Engineering Review

Establish the problem, acceptance criteria and operating constraints. For a change review, pin the base and the proposed revision. For an existing design, agree on the component and the callers in scope.

Trace the ordinary request or operation from its public entry point to the state it reads or changes. Include error handling, retries, compatibility obligations, and ownership boundaries that affect the decision. Note the files and interfaces that maintainers must change together for an ordinary update.

For each piece of complexity under review, identify the current requirement it serves and the concrete consequence of taking it away. Look for configuration with only one supported choice, abstractions whose callers still rely on implementation details, and parallel representations that must stay synchronized. Compare the existing approach with the smallest design that preserves required behavior. Where the need is uncertain, label the missing evidence and leave the question open.

Prioritize by the work a simplification saves and the behavior it could disturb. Separate immediate changes from future opportunities. Preserve boundaries and extension points with current callers, explicit requirements or demonstrated operating needs.

## Deliverable

Start with the overall assessment. List specific findings by importance, with a source location, maintenance consequence, proposed simplification, and the behavior or checks that must survive it. If the reviewed complexity has a demonstrated purpose, explain that purpose. Report the comparison scope and remaining uncertainties. Apply changes only when the user authorizes implementation.

If called directly, route through `AutoForge` once. In an active workflow, do not re-enter AutoForge.