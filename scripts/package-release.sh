#!/usr/bin/env bash
set -euo pipefail

export PATH="$HOME/.blood/bin:$PATH"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

mkdir -p dist/release

echo "Building release artifacts..."
./scripts/build-wasm.sh
./scripts/build-tools.sh
(cd web && bun install --frozen-lockfile && bun run build)

tar -czf dist/release/bloodychef-web.tar.gz -C web/dist .
tar -czf dist/release/bloodychef-linux-x86_64.tar.gz -C dist \
  bchef bchef-b64 bchef-hash bchef-gz bchef-json bloodychef.wasm

(
  cd dist/release
  sha256sum bloodychef-web.tar.gz bloodychef-linux-x86_64.tar.gz > SHA256SUMS.txt
)

echo "=== Release Archives ==="
ls -lh dist/release/
cat dist/release/SHA256SUMS.txt
