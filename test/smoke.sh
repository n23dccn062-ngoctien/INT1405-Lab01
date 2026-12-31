#!/usr/bin/env bash
# Chạy từ thư mục gốc của repo trên macOS hoặc Git Bash.
set -eu
log=$(mktemp)
PORT=0 node server.mjs >"$log" &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; rm -f "$log"' EXIT
for attempt in {1..50}; do
  [ -s "$log" ] && break
  sleep 0.1
done
url=$(head -n 1 "$log" | tr -d '\r')
for path in / /app.mjs /rules.mjs; do
  curl -fsS "$url$path" >/dev/null
done
check() {
  actual=$(curl -sS -o /dev/null -w '%{http_code}' -H 'Content-Type: application/json' -d "$2" "$url/api/register")
  echo "POST /api/register: $actual (expected $1)"
  [ "$actual" = "$1" ]
}
check 422 '{"name":"Demo","email":"demo@"}'
check 422 '{"name":"  ","email":"demo@example.org"}'
check 400 '{'
check 201 '{"name":"Demo","email":"demo@example.org"}'
check 409 '{"name":"Demo","email":"DEMO@example.org"}'
