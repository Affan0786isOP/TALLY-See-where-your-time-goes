"""Compare dated SEO observations without fetching pages or executing their contents."""

import argparse
import hashlib
from datetime import datetime, timedelta
from difflib import SequenceMatcher
import json
import math
from pathlib import Path
import re


def load_snapshot(path):
    snapshot = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(snapshot, dict):
        raise ValueError(f"{path} must contain a JSON object")
    for key in ("url", "scope", "source", "observed_at"):
        if not isinstance(snapshot.get(key), str) or not snapshot[key].strip():
            raise ValueError(f"{path} needs a nonempty {key}")
    instant = datetime.fromisoformat(snapshot["observed_at"].replace("Z", "+00:00"))
    if instant.utcoffset() != timedelta(0) or not re.fullmatch(
        r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z", snapshot["observed_at"]
    ):
        raise ValueError(f"{path} needs a UTC observation time such as 2026-12-22T10:00:00Z")
    fields = snapshot.get("fields")
    if not isinstance(fields, dict):
        raise ValueError(f"{path} needs a fields object")
    for key in ("canonical", "title", "meta_description", "html_hash", "schema_hash"):
        if key in fields and fields[key] is not None and not isinstance(fields[key], str):
            raise ValueError(f"{key} must be a string or null")
    for key in ("h1", "h2", "meta_robots"):
        if key in fields and (not isinstance(fields[key], list) or not all(isinstance(x, str) for x in fields[key])):
            raise ValueError(f"{key} must be a list of strings")
    for key, kind in (("schema", list), ("open_graph", dict), ("cwv", dict)):
        if key in fields and not isinstance(fields[key], kind):
            raise ValueError(f"{key} must be a {kind.__name__}")
    if "status_code" in fields and (type(fields["status_code"]) is not int or not 100 <= fields["status_code"] <= 599):
        raise ValueError("status_code must be an HTTP status from 100 through 599")
    for key, value in fields.get("cwv", {}).items():
        if key not in ("lcp", "inp", "cls") or not number(value):
            raise ValueError("cwv expects finite nonnegative lcp, inp and cls values")
    score = fields.get("lighthouse_score")
    if "lighthouse_score" in fields and (not number(score) or score > 100):
        raise ValueError("lighthouse_score must be a number from 0 to 100")
    return snapshot


def number(value):
    return type(value) in (int, float) and math.isfinite(value) and value >= 0


def schema_digest(blocks):
    if not blocks:
        return None
    # Sort separate scripts only. Preserve arrays inside each block.
    items = sorted(json.dumps(block, sort_keys=True, separators=(",", ":"), allow_nan=False)
                   for block in blocks)
    return hashlib.sha256(("[" + ",".join(items) + "]").encode()).hexdigest()


def compare(baseline, current):
    for key in ("url", "scope"):
        if baseline[key] != current[key]:
            raise ValueError(f"observations must share the same {key}")
    if baseline["observed_at"] >= current["observed_at"]:
        raise ValueError("comparison evidence must be newer than the baseline")

    old, new = baseline["fields"], current["fields"]
    findings, skipped, observations = [], [], []

    def check(rule, field, triggered, metric=None):
        before = old.get(field)
        after = new.get(field)
        label = field if metric is None else f"{field}.{metric}"
        observed = field in old and field in new
        if rule == 14:
            observed = ("schema" in old or bool(old.get("schema_hash"))) and "schema" in new
            if observed:
                before = schema_digest(before) if "schema" in old else old["schema_hash"]
                after = schema_digest(after)
        if metric is not None and observed:
            observed = metric in before and metric in after
            if observed:
                before, after = before[metric], after[metric]
                if before == 0:
                    observations.append({"field": label, "absolute_change": after - before})
                    observed = False
        if not observed:
            skipped.append({"rule": rule, "field": label})
        elif triggered(before, after):
            severity = "critical" if rule <= 8 else "warning" if rule <= 14 else "info"
            findings.append({"rule": rule, "severity": severity, "field": label, "before": before, "after": after})

    def removed(a, b):
        return bool(a and not b)

    def normalize(value):
        return " ".join((value or "").split())

    def has_noindex(directives):
        return any(directive.lower().strip() == "noindex" for directive in directives)

    check(1, "schema", removed)
    check(2, "canonical", lambda a, b: a and b and a != b)
    check(3, "canonical", removed)
    check(4, "meta_robots", lambda a, b: not has_noindex(a) and has_noindex(b))
    check(5, "h1", removed)
    check(6, "h1", lambda a, b: a and b and SequenceMatcher(None, a[0], b[0]).ratio() < 0.5)
    check(7, "title", lambda a, b: removed(normalize(a), normalize(b)))
    check(8, "status_code", lambda a, b: 200 <= a < 300 and b >= 400)
    check(9, "title", lambda a, b: bool(normalize(b)) and normalize(a) != normalize(b))
    check(10, "meta_description", lambda a, b: normalize(a) != normalize(b))
    for metric in ("lcp", "inp", "cls"):
        check(11, "cwv", lambda a, b: b > a * 1.2, metric)
    check(12, "lighthouse_score", lambda a, b: a - b >= 10)
    check(13, "open_graph", removed)
    check(14, "schema", lambda a, b: a and b and a != b)
    check(15, "schema", lambda a, b: not a and b)
    check(16, "h2", lambda a, b: a != b)
    check(17, "html_hash", lambda a, b: a and b and a != b)
    return {"findings": findings, "skipped": skipped, "observations": observations}


def save(archive, prefix, snapshot, record):
    timestamp = snapshot["observed_at"].replace(":", "")
    archive.mkdir(parents=True, exist_ok=True)
    destination = archive / f"{prefix}-{timestamp}.json"
    payload = json.dumps(record, indent=2, ensure_ascii=False, allow_nan=False) + "\n"
    with destination.open("x", encoding="utf-8") as output:
        output.write(payload)
    return {"path": str(destination), **record}


def history(archive, url, scope):
    entries = []
    for prefix in ("snapshot", "comparison"):
        for path in archive.glob(f"{prefix}-*.json"):
            record = json.loads(path.read_text(encoding="utf-8"))
            observation = record if prefix == "snapshot" else record["current"]
            if observation["url"] == url and observation["scope"] == scope:
                entries.append({
                    "path": str(path),
                    "type": prefix,
                    "observed_at": observation["observed_at"],
                    "source": observation["source"],
                    "finding_count": len(record.get("findings", [])),
                })
    return sorted(entries, key=lambda entry: (entry["observed_at"], entry["type"]), reverse=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    for command in ("baseline", "compare", "history"):
        sub = commands.add_parser(command)
        sub.add_argument("--archive", required=True, type=Path)
        if command == "history":
            sub.add_argument("url")
            sub.add_argument("--scope", required=True)
        else:
            sub.add_argument("observation", type=Path)
        if command == "compare":
            sub.add_argument("--baseline", required=True, type=Path)
    args = parser.parse_args()
    try:
        if args.command == "history":
            result = history(args.archive, args.url, args.scope)
        else:
            snapshot = load_snapshot(args.observation)
            if args.command == "baseline":
                result = save(args.archive, "snapshot", snapshot, snapshot)
            else:
                baseline = load_snapshot(args.baseline)
                record = {"baseline": baseline, "current": snapshot, **compare(baseline, snapshot)}
                result = save(args.archive, "comparison", snapshot, record)
    except (OSError, ValueError, KeyError, OverflowError) as error:
        parser.exit(2, f"{error}\n")
    print(json.dumps(result, indent=2, ensure_ascii=True))


if __name__ == "__main__":
    main()
