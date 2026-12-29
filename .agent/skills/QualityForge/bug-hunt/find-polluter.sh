#!/usr/bin/env bash
# Isolate which test in a trusted checkout creates a filesystem artifact.
# Usage: bash find-polluter.sh <file_or_dir_to_check> <test_pattern>
set -eu

if [ "$#" -ne 2 ]; then
  printf 'Usage: bash %s <file_or_dir_to_check> <test_pattern>\n' "$0" >&2
  exit 2
fi

artifact=$1
pattern=${2#./}
if [ -z "$artifact" ] || [ -z "$pattern" ]; then
  printf 'Both the artifact path and test pattern are required.\n' >&2
  exit 2
fi

artifact_exists() { [ -e "$artifact" ] || [ -L "$artifact" ]; }

if artifact_exists; then
  printf 'Artifact already exists before testing: %s\n' "$artifact" >&2
  exit 2
fi

file_list=$(mktemp) || exit 2
trap 'rm -f -- "$file_list"' EXIT
trap 'exit 2' INT TERM HUP
# Give **/ a zero-directory alternative as well.
if ! find . -type f \( -path "./$pattern" -o -path "./${pattern//\*\*\//}" \) -print0 > "$file_list"; then
  printf 'Test discovery failed.\n' >&2
  exit 2
fi
if [ ! -s "$file_list" ]; then
  printf 'No test files matched %s.\n' "$pattern" >&2
  exit 2
fi

failures=0
checked=0
while IFS= read -r -d '' test_file <&3; do
  if artifact_exists; then
    printf 'Artifact appeared before starting %s: %s\n' "$test_file" "$artifact" >&2
    exit 2
  fi
  printf 'Testing %s\n' "$test_file"
  status=0
  npm test -- "$test_file" </dev/null 3<&- || status=$?
  if artifact_exists; then
    printf 'Polluter found: %s created %s\n' "$test_file" "$artifact"
    exit 1
  fi
  if [ "$status" -eq 0 ]; then
    checked=$((checked + 1))
  else
    failures=$((failures + 1))
    printf 'Test runner failed for %s (exit %s).\n' "$test_file" "$status" >&2
  fi
done 3< "$file_list"

if [ "$failures" -gt 0 ] || [ "$checked" -eq 0 ]; then
  printf 'Inconclusive: %s successful test run(s), %s failed.\n' "$checked" "$failures" >&2
  exit 2
fi
printf 'No polluter found in %s successful test run(s).\n' "$checked"
