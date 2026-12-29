# Rust decisions with local project evidence

Use the relevant section when the pinned specialist is unavailable. Start with the effective workspace and member manifests, lockfile, existing tests, CI targets and project conventions. Report what you verified locally. If the decision depends on a missing ABI specification or an exact upstream procedure, obtain that material before relying on it.

## Unsafe and FFI

- Prefer a safe implementation. Where unsafe code is necessary, describe the caller's obligations and the implementation's invariants at the smallest unsafe boundary. Check pointer provenance, alignment, initialization, bounds, lifetime and aliasing for every access. For raw slices, check size arithmetic and zero-length pointer requirements. Validate what the boundary can observe and document what the caller must guarantee.
- Review layout and ABI against the foreign declaration using explicit ABI and suitable `repr(C)` types. Define null, length, encoding, error and panic handling. Document allocation ownership and provide release through the allocating side. Audit callback lifetime, threading and teardown before making a wrapper `Send` or `Sync`.
- Exercise invalid inputs and ownership transitions through the actual bridge. Use existing Miri, sanitizer or target checks where supported and applicable. Review the safety argument even when those tests pass.

## Async cancellation

- For each `.await`, identify what dropping the future after that suspension point can leave behind. Include partial writes, moved resources, acquired permits and children. Keep commit steps synchronous where practical, use explicit rollback or idempotent retries for external effects, and avoid holding blocking locks across awaits.
- Check timeout and selection behavior with the project's actual runtime. Join or explicitly cancel and drain owned tasks as appropriate. Exercise cancellation at the relevant boundaries with deterministic coordination. Verify cleanup, resource release and preservation of completed work.

## Errors and panics

- Preserve actionable failure categories at the API boundary. Return `Result` for expected failures, add context at the operation that can fail, and retain the underlying source. Use typed errors when callers need to recover differently. Match the project's error and logging conventions and keep sensitive values out of reports.
- Reserve panics for violated invariants and check panic behavior at foreign boundaries, task boundaries, and the configured panic strategy. Test failures, including partial operations and retries, with the same care as successful calls.

## Port parity

- Define the seam before changing it. Record return values, errors, ordering, observable state and intentional quirks using the source implementation as the oracle. Check integers and overflow, floating-point equality, text encoding and boundary conventions. Preserve public signatures and rollout constraints.
- Compare old and new implementations over independent fixture inputs and adversarial boundary cases that are appropriate for the project. Check side effects as well as returned values. Keep the original implementation available for rollback and exercise fallback under both missing and disabled native code when using a bridge.

## Performance and compatibility

- Reproduce the bottleneck with a finite representative workload. Start from release builds and measure the end-to-end path, including allocations, boundary copies, startup and I/O where relevant. Keep hardware, inputs and build options comparable. Repeat the original run to estimate noise, then compare the change with the same checks and report sample counts and uncertainty.
- Use the project's existing benchmark harness, including Criterion if present, for focused measurements. A microbenchmark can explain the change. Verify the application result against its performance target with unchanged output and independent parity checks.
- For workspace or feature changes, inspect inherited package fields and resolver behavior. Test default, required feature sets and supported targets, including `no_std` where promised. Use the declared `rust-version` to verify the minimum supported compiler. For an edition upgrade, check affected members, existing lint and migration guidance, dependency constraints and CI before changing compatibility guarantees.
