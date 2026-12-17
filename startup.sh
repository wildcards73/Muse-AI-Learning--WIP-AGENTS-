#!/usr/bin/env bash
# AURA - easy startup for macOS / Linux (Windows users: double-click startup.bat) - v2
# Fixes: no more silent hang on the DB schema step (input closed, logged, time-boxed
# by the server-side 2.5s DB timeouts), automatic free-port picking, automatic
# PostgreSQL via Docker when available, and Local File Mode as a first-class
# result - NOT a failure - when no PostgreSQL exists. Real server exit codes shown.
# Usage: ./startup.sh [prod|dev|install|check|help]   (no argument = prod)
set -u
cd "$(dirname "$0")"
mkdir -p logs
PORT="${AURA_PORT:-3000}"
MODE="${1:-prod}"
export NEXT_TELEMETRY_DISABLED=1
DB_MODE="local"

say() { printf "\n== %s ==\n" "$*"; }
pg_reachable() { python3 -c "import socket,sys; s=socket.socket(); s.settimeout(1.5);
try: s.connect(('127.0.0.1',5432)); s.close(); sys.exit(0)
except Exception: sys.exit(1)" 2>/dev/null; }
pick_port() {
  local p
  for p in $(seq "$PORT" 3010); do
    if python3 -c "import socket,sys; s=socket.socket();
try: s.bind(('127.0.0.1',$p)); s.close(); sys.exit(0)
except Exception: sys.exit(1)" 2>/dev/null; then PORT=$p; echo "[OK] Using port $PORT - http://localhost:$PORT"; return 0; fi
    echo "[Note] Port $p is busy, trying the next one..."
  done
  echo "[PROBLEM] Ports $PORT-3010 are all busy. Close other AURA windows, then run ./startup.sh again."; exit 1
}
check_system() {
  say "Checking your computer is ready for AURA"
  command -v node >/dev/null || { echo "[PROBLEM] Node.js 20+ not found. Install LTS from https://nodejs.org, then run ./startup.sh again."; exit 1; }
  echo "[OK] Node.js $(node --version)"
  command -v npm >/dev/null || { echo "[PROBLEM] npm not found - reinstall Node.js from https://nodejs.org"; exit 1; }
  echo "[OK] npm $(npm --version)"
  [ -f package.json ] || { echo "[PROBLEM] Run this script from inside the AURA project folder (next to README.md)."; exit 1; }
  echo "[OK] AURA project files found"
}
setup_env() {
  if [ -f .env ]; then echo "[OK] Settings file .env found";
  elif [ -f .env.example ]; then cp .env.example .env; echo "[OK] Created .env from .env.example - check DATABASE_URL only if your database is unusual. Never share .env.";
  else printf 'DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db\n' > .env; echo "[OK] Created default .env"; fi
}
push_schema() {
  # v3: drizzle-kit push is not used at startup (it failed on real PCs while
  # "Pulling schema..." despite a working DB connection). ensure-db.mjs uses
  # the exact .env URL, prints the REAL error, and is never fatal.
  echo "[Database] Making sure AURA's tables exist (app-managed, no drizzle-kit)..."
  if [ ! -f scripts/ensure-db.mjs ]; then
    echo "[Database] scripts/ensure-db.mjs is missing - copy the ENTIRE updated AURA project, not just this script. Local File Mode for now."; DB_MODE="local"; return
  fi
  node scripts/ensure-db.mjs >logs/schema.log 2>&1; local code=$?
  cat logs/schema.log
  if [ "$code" = "0" ]; then
    DB_MODE="postgres"; echo "[Database] RESULT: PostgreSQL ready."
  else
    echo "[Database] Database not usable (real reason above + logs/schema.log). Starting in LOCAL FILE MODE - every feature still works."; DB_MODE="local"
  fi
}
try_docker() {
  command -v docker >/dev/null || { echo "[Database] Docker is not installed - skipping."; return; }
  docker info >/dev/null 2>&1 || { echo "[Database] Docker is installed but Docker Desktop/daemon is not running - skipping (Local File Mode needs nothing)."; return; }
  if docker ps -a --filter "name=aura-postgres" --format '{{.Names}}' | grep -qx "aura-postgres"; then
    echo "[Database] Starting the existing AURA database container..."; docker start aura-postgres >/dev/null 2>&1 || true
  else
    echo "[Database] Creating the AURA database container (first time only)..."
    docker run -d --name aura-postgres -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=app_db -p 5432:5432 postgres:16-alpine >logs/docker-postgres.log 2>&1 || { echo "[Database] Docker could not create it. See logs/docker-postgres.log"; return; }
  fi
  for _ in $(seq 1 30); do pg_reachable && { echo "[Database] Docker PostgreSQL is up."; return; }; sleep 1; done
}
setup_database() {
  say "Database: trying to give AURA its long-term database (PostgreSQL)"
  echo "[Database] Step 1 of 3: Is PostgreSQL already running?"
  if pg_reachable; then push_schema; return; fi
  echo "[Database] Step 2 of 3: Trying Docker..."
  try_docker
  if pg_reachable; then push_schema; return; fi
  echo "[Database] Step 3 of 3: No PostgreSQL could be started here."
  echo "RESULT: LOCAL FILE MODE - NOT a failure. AURA works fully, saving to aura-workspace/.aura-data.json."
  echo "For database mode later: start PostgreSQL or Docker, then restart AURA."
  DB_MODE="local"
}
open_browser() { (sleep 6; (command -v xdg-open >/dev/null && xdg-open "http://localhost:$PORT") || (command -v open >/dev/null && open "http://localhost:$PORT") || true) & }
run_server() { # $1 = start|dev
  open_browser
  say "AURA is starting at http://localhost:$PORT (storage: $DB_MODE) - Ctrl+C to stop"
  set +e; npm run "$1" -- -p "$PORT"; local code=$?; set -u
  if [ "$code" != "0" ]; then
    echo "[PROBLEM] AURA's server stopped with error code $code (ignore if you pressed Ctrl+C)."
    echo "Common fixes: ./startup.sh install (rebuild), scroll up to the first error line, see logs/schema.log. Then run ./startup.sh again."
    exit "$code"
  fi
}
preflight() { check_system; setup_env; [ -d node_modules ] || { echo "[First run] Installing the parts AURA needs..."; npm install; }; pick_port; setup_database; }

case "$MODE" in
  help) echo "Usage: ./startup.sh [prod|dev|install|check]  (Windows: startup.bat)"; echo "No PostgreSQL? Local File Mode still runs everything. Port: AURA_PORT=3001 ./startup.sh";;
  check) check_system; setup_env; pick_port; setup_database; echo "Check finished. Database mode: $DB_MODE. Start with: ./startup.sh";;
  install) check_system; setup_env; npm install; setup_database; npm run build; echo "Install finished (database mode: $DB_MODE). Start with: ./startup.sh";;
  dev) preflight; [ -d node_modules ] || npm install; run_server dev;;
  prod|*) preflight; [ -d node_modules ] || npm install; [ -f .next/BUILD_ID ] || { echo "[First run] Building AURA (one time)..."; npm run build; }; run_server start;;
esac
