# Site-level error and recovery surfaces

Use the host/framework's existing error routing and boundary mechanisms; review [UI Craft hardening](../../ui-craft/references/harden.md) for shared state, network and accessibility guidance.

| Surface | Contract |
| --- | --- |
| 404 | Genuine missing resource response where hosting allows it; a working home or relevant navigation link. Test a direct unknown URL, not just a client link. |
| 500 | Generic safe message, useful next action, no internal stack trace or secrets. Render through the real server error path where supported; a client render boundary is not equivalent to HTTP 500. |
| Offline | Distinguish verified offline behaviour from a generic fetch failure. Offer retry and any genuinely available cached features; never promise offline content without evidence. |
| Connection error | Distinguish timeout or unreachable service from missing route, authorization or validation errors. Retry safe reads; do not automatically repeat non-idempotent writes. |

Static hosts and client-only apps may not control every HTTP response: document the host limit instead of faking a status. Avoid redirect loops. No blanket service-worker registration; assess cache versioning, invalidation, scope, updates and exposure of authenticated data before approving offline persistence. Preserve unsaved inputs where feasible.

Use the established design system and existing themes. Aim for a single viewport where content fits; allow vertical scrolling at small sizes, zoom and long translations. Omit nonfunctional custom scroll controls. Test direct navigation, failure/retry and recovery, and verify response status independently from visible copy.
