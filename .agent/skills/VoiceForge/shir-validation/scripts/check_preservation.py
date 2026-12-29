"""Report exact-text preservation differences between two UTF-8 prose files."""
from __future__ import annotations

import argparse
import json
import re
from collections import Counter
from pathlib import Path


# Match larger protected spans before numbers inside them.
PROTECTED_SPAN = re.compile(
    r"""
    (?P<code> ^[ \t]* (?P<fence> `{3,} | \x7e{3,}) [^\n]* \n
               .*? ^[ \t]* (?P=fence) [ \t]* (?=\r?$)
             | (?P<ticks> `+) (?!`) [^\r\n]*? (?P=ticks) (?!`))
    | (?P<quote> “[^”]+” | ‘[^’]*?’(?!\w) | "[^"\r\n]+"
               | (?<!\w)'(?:[^'\r\n]|(?<=\w)'(?=\w))+'(?!\w))
    | (?P<url> https?:// (?: [^\s<>"'“”‘’`()\[\]] | \([^()\s]*\) )+ )
    | (?P<placeholder> \{\{[^{}\r\n]+\}\} | \$\{[^{}\r\n]+\}
                     | \[\[[^\[\]\r\n]+\]\] | \[(?:Your|Insert)[ \t]+[^\]\r\n]+\])
    | (?P<number> (?<![\w.]) [+\-−]? [₹$€£]?
                 (?: \d+(?:[.,:]\d+)* | \.\d+ ) %? )
    """,
    re.MULTILINE | re.DOTALL | re.VERBOSE,
)
SPAN_TYPES = ("code", "quote", "url", "placeholder", "number")


def count_spans(text: str) -> dict[str, Counter[str]]:
    counts = {kind: Counter() for kind in SPAN_TYPES}
    for match in PROTECTED_SPAN.finditer(text):
        kind = match.lastgroup
        span = match.group()
        if kind == "url":
            span = span.rstrip(".,;:!?")
        counts[kind][span] += 1
    return counts


def compare_preservation(source: str, candidate: str) -> dict:
    """Compare occurrence counts, ignoring order and the rest of the prose."""
    before, after = count_spans(source), count_spans(candidate)
    return {
        label: {
            kind: dict(sorted(delta.items()))
            for kind in SPAN_TYPES
            if (delta := left[kind] - right[kind])
        }
        for label, left, right in (("added", after, before), ("removed", before, after))
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("candidate", type=Path)
    args = parser.parse_args()
    texts = []
    for path in (args.source, args.candidate):
        try:
            texts.append(path.read_bytes().decode("utf-8"))
        except (OSError, UnicodeError) as exc:
            parser.error(f"cannot read {path} as UTF-8: {exc}")

    report = compare_preservation(*texts)
    print(json.dumps(report, indent=2))
    return int(any(report.values()))


if __name__ == "__main__":
    raise SystemExit(main())
