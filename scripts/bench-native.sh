#!/usr/bin/env bash
set -euo pipefail

export PATH="$HOME/.blood/bin:$PATH"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

if [ ! -x dist/bchef ]; then
  echo "Building dist/bchef..."
  mkdir -p dist
  blood build bloodychef.cli.main --release -o dist/bchef
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "Generating benchmark fixtures in $TMP..."
# 4 MiB deterministic pseudo-random bytes for encoding/hashing/compression
python3 - <<PY
import json, pathlib, random
p = pathlib.Path("$TMP")
rng = random.Random(42)
# Compressible text-like 4 MiB payload
chunk = ("BloodyChef fast native vs Linux benchmark line 0123456789abcdef\n").encode()
(p / "data.txt").write_bytes((chunk * ((4 * 1024 * 1024) // len(chunk) + 1))[:4 * 1024 * 1024])
# 2 MiB JSON array
rows = [
    {"id": i, "name": f"item_{i}", "ok": (i % 2 == 0), "score": round(rng.random() * 100, 3), "tags": ["a", "b", "c"]}
    for i in range(18000)
]
(p / "data.json").write_text(json.dumps(rows, indent=2))
PY

base64 -w0 "$TMP/data.txt" > "$TMP/data.b64"
gzip -6 -c "$TMP/data.txt" > "$TMP/data.gz"
gzip -6 -c "$TMP/data.json" | base64 -w0 > "$TMP/chained.b64gz"

echo ""
echo "=== Artifact sizes ==="
ls -lh dist/bchef
if [ -f dist/bloodychef.wasm ]; then
  echo "bloodychef.wasm: $(wc -c < dist/bloodychef.wasm | tr -d ' ') B raw, $(gzip -c dist/bloodychef.wasm | wc -c | tr -d ' ') B gzip"
fi

echo ""
echo "=== Benchmark 1: Base64 Encode (4 MiB) ==="
hyperfine --warmup 3 --runs 10 \
  "dist/bchef to-base64 -i $TMP/data.txt > /dev/null" \
  "base64 -w0 $TMP/data.txt > /dev/null"

echo ""
echo "=== Benchmark 2: Base64 Decode (4 MiB -> 4 MiB) ==="
hyperfine --warmup 3 --runs 10 \
  "dist/bchef from-base64 -i $TMP/data.b64 > /dev/null" \
  "base64 -d $TMP/data.b64 > /dev/null"

echo ""
echo "=== Benchmark 3: SHA-256 (4 MiB) ==="
hyperfine --warmup 3 --runs 10 \
  "dist/bchef sha256 -i $TMP/data.txt > /dev/null" \
  "sha256sum $TMP/data.txt > /dev/null"

echo ""
echo "=== Benchmark 4: Gzip -6 Compress (4 MiB) ==="
hyperfine --warmup 3 --runs 10 \
  "dist/bchef gzip level=6 -i $TMP/data.txt > /dev/null" \
  "gzip -6 -c $TMP/data.txt > /dev/null"

echo ""
echo "=== Benchmark 5: Gunzip Decompress (4 MiB) ==="
hyperfine --warmup 3 --runs 10 \
  "dist/bchef gunzip -i $TMP/data.gz > /dev/null" \
  "gzip -dc $TMP/data.gz > /dev/null"

echo ""
echo "=== Benchmark 6: JSON Minify (~2 MiB) ==="
hyperfine --warmup 3 --runs 10 \
  "dist/bchef json-minify -i $TMP/data.json > /dev/null" \
  "jq -c . $TMP/data.json > /dev/null"

echo ""
echo "=== Benchmark 7: Chained Pipeline (base64 -d | gunzip | jq -c .) ==="
hyperfine --warmup 3 --runs 10 \
  "dist/bchef bake 'from_base64 | gunzip | json_minify' -i $TMP/chained.b64gz > /dev/null" \
  "base64 -d $TMP/chained.b64gz | gzip -d | jq -c . > /dev/null"

if command -v zstd >/dev/null 2>&1; then
  echo ""
  echo "=== Benchmark 8: Zstd Compress (4 MiB) ==="
  hyperfine --warmup 3 --runs 10 \
    "dist/bchef zstd -i $TMP/data.txt > /dev/null" \
    "zstd -c $TMP/data.txt > /dev/null"
fi

if command -v b2sum >/dev/null 2>&1; then
  echo ""
  echo "=== Benchmark 9: BLAKE2b (4 MiB) ==="
  hyperfine --warmup 3 --runs 10 \
    "dist/bchef blake2b -i $TMP/data.txt > /dev/null" \
    "b2sum $TMP/data.txt > /dev/null"
fi

if command -v md5sum >/dev/null 2>&1; then
  echo ""
  echo "=== Benchmark 10: MD5 (4 MiB) ==="
  hyperfine --warmup 3 --runs 10 \
    "dist/bchef md5 -i $TMP/data.txt > /dev/null" \
    "md5sum $TMP/data.txt > /dev/null"
fi

if command -v base32 >/dev/null 2>&1; then
  echo ""
  echo "=== Benchmark 11: Base32 Encode (4 MiB) ==="
  hyperfine --warmup 3 --runs 10 \
    "dist/bchef to-base32 -i $TMP/data.txt > /dev/null" \
    "base32 -w0 $TMP/data.txt > /dev/null"
fi

if [ -x dist/bchef-b64 ] && [ -x dist/bchef-gz ] && [ -x dist/bchef-hash ]; then
  echo ""
  echo "=== Benchmark 12: Standalone bchef-b64 / bchef-gz / bchef-hash vs Linux ==="
  hyperfine --warmup 3 --runs 10 \
    "dist/bchef-b64 -i $TMP/data.txt > /dev/null" \
    "base64 -w0 $TMP/data.txt > /dev/null"
  hyperfine --warmup 3 --runs 10 \
    "dist/bchef-gz -6 -i $TMP/data.txt > /dev/null" \
    "gzip -6 -c $TMP/data.txt > /dev/null"
  hyperfine --warmup 3 --runs 10 \
    "dist/bchef-hash --alg sha256 -i $TMP/data.txt > /dev/null" \
    "sha256sum $TMP/data.txt > /dev/null"
fi
