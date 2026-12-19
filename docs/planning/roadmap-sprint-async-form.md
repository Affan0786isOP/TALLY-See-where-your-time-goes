# Session form trial seam

Retain the synchronous save contract. A future guarded write intent may supply a bounded promise, keep the draft while busy, and reject as unconfirmed rather than saying aborted or saved. Suppress duplicate submits or accidental closes while unresolved, and restore controls with the draft intact on refusal. The caller, not the form, owns deadlines, discard decisions, retry fencing, late writes and the success announcement. No async writer is connected by this change.

48 focused form and existing Entry/Edit tests, scoped lint and whole candidate type checking passed. Covered keyboard activation, pending/double submit, no premature acknowledgment, refusal/rejection, deadline, and unmount. Browser checks of an actual guarded app writer remain NOT RUN.
