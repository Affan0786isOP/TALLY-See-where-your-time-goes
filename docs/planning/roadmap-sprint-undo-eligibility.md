# Ordinary Undo evidence check

Check reset first, then known unfinished import/undo. Preserve the named recovery slot while an operation is unresolved, even after the original deadline. For ordinary Undo, require matching pointer and slot identity, known original half-open time window, no matching invalidation, no active timer and separately verified matching business states. Missing, unreadable or ambiguous evidence does not establish an empty profile or orphan.

18 focused tests passed. This is a pure eligibility candidate, not authorization to recover, acquire/release a lock, write, discard, sweep, restore or roll back. No compatibility guarantee for old tabs.
