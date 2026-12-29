#!/usr/bin/env bash
set -euo pipefail

export PATH="$HOME/.blood/bin:$PATH"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

mkdir -p dist
blood build bloodychef.cli.main --release -o dist/bchef
blood build bloodychef.tool.b64.main --release -o dist/bchef-b64
blood build bloodychef.tool.hash.main --release -o dist/bchef-hash
blood build bloodychef.tool.gz.main --release -o dist/bchef-gz
blood build bloodychef.tool.json.main --release -o dist/bchef-json

echo "=== Built CLI & Standalone Tool Sizes ==="
ls -lh dist/bchef dist/bchef-b64 dist/bchef-hash dist/bchef-gz dist/bchef-json
