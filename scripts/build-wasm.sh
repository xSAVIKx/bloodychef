#!/usr/bin/env bash
set -euo pipefail

export PATH="$HOME/.blood/bin:$PATH"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

MODE="--release"
OPT_FLAGS=("--opt" "3" "--lto" "full")
if [ "${1:-}" = "--dev" ]; then
  MODE="--dev"
  OPT_FLAGS=()
elif [ "${1:-}" = "--release" ] || [ -z "${1:-}" ]; then
  MODE="--release"
else
  echo "usage: $0 [--dev|--release]" >&2
  exit 1
fi

mkdir -p dist web/public
blood build bloodychef.wasm.root "$MODE" "${OPT_FLAGS[@]}" --emit cdylib --target wasm32-unknown-unknown -o dist/bloodychef.wasm
cp dist/bloodychef.wasm web/public/bloodychef.wasm

RAW_BYTES=$(wc -c < dist/bloodychef.wasm | tr -d ' ')
GZ_BYTES=$(gzip -c dist/bloodychef.wasm | wc -c | tr -d ' ')
echo "Built dist/bloodychef.wasm (${MODE}): ${RAW_BYTES} bytes raw, ${GZ_BYTES} bytes gzip"
