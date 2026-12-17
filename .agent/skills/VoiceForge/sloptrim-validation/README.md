# Sloptrim diagnostic integration

Source: https://github.com/seyedehsanhadi/sloptrim at 738fa1230cc7ea2b0510d461fc7d50e886d07319.

The integrated runtime is scripts/detect.py. It is local and uses the Python standard library. Run it against a temporary text file or pass text through stdin. Use scan mode only.

The optional scripts/benchmark_frontier.py helper reproduces the upstream benchmark from an external dataset supplied separately at the pinned revision. The dataset itself is not included. The aggregate public results metadata and its offline unit tests are retained.

The upstream skill, detector, pattern reference, ethics statement, original license, NOTICE, and relevant offline tests are retained for provenance and maintenance. Plugin hooks, install commands, UI assets, statusline integration, and external benchmark datasets are intentionally excluded. See the composite's references/source-audit.md for the scope and reasons.
