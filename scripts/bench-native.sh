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

# Extra fixtures for Benchmarks 13-20
python3 - <<PY
import pathlib, random
p = pathlib.Path("$TMP")
rng = random.Random(7)
raw_4m = (p / "data.txt").read_bytes()
(p / "data_1m.txt").write_bytes(raw_4m[:1024 * 1024])
(p / "data_32m.txt").write_bytes(raw_4m * 8)

# ~500 KiB YAML list
yaml_lines = []
for i in range(6000):
    yaml_lines.append(f"- id: {i}\n  name: item_{i}\n  ok: {'true' if i % 2 == 0 else 'false'}\n  score: {round(rng.random() * 100, 3)}\n")
(p / "data.yaml").write_text("".join(yaml_lines))

# ~1 MiB CSV
csv_lines = ["id,name,ok,score,category\n"]
for i in range(28000):
    csv_lines.append(f"{i},item_{i},{'true' if i % 2 == 0 else 'false'},{round(rng.random() * 100, 3)},cat_{i % 10}\n")
(p / "data.csv").write_text("".join(csv_lines))

(p / "empty.bin").write_bytes(b"")
PY

gzip -6 -c "$TMP/data_32m.txt" > "$TMP/data_32m.gz"

if command -v zstd >/dev/null 2>&1; then
  zstd -c "$TMP/data.txt" > "$TMP/data.zst"
  echo ""
  echo "=== Benchmark 13: Zstd Decompress (4 MiB) ==="
  hyperfine --warmup 3 --runs 10 \
    "dist/bchef unzstd -i $TMP/data.zst > /dev/null" \
    "zstd -dc $TMP/data.zst > /dev/null"
fi

if command -v xz >/dev/null 2>&1; then
  xz -c "$TMP/data_1m.txt" > "$TMP/data_1m.xz"
  echo ""
  echo "=== Benchmark 14: XZ Compress & Decompress (1 MiB) ==="
  hyperfine --warmup 2 --runs 5 \
    "dist/bchef xz-compress -i $TMP/data_1m.txt > /dev/null" \
    "xz -c $TMP/data_1m.txt > /dev/null"
  hyperfine --warmup 3 --runs 10 \
    "dist/bchef xz-decompress -i $TMP/data_1m.xz > /dev/null" \
    "xz -dc $TMP/data_1m.xz > /dev/null"
fi

if command -v yq >/dev/null 2>&1; then
  echo ""
  echo "=== Benchmark 15: YAML -> JSON ($(wc -c < "$TMP/data.yaml" | tr -d ' ') B) ==="
  hyperfine --warmup 2 --runs 7 \
    "dist/bchef yaml-to-json -i $TMP/data.yaml > /dev/null" \
    "yq -o=json $TMP/data.yaml > /dev/null"
fi

if command -v python3 >/dev/null 2>&1; then
  echo ""
  echo "=== Benchmark 16: CSV -> JSON ($(wc -c < "$TMP/data.csv" | tr -d ' ') B) ==="
  hyperfine --warmup 2 --runs 7 \
    "dist/bchef csv-to-json -i $TMP/data.csv > /dev/null" \
    "python3 -c 'import csv,json,sys; print(json.dumps(list(csv.DictReader(open(sys.argv[1])))))' $TMP/data.csv > /dev/null"
fi

echo ""
echo "=== Benchmark 17: SHA-1, SHA-512, and OpenSSL SHA-256 (4 MiB) ==="
if command -v sha1sum >/dev/null 2>&1; then
  hyperfine --warmup 3 --runs 10 \
    "dist/bchef sha1 -i $TMP/data.txt > /dev/null" \
    "sha1sum $TMP/data.txt > /dev/null"
fi
if command -v sha512sum >/dev/null 2>&1; then
  hyperfine --warmup 3 --runs 10 \
    "dist/bchef sha512 -i $TMP/data.txt > /dev/null" \
    "sha512sum $TMP/data.txt > /dev/null"
fi
if command -v openssl >/dev/null 2>&1; then
  hyperfine --warmup 3 --runs 10 \
    "dist/bchef sha256 -i $TMP/data.txt > /dev/null" \
    "openssl dgst -sha256 $TMP/data.txt > /dev/null"
fi

if command -v rg >/dev/null 2>&1; then
  echo ""
  echo "=== Benchmark 18: Regex Match (4 MiB text) ==="
  hyperfine --warmup 3 --runs 10 \
    "dist/bchef regex-match pattern='0123[0-9a-f]+' -i $TMP/data.txt > /dev/null" \
    "rg -o '0123[0-9a-f]+' $TMP/data.txt > /dev/null"
fi

if command -v od >/dev/null 2>&1; then
  echo ""
  echo "=== Benchmark 19: Hex Dump (1 MiB) ==="
  hyperfine --warmup 2 --runs 7 \
    "dist/bchef hex-dump -i $TMP/data_1m.txt > /dev/null" \
    "od -Ax -tx1 -v $TMP/data_1m.txt > /dev/null"
fi

echo ""
echo "=== Benchmark 20: Startup Latency (empty input), Peak RSS, & 32 MiB Scaling ==="
hyperfine --warmup 5 --runs 30 \
  "dist/bchef to-base64 -i $TMP/empty.bin > /dev/null" \
  "dist/bchef-b64 -i $TMP/empty.bin > /dev/null" \
  "base64 -w0 $TMP/empty.bin > /dev/null" \
  "jq -c . $TMP/empty.bin > /dev/null" \
  "python3 -c '' > /dev/null"

python3 - <<PY
import resource, subprocess, sys
cases = [
    ("bchef to-base64 (4 MiB)", ["dist/bchef", "to-base64", "-i", "$TMP/data.txt"]),
    ("bchef-b64 (4 MiB)", ["dist/bchef-b64", "-i", "$TMP/data.txt"]),
    ("base64 -w0 (4 MiB)", ["base64", "-w0", "$TMP/data.txt"]),
    ("bchef json-minify (~2 MiB)", ["dist/bchef", "json-minify", "-i", "$TMP/data.json"]),
    ("jq -c . (~2 MiB)", ["jq", "-c", ".", "$TMP/data.json"]),
    ("bchef to-base64 (32 MiB)", ["dist/bchef", "to-base64", "-i", "$TMP/data_32m.txt"]),
    ("base64 -w0 (32 MiB)", ["base64", "-w0", "$TMP/data_32m.txt"]),
    ("python3 noop", ["python3", "-c", ""]),
]
print("Peak RSS (child maxrss via wait4):")
for label, cmd in cases:
    p = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    _, status, ru = __import__("os").wait4(p.pid, 0)
    print(f"  {label:<28} {ru.ru_maxrss / 1024.0:6.2f} MiB (exit {status})")
PY

echo "--- 32 MiB Scaling ---"
hyperfine --warmup 2 --runs 5 \
  "dist/bchef to-base64 -i $TMP/data_32m.txt > /dev/null" \
  "base64 -w0 $TMP/data_32m.txt > /dev/null"
hyperfine --warmup 2 --runs 5 \
  "dist/bchef sha256 -i $TMP/data_32m.txt > /dev/null" \
  "sha256sum $TMP/data_32m.txt > /dev/null"
hyperfine --warmup 2 --runs 5 \
  "dist/bchef gunzip -i $TMP/data_32m.gz > /dev/null" \
  "gzip -dc $TMP/data_32m.gz > /dev/null"
