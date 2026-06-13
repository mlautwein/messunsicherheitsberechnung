#!/usr/bin/env bash
#
# Deploy the preview stack on the server.
# Runs locally on the server (called directly or via SSH from CI).
#
# Usage:
#   scripts/deploy.sh [GIT_SHA]    -- fetch + checkout SHA/main, build, start
#   scripts/deploy.sh rollback     -- redeploy last known-good SHA
#   scripts/deploy.sh down         -- stop + remove containers
#   scripts/deploy.sh logs [svc]   -- follow logs
#   scripts/deploy.sh status       -- show container status
#   scripts/deploy.sh health       -- run healthcheck
#   scripts/deploy.sh clean        -- down + prune images/volumes
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$REPO_DIR"

STATE_FILE="$REPO_DIR/.deploy-state"

if docker compose version >/dev/null 2>&1; then
  DC=(docker compose)
elif command -v docker-compose >/dev/null 2>&1; then
  DC=(docker-compose)
else
  echo "ERROR: docker compose not found" >&2; exit 1
fi

log() { printf '[deploy] %s\n' "$*"; }

load_env() {
  [ -f "$REPO_DIR/.env" ] && { set -a; . "$REPO_DIR/.env"; set +a; }
  PREVIEW_HTTP_PORT="${PREVIEW_HTTP_PORT:-8080}"
}

current_sha() { git rev-parse --short HEAD 2>/dev/null || echo "unknown"; }

sync() {
  local target="${1:-}"
  git fetch --prune origin
  if [ -n "$target" ]; then
    log "Checkout $target"
    git checkout -f "$target"
  else
    log "Checkout origin/main"
    git checkout -f origin/main
  fi
}

build_and_up() {
  [ -f "$REPO_DIR/.env" ] || cp "$REPO_DIR/.env.example" "$REPO_DIR/.env"
  export IMAGE_TAG; IMAGE_TAG="$(current_sha)"
  log "Building images (tag=$IMAGE_TAG)..."
  "${DC[@]}" build
  log "Starting containers..."
  "${DC[@]}" up -d --remove-orphans
  load_env
  log "Waiting for health..."
  bash "$SCRIPT_DIR/healthcheck.sh" "http://localhost:$PREVIEW_HTTP_PORT"
}

record_good() {
  local prev=""
  [ -f "$STATE_FILE" ] && prev="$(grep '^current=' "$STATE_FILE" | cut -d= -f2 || true)"
  { [ -n "$prev" ] && echo "previous=$prev"; echo "current=$(current_sha)"; } > "$STATE_FILE"
}

previous_sha() { grep '^previous=' "$STATE_FILE" 2>/dev/null | cut -d= -f2 || true; }

cmd_deploy() {
  local target="${1:-}"
  sync "$target"
  if build_and_up; then
    record_good
    log "OK — $(current_sha) is live."
    "${DC[@]}" ps
    return 0
  fi
  local prev; prev="$(previous_sha)"
  if [ -n "$prev" ]; then
    log "Healthcheck failed. Rolling back to $prev..."
    sync "$prev"
    build_and_up && log "Rollback successful." || log "ERROR: rollback also failed — manual intervention needed."
  else
    log "No previous good SHA — cannot auto-rollback."
  fi
  return 1
}

case "${1:-deploy}" in
  deploy)   shift; cmd_deploy "${1:-}";;
  rollback) shift
            target="${1:-$(previous_sha)}"
            [ -n "$target" ] || { echo "No rollback target." >&2; exit 1; }
            cmd_deploy "$target";;
  down)     "${DC[@]}" down;;
  logs)     shift; "${DC[@]}" logs -f "${@:-}";;
  status)   "${DC[@]}" ps;;
  health)   load_env; bash "$SCRIPT_DIR/healthcheck.sh" "http://localhost:$PREVIEW_HTTP_PORT";;
  clean)    "${DC[@]}" down --remove-orphans; docker image prune -f; docker volume prune -f;;
  *)        echo "Usage: $0 [SHA|rollback|down|logs|status|health|clean]" >&2; exit 2;;
esac
