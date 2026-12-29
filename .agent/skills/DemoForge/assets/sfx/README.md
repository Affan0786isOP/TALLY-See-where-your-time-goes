# DemoForge SFX asset library

The pinned source manifest inventories 260 Kenney CC0 recordings. This repository snapshot tracks 9 of those files (the casino subset); the other 251 are intentionally restored into the run/CI workspace when needed rather than committed as binary assets.

## Restore and verify the complete inventory

Use the bundled restoration utility to download only missing clips from the pinned source commit. Every downloaded byte sequence is checked against its Git blob SHA-1 and expected size before writing; writes are atomic, and the written file is read and hashed again. The utility then performs a separate final pass over every manifest entry—including files that already existed.

```bash
# Show the current inventory without downloading.
python <skill-dir>/scripts/sync_sfx_assets.py --dry-run

# Restore every missing clip (the 251-file gap in this repository snapshot).
python <skill-dir>/scripts/sync_sfx_assets.py

# Independently re-hash all 260 files on disk; never downloads.
python <skill-dir>/scripts/sync_sfx_assets.py --verify-only
```

Mismatched existing files are preserved and reported by default. Use `--overwrite` only when intentionally replacing a local mismatch; a replacement is accepted only after its downloaded bytes match the pinned hash. The restore CI job performs both a full restore into an isolated temporary directory and a second `--verify-only` pass. It must report all 260 files verified, with zero missing, invalid, or failed entries.

Offline or blocked network? Use only the available verified clips and disclose the limitation. Never claim that the complete library was restored unless the final 260-file verification passes.

## Source and licence

The upstream SFX analysis identifies Kenney as the asset source. Kenney states that assets on its asset pages are public-domain CC0, usable commercially without required attribution; optional credit is Kenney.

- Casino Audio: https://kenney.nl/assets/casino-audio (CC0)
- Impact Sounds: https://kenney.nl/assets/impact-sounds (CC0)
- Interface Sounds: https://kenney.nl/assets/interface-sounds (CC0)
- UI Audio: https://kenney.nl/assets/ui-audio (CC0)
- Kenney licence FAQ: https://kenney.nl/support
- Pinned source snapshot: https://github.com/latent-spaces/brag/tree/06379432a9243c951dfcc051153be18d2d261044/skills/brag/assets/sfx
- Full file/hash inventory: source-manifest.json

Folder mapping follows the upstream source and analysis metadata. Keep this README and manifest with the assets.
For a production run, select exact manifest paths and add `--only PATH [PATH ...]` with the run-local `--destination`. Full inventory restoration is for maintainer fixtures.
