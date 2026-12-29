#!/usr/bin/env bash
set -euo pipefail

export PATH="$HOME/.blood/bin:$PATH"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

echo "=== 1/4 Blood check, lint, unit tests, and 50-seed property/fuzz tests ==="
blood check
blood lint
blood test
blood test --seeds 0:50 core/

echo ""
echo "=== 2/4 Build release WASM & run ABI/parity/2MiB/leak tests ==="
./scripts/build-wasm.sh
bun scripts/test-wasm.mjs

echo ""
echo "=== 3/4 Build release CLI + standalone tools & run Linux parity tests ==="
./scripts/build-tools.sh
bun scripts/test-cli.mjs

echo ""
echo "=== 4/4 Run frontend Bun unit tests & production build ==="
(cd web && bun test && bun run build)

echo ""
echo "ALL TEST SUITES PASSED."
