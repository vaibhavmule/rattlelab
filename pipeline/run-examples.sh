#!/usr/bin/env bash
# RattleLab — record verification runs from the pinned Rattle compiler.
#
# Run this on x86-64 Linux (or inside an x86-64 VM) with the pinned rattle-run
# on PATH, or pass RATTLE_RUN=/path/to/rattle-run.
#
# It writes one log per case into pipeline/output/. Each log starts with the
# command, contains the compiler's exact stdout/stderr, and ends with [exit N].
# Nothing in pipeline/output/ is edited by hand; pipeline/generate.mjs turns the
# logs into the site's data file.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RATTLE_RUN="${RATTLE_RUN:-rattle-run}"
OUT="$ROOT/pipeline/output"
THREADS="${THREADS:-2}"
mkdir -p "$OUT"

run() {
  local label="$1" mode="$2" dir="$3" name="${4:-}"
  local log="$OUT/$label.log"
  local start end ec
  start=$(date +%s)
  if [ -n "$name" ]; then
    {
      echo "\$ rattle-run $mode --name $name ${dir#"$ROOT"/}"
      "$RATTLE_RUN" "$mode" --threads "$THREADS" --name "$name" "$dir"
      echo "[exit $?]"
    } >"$log" 2>&1
  else
    {
      echo "\$ rattle-run $mode ${dir#"$ROOT"/}"
      "$RATTLE_RUN" "$mode" --threads "$THREADS" "$dir"
      echo "[exit $?]"
    } >"$log" 2>&1
  fi
  ec=$(tail -n 1 "$log" | sed -n 's/^\[exit \([0-9]*\)\]$/\1/p')
  end=$(date +%s)
  echo "$label exit=${ec:-?} elapsed=$((end - start))s"
}

only="${1:-all}"

if [ "$only" = "all" ] || [ "$only" = "examples" ]; then
  for id in 01-overflow 02-bounds 03-bank 04-tickets 05-agent-spending; do
    run "$id.fixed.proved" --proved "$ROOT/examples/$id/fixed"
    run "$id.broken.unproved" --unproved "$ROOT/examples/$id/broken"
    run "$id.broken.proved" --proved "$ROOT/examples/$id/broken"
  done
fi

if [ "$only" = "all" ] || [ "$only" = "wallet" ]; then
  run "agent-wallet.proved" --proved "$ROOT/examples/agent-wallet"
fi

if [ "$only" = "all" ] || [ "$only" = "bench" ]; then
  run "bench.01-clamp.proved" --proved "$ROOT/bench/tasks/01-clamp/reference" clamp
  run "bench.02-abs-diff.proved" --proved "$ROOT/bench/tasks/02-abs-diff/reference" abs_diff
  run "bench.03-transfer.proved" --proved "$ROOT/bench/tasks/03-transfer/reference" transfer
  run "bench.04-booking.proved" --proved "$ROOT/bench/tasks/04-booking/reference" booking
  run "bench.05-agent-spending.proved" --proved "$ROOT/bench/tasks/05-agent-spending/reference" agent_spending
fi
