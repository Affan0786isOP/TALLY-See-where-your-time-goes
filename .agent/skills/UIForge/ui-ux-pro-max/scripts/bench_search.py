"""Compare a trusted baseline core.py against this checkout on the same CSV data."""
import argparse
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
from statistics import median
from timeit import timeit

import core


QUERIES = (
    "mobile dashboard", "finance bank insurance", "responsive accessible layout",
    "typography body heading", "heading heading", "minimal dark mode",
    "performance animation", "keyboard focus", "form search", "glassmorphism",
    "unknownqzz", "",
)


def check(reference):
    count = 0
    for method, keys in (("search", core.CSV_CONFIG), ("search_stack", core.AVAILABLE_STACKS)):
        for key in keys:
            for query in QUERIES:
                expected = getattr(reference, method)(query, key, diagnostics=True)
                actual = getattr(core, method)(query, key, diagnostics=True)
                if actual != expected or actual.get("error"):
                    raise ValueError(f"Check {method} {key} {query!r}: mismatched or missing data")
                count += 1
    print(f"Identical results and diagnostics for {count} cases")


def batch(engine, domain):
    for query in QUERIES[:10]:
        engine.search(query, domain, diagnostics=True)


def compare(reference, domain):
    engines = [reference, core]
    times = [[], []]
    for iteration in range(6):
        for i in (iteration % 2, 1 - iteration % 2):
            seconds = timeit(lambda: batch(engines[i], domain), number=3)
            times[i].append(seconds * 1000 / 3)
    old, new = map(median, times)
    print(f"{domain}: {old:.2f} ms -> {new:.2f} ms ({old / new:.2f}x)")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("baseline", type=Path, help="Trusted Python file ending in .py")
    args = parser.parse_args()
    spec = spec_from_file_location("baseline", args.baseline)
    previous = module_from_spec(spec)
    spec.loader.exec_module(previous)
    previous.DATA_DIR = core.DATA_DIR
    check(previous)
    for name in ("style", "google-fonts", "ux"):
        compare(previous, name)
