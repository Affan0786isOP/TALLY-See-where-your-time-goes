#!/usr/bin/env bash
set -euo pipefail

HERE=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
TEMP=$(mktemp -d)
trap 'rm -rf -- "$TEMP"' EXIT
mkdir -p -- "$TEMP/tools" "$TEMP/repo/src/nested"
cat > "$TEMP/tools/npm" <<'EOF'
#!/usr/bin/env bash
[ "$#" -eq 3 ] && [ "$1" = test ] && [ "$2" = -- ] || exit 98
[ -f "$3" ] || exit 97
printf '%s\n' "$3" >> "$TEST_LOG"
case "$TEST_MODE" in
  fail) exit 7 ;;
  pollute) touch -- "$TEST_ARTIFACT" ;;
esac
EOF
chmod +x -- "$TEMP/tools/npm"
export PATH="$TEMP/tools:$PATH" TEST_LOG="$TEMP/calls" TEST_ARTIFACT=artifact TEST_MODE=clean
cd -- "$TEMP/repo"

check() {
  local expected=$1 status=0
  bash "$HERE/find-polluter.sh" "$TEST_ARTIFACT" 'src/**/*.test.ts' > "$TEMP/report" 2>&1 || status=$?
  if [ "$status" -ne "$expected" ]; then
    cat "$TEMP/report" >&2
    exit 1
  fi
}

check 2
[ ! -e "$TEST_LOG" ]
touch -- "src/space name.test.ts" src/nested/other.test.ts "$TEST_ARTIFACT"
check 2
[ ! -e "$TEST_LOG" ]
rm -- "$TEST_ARTIFACT"
check 0
grep -Fxq './src/space name.test.ts' "$TEST_LOG"
grep -Fxq './src/nested/other.test.ts' "$TEST_LOG"
grep -Fq '2 successful test run(s)' "$TEMP/report"
TEST_MODE=fail check 2
grep -Fq 'Inconclusive' "$TEMP/report"
TEST_MODE=pollute check 1
grep -Fq 'Polluter found:' "$TEMP/report"
printf 'Polluter fixtures passed.\n'
