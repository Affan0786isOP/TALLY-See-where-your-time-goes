# Provenance

Upstream: https://github.com/EL4CTEO/fast-anything

Pinned source commit: `632f1fbcca5edff8f648c0db286e7555765ccf95` (release v3.2.0, previously v1.6.0 at `029942b822119bdbcb8a7762c59d257aec026a51`). The Markdown references adapt the upstream V3 agent workflow and runtime documentation. Runtime sources, binaries, upstream skill entrypoints, plugin manifests and MCP configuration remain upstream.

The dedicated smoke workflow builds the pinned source separately and uses the upstream synthetic Python and TypeScript workloads with DevForge-written Rust port fixtures. It checks CLI integration, replay, the fallback switch and rollback. Application performance and agent behavior require separate evidence.

Upstream declares MIT OR Apache-2.0. DevForge elects the MIT option for the adapted material and retains the complete [MIT notice](LICENSE-MIT). See the root source register, import manifest and third-party notices. The rewrite-rs specialist map and its BSD-3-Clause notice have separate provenance.
