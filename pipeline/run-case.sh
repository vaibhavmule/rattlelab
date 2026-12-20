#!/usr/bin/env bash
# Run one case through the pinned compiler and write pipeline/output/<label>.log.
#
#   pipeline/run-case.sh <label> <--proved|--unproved> <crate-dir> [crate-name]
#
# Example:
#   RATTLE_RUN=/path/to/rattle-run pipeline/run-case.sh 01-overflow.fixed.proved --proved examples/01-overflow/fixed
#
# The log starts with the command, holds the compiler's stdout/stderr verbatim, then
# [elapsed Ns] and [exit N]. pipeline/generate.mjs parses exactly this format.
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RATTLE_RUN="${RATTLE_RUN:-rattle-run}"
OUT="$ROOT/pipeline/output"
THREADS="${THREADS:-2}"
mkdir -p "$OUT"

if [ "$#" -lt 3 ]; then
  echo "usage: $0 <label> <--proved|--unproved> <crate-dir> [crate-name]" >&2
  exit 2
fi

label="$1"
mode="$2"
dir="$3"
name="${4:-}"
log="$OUT/$label.log"
start=$(date +%s)

{
  if [ -n "$name" ]; then
    echo "\$ rattle-run $mode --name $name ${dir#"$ROOT"/}"
    "$RATTLE_RUN" "$mode" --threads "$THREADS" --name "$name" "$dir"
  else
    echo "\$ rattle-run $mode ${dir#"$ROOT"/}"
    "$RATTLE_RUN" "$mode" --threads "$THREADS" "$dir"
  fi
  ec=$?
  end=$(date +%s)
  echo "[elapsed $((end - start))s]"
  echo "[exit $ec]"
} >"$log" 2>&1

echo "$label: $(tail -2 "$log" | tr '\n' ' ')"
