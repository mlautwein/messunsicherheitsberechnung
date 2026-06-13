#!/usr/bin/env bash
# Healthcheck against the public UI URL (same-origin nginx proxy).
# Checks: UI (/), engine health (/health, hard fail), engine version (/version, soft warn).
#
# Usage: scripts/healthcheck.sh [BASE_URL] [MAX_RETRIES] [SLEEP_SECS]
set -euo pipefail

BASE_URL="${1:-http://localhost:8080}"
MAX_RETRIES="${2:-30}"
SLEEP_SECS="${3:-2}"
BASE_URL="${BASE_URL%/}"

command -v curl >/dev/null 2>&1 || { echo "ERROR: curl required" >&2; exit 1; }

wait_for() {
  local path="$1" label="$2" code i
  for ((i = 1; i <= MAX_RETRIES; i++)); do
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "${BASE_URL}${path}" || echo 000)"
    [ "$code" = "200" ] && { echo "OK   $label -> $code"; return 0; }
    echo "...  $label -> $code (attempt $i/$MAX_RETRIES)"
    sleep "$SLEEP_SECS"
  done
  echo "FAIL $label not reachable (last code: $code)"
  return 1
}

rc=0
wait_for "/"        "UI"             || rc=1
wait_for "/health"  "Engine /health" || rc=1
wait_for "/version" "Engine /version" || echo "WARN /version not reachable (non-blocking)"

[ "$rc" -eq 0 ] && echo "HEALTHCHECK: OK" || echo "HEALTHCHECK: FAILED"
exit "$rc"
