# Sloptrim diagnostic integration

Source: https://github.com/seyedehsanhadi/sloptrim at v0.9.8 (`e40398ff32fd6aaa90cd40ad3bca5e8ba33bc040`).

The integrated runtime is scripts/detect.py. It is local and uses the Python standard library. Run it against a temporary text file or pass text through stdin. Use scan mode only.

The optional scripts/benchmark_frontier.py helper runs the upstream benchmark against an external dataset supplied separately at the pinned revision. The dataset itself is not included. The historical aggregate results metadata and its offline unit tests are retained. Reproduction with the v0.9.8 detector has not been verified.

The upstream skill, detector, pattern reference, ethics statement, original license, NOTICE, and relevant offline tests are retained for provenance and maintenance. Plugin hooks, install commands, UI assets, statusline integration, and external benchmark datasets are intentionally excluded. See the composite's references/source-audit.md for the scope and reasons.
