# Versioned profile rollout · proposal only

**Interim:** Keep existing storage and ship only separately reviewed mitigations that refuse after an observed peer change. This needs no migration, but simultaneous/missed events, ordinary repair and old app copies are not globally fenced. Keep durable Focus-to-History and Restore/Undo blocked.

**Recommended to prototype:** A separate versioned profile, with distinct storage keys or a separately approved origin. Test fixed old v1.2.1 App Add, repair and Clear all while a new candidate already has durable records. Use verified new/old identities and require that tested old behavior never mutates candidate bytes. Same-origin isolation does not protect against full-origin data clearing, unexpected old code or account sharing.

Any actual transition needs a separate review: offer a verified explicit copy or compatible backup/import, display source and destination/counts, leave old data unchanged, and switch only after durable destination readback. Refuse a nonempty/conflicting target unless a separately reviewed preview covers it. Do not auto-copy, auto-merge new legacy edits, or tell the user recent old-tab records were imported. Rollback retains the new profile; old builds cannot see new edits, and transfer back is explicit rather than a silent overwrite.

**Not a fence:** “Reload all tabs” helps but cannot prove a suspended, cached or offline old copy stopped. It is not a sufficient basis for activating persistent Focus or Restore. No migration, production wiring, deployment, visibility change, or restore authorisation in this proposal.

Before implementation/release: prove actual App Add/edit/delete/goal/theme/exams/sample operations with durable acknowledgements and kept drafts at limits in all supported engines; same-origin old/new interleavings and reset/repair; identity receipts at editor-open and rechecks after waiting; interrupted explicit copy/import, rollback, and reload recovery; fresh source and destination observers; unavailable storage or timeout; physical phone, keyboard and existing consent gates. Generic S0, fictional transactions, real legacy detection and the live app release are separate claims.
