#!/usr/bin/env bash
# Installs and builds one dashboard: build.sh <checkout> <dashboard>
set -euo pipefail
cd "$1"
if [ -f bun.lock ]; then
  bun install --frozen-lockfile
  cd "apps/$2"
else
  cd "apps/$2"
  bun install --frozen-lockfile
fi
bun run build
