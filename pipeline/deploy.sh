#!/usr/bin/env bash
# Build the static site and deploy it to https://rattle.aft.page via the AFT CLI.
#
# The AFT CLI derives a new site's slug from the folder name, so the build output is
# staged in a temporary folder named "rattle". When ~/.rattlelab-aft/.aft/state.json
# exists (the edit token from the first deploy), this updates the same site.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
AFT="${AFT:-$HOME/.local/bin/aft}"
STATE_DIR="${RATTLELAB_AFT_STATE:-$HOME/.rattlelab-aft}"

cd "$ROOT"
npm run build

STAGE="$(mktemp -d)/rattle"
mkdir -p "$STAGE"
cp -R dist/. "$STAGE/"
if [ -d "$STATE_DIR/.aft" ]; then
  cp -R "$STATE_DIR/.aft" "$STAGE/.aft"
  chmod 700 "$STAGE/.aft"
fi
if [ -f "$STATE_DIR/aft.json" ]; then
  cp "$STATE_DIR/aft.json" "$STAGE/aft.json"
fi

cd "$STAGE"
"$AFT" deploy . --json --expires 7d
