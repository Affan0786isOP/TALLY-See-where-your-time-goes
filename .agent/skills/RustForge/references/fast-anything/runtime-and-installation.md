# Runtime and compatibility

Inspected upstream source: [fast-anything 029942b8](https://github.com/EL4CTEO/fast-anything/tree/029942b822119bdbcb8a7762c59d257aec026a51), Cargo package version 1.6.0, Rust build minimum 1.88. The pin identifies reviewed source, not a claim that this version is published or that all environments are compatible.

## Discover first

Check the existing executable with `fast-anything --version`, `doctor`, `languages`, and command help. For MCP, discover the actual registered tools and their schemas; do not assume a host has MCP or terminal access. Prefer the suitable native interface already available. Use explicit target paths and the same project/worktree for every step. If the runtime cannot be verified or installed with authorization, fall back to the existing specialists and native tools; do not pretend execution succeeded.

## Optional provisioning

Do not install globally, register MCP, download executables or run arbitrary install scripts merely because RustForge is activated. If the user authorizes provisioning, review the upstream source, lockfile, dependencies and platform requirements first. A reproducible source installation into an approved isolated tool directory can use:

```sh
cargo install --locked --git https://github.com/EL4CTEO/fast-anything --rev 029942b822119bdbcb8a7762c59d257aec026a51 --root <tool-directory>
```

Use the resolved binary and record its version, revision/provenance, Rust toolchain, runtime and target OS/architecture. If a verified published release is preferred, pin its exact version and verify its provenance and integrity; do not assume a package version corresponds to this commit. Upstream also documents an npm distribution; it is not a required dependency or automatically installed. Review `rust-supply-chain` for material dependency/security decisions. Do not bypass missing compiler, SDK or permissions. DevForge's skill packaging never installs this runtime.

## Supported upstream routes

| Source | Bridge / constraint |
|---|---|
| Python 3.10+ | PyO3 |
| Node.js 22+ / TypeScript, supported Bun or Deno execution | napi-rs; not arbitrary browser-only JavaScript |
| Ruby 3.3+ | Fiddle |
| Java 22+, Kotlin/JVM with JDK 22+ | FFM API |
| Go 1.22+ | cgo or Windows syscall |
| PHP 8.1+ | FFI extension |
| C / C++ | typed C ABI, supported compiler |
| C# / .NET 8+ | P/Invoke |
| R 4.0+ | native C interface |
| PowerShell 7+ / Windows PowerShell 5.1 | compiled C# bridge |

Check `doctor` and `languages` on the actual machine rather than treating the table as a compatibility guarantee. Android ART is profiling/evidence only, not a supported automatic Rust port. Swift, browser-only JavaScript and Dart do not gain automatic porting through this integration. Existing Rust code uses RustForge's native performance route.

## MCP versus CLI

The upstream stdio server runs via `fast-anything mcp`; register it only through the user's approved host configuration. Use discovered tools `fast_doctor`, `fast_languages`, `fast_scan`, `fast_port`, `fast_verify`, `fast_enable`, `fast_disable`, `fast_bench`, `fast_report`, `fast_status` as appropriate. The pinned MCP interface has no `fast_check` or scan-explain tool; the CLI supplies these. Never set force. If the CLI is inaccessible, report the unavailable final check and do not claim release acceptance. A host without either interface uses the ordinary porting route.

Sources: [CLI](https://github.com/EL4CTEO/fast-anything/blob/029942b822119bdbcb8a7762c59d257aec026a51/src/main.rs), [MCP](https://github.com/EL4CTEO/fast-anything/blob/029942b822119bdbcb8a7762c59d257aec026a51/src/mcp.rs), [languages](https://github.com/EL4CTEO/fast-anything/blob/029942b822119bdbcb8a7762c59d257aec026a51/docs/LANGUAGES.md), [Cargo manifest](https://github.com/EL4CTEO/fast-anything/blob/029942b822119bdbcb8a7762c59d257aec026a51/Cargo.toml).
