# Third-party notices

This composite contains upstream skill material and detector code. Preserve these notices when redistributing the affected files.

## MIT-licensed material

- Humanizer by Siqi Chen, copyright 2025. Source: https://github.com/blader/humanizer
- Shir Humanize by Shirhussain Danishyar, copyright 2026. Source: https://github.com/shir-danishyar/humanize

The original MIT license text is included beside each upstream source package. DevForge adapts Shir's `scripts/ai_pattern_lint.py` for UTF-8 stdin and `tests/test_lint.py` for the validator-only integration.

## Apache-2.0-licensed material

- Sloptrim by Seyed Ehsan Hadi, copyright 2026. Source: https://github.com/seyedehsanhadi/sloptrim

The original `LICENSE.txt` and `NOTICE` are included with the Sloptrim detector. The detector, source prompt, pattern reference, benchmark helper and aggregate results, ethics statement, and selected tests are retained from the pinned source. `sloptrim-validation/tests/test_catalogue.py` is adapted for DevForge and carries a change notice. No Sloptrim logo or embedded Archivo font asset is copied.

## DevForge's legacy Humanizer

The pre-existing DevForge Humanizer package is a historical derivative of Siqi Chen's Blader Humanizer and remains under its included MIT license. Its local 4.1.0 version label identifies the 32-pattern derivative. Its recovered source files are kept in `.agent/skills/VoiceForge/legacy-humanizer/`.
