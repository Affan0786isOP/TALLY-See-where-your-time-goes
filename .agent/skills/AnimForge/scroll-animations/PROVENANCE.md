# Scrolltide AI Studio integration

- Upstream: https://github.com/scrolltide/ai-studio-skill
- Pinned commit: [c8f31ea93ee21ffc1531f7acdcc9a76d9775f062](https://github.com/scrolltide/ai-studio-skill/commit/c8f31ea93ee21ffc1531f7acdcc9a76d9775f062).
- Scope: adapted MIT instructions and eight engineering patterns, optional visual direction and checkpoint QA, modified MIT scrollshot.mjs. Original DevForge fixtures and CI.
- [Upstream dual license](https://github.com/scrolltide/ai-studio-skill/blob/c8f31ea93ee21ffc1531f7acdcc9a76d9775f062/LICENSE). The MIT notice is retained in [LICENSE-MIT](LICENSE-MIT).
- Excluded: library build files (except permissive index is also not copied), downloaded media, preview image, full-source template prompts, marketing/upsell, marketplace metadata, packaging scripts and lockfile tied to the restricted shelf.
- No automatic dependencies, MCP connection, vendor branding, template fetching or new top-level skill. The external template license prohibits redistribution as a library, even modified or private; this integration is patterns and QA only.
- DevForge adaptations: existing stack/native scrolling first, bounded lazy media, accessible static/reduced-motion baseline, optional expected-motion windows, reverse checkpoints, both reduced-motion viewports, optional WebKit, safer local file serving and argument validation. Source examples are not asserted production-ready.
