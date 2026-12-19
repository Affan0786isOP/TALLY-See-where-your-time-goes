# v2.0 feasibility and decisions for review

Exploration only. None of these proposals authorizes provisioning, linking identities, sending records, enabling telemetry or collecting contact information. Keep the full local workflow available without enrolment. Each capability needs a separate product decision, a named maintenance owner and a funded operating ceiling before a pilot.

## X-01 Optional accounts

Keep account identity separate from the local profile ID and any study content. Evaluate delegated login against passkeys with recovery codes. The first adds an identity provider and its availability constraints. The second needs device enrolment, recovery support and a defensible loss policy. Prefer a disposable passkey prototype using fictional identities before choosing either.

The proposed account service sees an opaque user ID, credential public keys, device references, login times and connection metadata. Use recovery codes without contact details. A delegated alternative would expose the provider identity and require a separate review of requested claims.

Registration would create an opaque account reference and a device list. Require a separate choice of which profile to link, with an inventory and a cancel option. A shared device must present a profile picker after sign-out. Sign-out revokes credentials and clears cached remote data. Keep the original local copy unless explicitly erased. Account deletion must revoke sessions, stop queued uploads and show deletion progress through the published backup-retention period. Simulate account switching while a writer is offline and reject a queue for the wrong account.

## X-02 Encrypted synchronization

Depends on X-01 and stable versioned records, edit lineage, deletion markers and operation IDs. A portable replacement file cannot resolve concurrent edits. Prototype an encrypted operation log and bounded snapshots. Use a reviewed end-to-end encryption library, per-profile keys and a separate device credential. Require authenticated device approval or a user-held recovery key. Losing every trusted device and the recovery key would require starting over from a local copy. Password recovery alone must never unlock records.

The service would see opaque routing IDs, timing, sizes and device membership. Keep titles, dates, study details and record contents inside encrypted payloads. Exclude live timers, unfinished reviews, rescue copies and local Undo. Apply verified operations transactionally, deduplicate receipts and surface parallel edits or delete/edit conflicts for review. Keep both candidates until resolution. Revoke device access, rotate future keys and require re-enrolment after extended offline periods. Revocation cannot recover copies already downloaded.

Gate on a fictional two-device simulation with duplicate delivery, reordered writes, interrupted snapshot installation, lost credentials, device removal, clock changes and offline deletion. Fail closed on unknown schema. Require independent security and privacy review before real data.

## X-03 Calendar

Prefer a local iCalendar file as the first experiment. Preview selected exams or planned blocks, offer generic titles and omit notes, confidence and History. Use all-day dates for date-only exams and an explicit time zone for timed events. Show both sides of a daylight-saving transition in preview. Assign stable opaque event IDs and increment the sequence on edits. Warn that repeated imports can duplicate entries and exported files cannot be revoked.

A connected calendar adds token custody, provider review, retry costs and conflict handling. Defer until file usability is measured. If approved, request write access to a dedicated calendar only, persist the remote mapping, stop on scope changes and provide disconnect plus a separate confirmation to remove created events. Test re-import, cancellations, travel and denied permissions without contacting a provider.

## X-04 Native clients

| Approach | Offline state and migration | Timer behavior to verify | Ongoing cost |
| --- | --- | --- | --- |
| Installed web app | Versioned app shell with browser storage | Suspension, eviction and relaunch | Cache upgrade and engine QA |
| Packaged web client | Isolated sandbox with explicit validated import | Background scheduling and permission refusal | Signing, stores, bridge review and device matrix |
| Native implementation | Shared file contract and platform transaction adapter | Alarm lifecycle and reboot | Separate UI, accessibility and release teams |

Prototype installed web first. Require offline cold start and safe rollback across a schema update. Evaluate a wrapper only if physical-device suspension or accessibility evidence justifies it. Never assume a wrapper can read browser storage. Test export, preview, import and readback before offering to erase anything. Keep local-only operation independent of X-01.

## X-05 Assisted planning

Use the explainable local planner as the control. Compare a small offline model on fictional workloads only if users need more flexible explanations. Measure peak memory, latency, power and error rate on low-end hardware. Remote inference adds per-request cost, consent and retention risks. Defer it. This assessment does not implement or integrate the separate coach project.

For any future evaluation, present the exact input first. Prefer available minutes, anonymous subject labels and user-selected constraints. Exclude free text, raw History, identities and confidence by default. Validate proposals against time limits, rest days, deadlines and overlaps. Require explicit review before scheduling. Reject impossible plans and unsupported readiness predictions. Compare acceptance, corrections and missed constraints against the local control.

## X-06 Collaboration

Prefer user-reviewed aggregate exports until X-01, X-02 and abuse response are viable. For a pilot use a separate shared plan with expiring single-use invites. Owners grant and revoke access, editors propose changes and viewers read only the shared plan. Enforce membership on every operation. Keep personal sessions, streaks, confidence, contact lists and exam notes private. Never credit a participant for someone else's work.

Show recipients and fields before sharing. Include leave, block and report controls. Require explicit consent for the content attached to a report. Revoke outstanding invitations and rotate group keys on removal. Reject queued edits from removed devices. Test forwarded invites, coercive reminders, accidental sharing, owner departure and offline revocation. Require age-appropriate safeguards and staffed moderation before a pilot.

## X-07 Dependency and cost review

File export, installed web and local planning can be evaluated independently. Identity precedes remote sync. Sync plus a separate authorization and moderation service precedes shared editing. Calendar and inference each need independent opt-in and a vendor review. Withdrawing any consent stops its queue immediately and leaves other local workflows usable.

Use a monthly model with fictional inputs. Let N be active accounts, D devices per account, W writes per account per day, S average encrypted bytes per write and R retained days. Steady log storage is N × W × S × R bytes before replication and snapshots. Monthly downstream transfer is approximately 30 × N × W × S × (D − 1) bytes plus initial sync and retries. These are lower bounds. Budget uploads, snapshots and initial downloads separately.

| Scenario | N | D | W | S | R | Log bytes | Monthly downstream bytes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Local only | 0 | n/a | 0 | 0 | 0 | 0 | 0 |
| Small pilot | 100 | 2 | 10 | 2,000 | 30 | 60,000,000 (60 MB) | 60,000,000 (60 MB) |
| Stress model | 10,000 | 3 | 20 | 4,000 | 90 | 72,000,000,000 (72 GB) | 48,000,000,000 (48 GB) |

Price storage including replicas and backup retention, egress, read and write requests, login challenges, key management, monitoring, incident response, moderation hours, accessibility QA, signing and support separately. Add calendar retries and inference input/output charges only for consenting users. Obtain actual rates and test a retry spike before any commitment. If costs exceed the approved ceiling, stop enrolment and retain a path to export and delete. No advertising or sale of study data.
