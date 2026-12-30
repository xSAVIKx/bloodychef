# <img src="web/public/icon.svg" alt="" width="36" height="36" align="absmiddle" /> BloodyChef (`bchef`)

> Fast, mobile-first CyberChef-inspired data transformation workbench powered by a single pure **Blood** engine targeting **WebAssembly** and **native binaries (Linux x86_64, macOS arm64, Windows x86_64)** — **102 operations** across 9 categories, zero host WASM imports, offline PWA, standalone single-op binaries, and CyberChef recipe/URL import & export.
>
> **Site:** [Overview](https://xsavikx.github.io/bloodychef/) · [Live Workbench Demo](https://xsavikx.github.io/bloodychef/app/) · [Benchmarks](https://xsavikx.github.io/bloodychef/benchmarks/) · [Docs & 102 Ops](https://xsavikx.github.io/bloodychef/docs/)

> **Warning (Pre-alpha):** Built with Blood `v0.0.26` (pre-alpha). Any cryptographic primitives from Blood `std.crypto` / `std.hash` are unaudited — do not use BloodyChef for production secrets.

See [PLAN.md](PLAN.md) for architecture and roadmap. Licensed under [MIT](LICENSE).

## Quick Start

### Install Precompiled Binaries (Recommended)

**Linux (`x86_64`) / macOS (`arm64`) shell installer (SHA-256 verified):**
```sh
curl -fsSL https://xsavikx.github.io/bloodychef/install.sh | sh
```

**Windows (`x86_64`, PowerShell, SHA-256 verified):**
```powershell
irm https://xsavikx.github.io/bloodychef/install.ps1 | iex
```

Each installs `bchef` plus standalone single-op binaries (`bchef-b64`, `bchef-hash`, `bchef-gz`, `bchef-json`).

### Prerequisites (Building from Source)
- Blood toolchain (`blood 0.0.26+`, Clang 16+, `wasm-ld`)
- [Bun](https://bun.sh) for the web app, WASM tests, and CLI parity tests
- Optional: `hyperfine`, `gzip`, `zstd`, `jq`, `base64`, `base32`, `sha256sum`, `md5sum`, `b2sum` for native benchmarks

### Run all tests (Blood + 50-seed fuzz + WASM + CLI parity + Web)
```sh
./scripts/test-all.sh
```

### Build & use native CLI (`bchef`)
```sh
blood build bloodychef.cli.main --release -o dist/bchef
./dist/bchef --version
./dist/bchef list
./dist/bchef list --category Hashing
./dist/bchef help from_base64
echo -n "Hello, World!" | ./dist/bchef to-base64
echo -n "Hello, World!" | ./dist/bchef blake3
echo -n '{"a":1,"b":[2,3]}' | ./dist/bchef bake --trace "gzip | to_base64"
printf "a\nb\nc" | ./dist/bchef bake "fork | to_base64"
echo -n '{"a":1,"b":[2,3]}' | ./dist/bchef magic
```

### Build standalone single-op binaries & package release archives
```sh
./scripts/build-tools.sh        # builds dist/bchef + bchef-{b64,hash,gz,json}
./scripts/package-release.sh    # creates dist/release/*.tar.gz + SHA256SUMS.txt
```

### Run the mobile-first web app (PWA)
```sh
./scripts/build-wasm.sh --dev   # fast local rebuild
# or ./scripts/build-wasm.sh    # release build
cd web
bun install
bun run dev                     # serves on --host for easy phone testing
```

### Run native benchmarks (Linux, macOS, Windows & Rust alternatives)
```sh
./scripts/bench-native.sh        # local Linux GNU/C comparison
bun scripts/bench-cross.mjs      # cross-platform Rust (uutils, jaq, b3sum, rg) vs Blood
```

Multi-OS CI (`.github/workflows/ci.yml`) and cross-platform benchmarks (`.github/workflows/benchmarks.yml`) run on **Ubuntu Linux x86_64**, **macOS Apple Silicon arm64**, and **Windows x86_64**.

## Artifact Sizes

| Artifact | Raw | Gzipped |
|---|---|---|
| `dist/bloodychef.wasm` (0 imports, 102 ops, 21 pure packages) | `4,908,244 B` (4.68 MiB) | `1,768,788 B` (1.69 MiB) |
| `dist/bchef` (native Linux x86-64 `--opt 3 --lto full`) | `5.1 MiB` | — |
| `dist/bchef-b64` (standalone Base64 tool) | `183 KiB` | — |
| `dist/bchef-json` (standalone JSON tool) | `205 KiB` | — |
| `dist/bchef-hash` (standalone Hash tool) | `331 KiB` | — |
| `dist/bchef-gz` (standalone Gzip tool) | `436 KiB` | — |
| `dist/release/bloodychef-web.tar.gz` | `1.8 MiB` | — |
| `dist/release/bloodychef-linux-x86_64.tar.gz` | `4.8 MiB` | — |
| `web/dist` app shell (JS + CSS + Worker + HTML) | Vite + Preact (`20.28 kB` JS gz, `3.45 kB` CSS gz) | cached offline by Service Worker |

## Native Benchmarks (`hyperfine`, `--opt 3 --lto full` + streaming I/O)

| Workload | `bchef` (Blood) | Linux Alternative | Winner |
|---|---|---|---|
| Base64 Encode (4 MiB) | `1.8 ms ± 0.1 ms` | `base64 -w0`: `4.5 ms ± 0.4 ms` | **`bchef` (`2.52×`)** |
| Base64 Decode (4 MiB) | `10.7 ms ± 1.1 ms` | `base64 -d`: `13.7 ms ± 2.8 ms` | **`bchef` (`1.28×`)** |
| Base32 Encode (4 MiB) | `2.4 ms ± 0.6 ms` | `base32 -w0`: `6.4 ms ± 0.3 ms` | **`bchef` (`2.60×`)** |
| MD5 (4 MiB) | `11.2 ms ± 1.6 ms` | `md5sum`: `7.4 ms ± 0.1 ms` | `md5sum` (`1.51×`) |
| SHA-1 (4 MiB) | `6.3 ms ± 0.3 ms` | `sha1sum`: `7.4 ms ± 0.1 ms` | **`bchef` (`1.18×`)** |
| SHA-256 (4 MiB) | `11.1 ms ± 0.2 ms` | `sha256sum`: `11.8 ms ± 0.2 ms` | **`bchef` (`1.06×`)** |
| SHA-256 vs OpenSSL (4 MiB) | `12.5 ms ± 0.8 ms` | `openssl dgst -sha256`: `13.9 ms ± 0.3 ms` | **`bchef` (`1.11×`)** |
| SHA-512 (4 MiB) | `11.2 ms ± 0.1 ms` | `sha512sum`: `8.5 ms ± 0.5 ms` | `sha512sum` (`1.32×`) |
| BLAKE2b (4 MiB) | `11.7 ms ± 0.5 ms` | `b2sum`: `5.9 ms ± 0.4 ms` | `b2sum` (`1.98×`) |
| Gzip `-6` Compress (4 MiB) | `13.1 ms ± 0.1 ms` | `gzip -6`: `18.2 ms ± 0.7 ms` | **`bchef` (`1.40×`)** |
| Gunzip Decompress (4 MiB) | `1.8 ms ± 0.3 ms` | `gzip -dc`: `11.9 ms ± 0.3 ms` | **`bchef` (`6.60×`)** |
| Zstd Compress (4 MiB) | `2.6 ms ± 0.2 ms` | `zstd -c`: `9.5 ms ± 0.6 ms` | **`bchef` (`3.66×`)** |
| Zstd Decompress (4 MiB) | `2.8 ms ± 0.1 ms` | `zstd -dc`: `3.4 ms ± 0.2 ms` | **`bchef` (`1.20×`)** |
| XZ Compress (1 MiB) | `8.3 ms ± 0.2 ms` | `xz -c`: `23.4 ms ± 0.7 ms` | **`bchef` (`2.81×`)** |
| XZ Decompress (1 MiB) | `4.3 ms ± 2.1 ms` | `xz -dc`: `10.5 ms ± 0.5 ms` | **`bchef` (`2.44×`)** |
| JSON Minify (~2 MiB) | `10.6 ms ± 0.1 ms` | `jq -c .`: `116.1 ms ± 5.6 ms` | **`bchef` (`10.99×`)** |
| YAML → JSON (336 KB) | `10.2 ms ± 0.1 ms` | `yq -o=json`: `96.3 ms ± 2.1 ms` | **`bchef` (`9.44×`)** |
| CSV → JSON (966 KB) | `8.5 ms ± 0.4 ms` | `python3` (`csv`+`json`): `103.0 ms ± 7.6 ms` | **`bchef` (`12.09×`)** |
| Regex Match (4 MiB) | `10.7 ms ± 1.1 ms` | `rg -o`: `26.1 ms ± 1.3 ms` | **`bchef` (`2.45×`)** |
| Hex Dump (1 MiB) | `10.5 ms ± 0.1 ms` | `od -Ax -tx1 -v`: `180.7 ms ± 4.0 ms` | **`bchef` (`17.17×`)** |
| Chained `from_base64 \| gunzip \| json_minify` | `11.3 ms ± 0.1 ms` | `base64 -d \| gzip -d \| jq -c .`: `118.0 ms ± 6.1 ms` | **`bchef` (`10.39×`)** |
| Standalone Tools (4 MiB) | `bchef-b64`: `3.2 ms` / `bchef-gz -6`: `10.8 ms` / `bchef-hash --alg sha256`: `11.4 ms` | `base64 -w0`: `12.0 ms` / `gzip -6`: `16.7 ms` / `sha256sum`: `11.6 ms` | **`bchef-b64` (`3.71×`)**, **`bchef-gz` (`1.55×`)**, **`bchef-hash` (`1.02×`)** |

### Startup Latency, Peak RSS & 32 MiB Scaling

| Measurement | `bchef` / Standalone | Linux Alternative | Notes |
|---|---|---|---|
| Empty-input startup | `bchef`: `780.6 µs` / `bchef-b64`: `3.3 ms` | `base64 -w0`: `860.8 µs` / `jq -c .`: `2.2 ms` / `python3`: `13.1 ms` | `bchef` starts **16.8× faster** than `python3` |
| Peak RSS (4 MiB Base64) | `bchef`: `11.30 MiB` / `bchef-b64`: `11.73 MiB` | `base64 -w0`: `11.73 MiB` | Streaming 192 KiB chunks |
| Peak RSS (~2 MiB JSON) | `bchef json-minify`: `11.73 MiB` | `jq -c .`: `23.36 MiB` | **2× lower** RSS than `jq` |
| Peak RSS (32 MiB Base64) | `bchef`: `11.73 MiB` | `base64 -w0`: `11.73 MiB` | Dropped from `77.43 MiB` (O(1) RSS) |
| Peak RSS (8 MiB To Binary) | `bchef`: `11.26 MiB` (`170.4 ms`) | pre-stream: `155.00 MiB` (`338.5 ms`) | **`13.77×` lower RSS**, **`1.99×` faster** |
| Peak RSS (64 MiB From Hex) | `bchef`: `11.12 MiB` (`269.9 ms`) | pre-stream: `98.95 MiB` (`281.4 ms`) | **`8.90×` lower RSS**, **`1.04×` faster** |
| Peak RSS (32 MiB From Base64 MIME) | `bchef`: `11.16 MiB` (`119.3 ms`) | pre-stream: `91.57 MiB` (`159.1 ms`) | **`8.21×` lower RSS**, **`1.33×` faster** |
| Peak RSS (8 MiB Hex Dump `w=16`) | `bchef`: `11.13 MiB` (`79.3 ms`) | pre-stream: `90.13 MiB` (`157.2 ms`) | **`8.10×` lower RSS**, **`1.98×` faster** |
| Peak RSS (32 MiB From Base32 MIME) | `bchef`: `11.13 MiB` (`116.8 ms`) | pre-stream: `87.52 MiB` (`148.6 ms`) | **`7.86×` lower RSS**, **`1.27×` faster** |
| Base64 Encode (32 MiB) | `8.3 ms ± 0.8 ms` | `base64 -w0`: `31.1 ms ± 0.5 ms` | **`bchef` (`3.75×`)** |
| SHA-256 (32 MiB) | `87.6 ms ± 2.9 ms` | `sha256sum`: `83.9 ms ± 1.2 ms` | `sha256sum` (`1.04×`) |
| Gunzip (32 MiB) | `5.1 ms ± 0.1 ms` | `gzip -dc`: `91.7 ms ± 2.9 ms` | **`bchef` (`18.00×`)** |

*Newly streamed O(1)-memory CLI ops:* `checksum` (`fnv1a64`, `xxh64`), `rot13`, `change_case` (`upper`/`lower`/`swap`), `bit_shift`, `from_hex`, `count_stats`, `from_base64`, `from_base32`, `from_binary`, `to_binary`, and `hex_dump` — all verified with multi-chunk (`>256 KiB`) parity tests in `scripts/test-cli.mjs`.

## Cross-Platform & Rust Alternatives (GitHub Runners)

Measured with [`scripts/bench-cross.mjs`](scripts/bench-cross.mjs) (`hyperfine 2.0.0`, Blood `v0.0.26`, `--opt 3 --lto full`, GitHub Actions run `52697951090`) against **Rust** (`uutils/coreutils 0.13.0`, `jaq 3.2.0`, `b3sum 1.8.9`, `ripgrep`) and **GNU/C** tools.

### Ubuntu Linux (`x86_64`, AMD EPYC 7763, 4 cores)

| Workload | `bchef` (Blood) | Rust Alternative | C / OS Alternative | vs Rust | vs C / OS |
|---|---:|---:|---:|---:|---:|
| Base64 Encode (4 MiB) | `1.38 ms` (`bchef-b64`: `1.27 ms`) | uutils base64: `2.99 ms` | GNU base64: `4.46 ms` | **2.16× faster** | **3.23× faster** |
| Base64 Decode (4 MiB) | `5.39 ms` | uutils base64 -d: `15.07 ms` | GNU base64 -d: `26.51 ms` | **2.79× faster** | **4.92× faster** |
| Base32 Encode (4 MiB) | `1.36 ms` | uutils base32: `4.79 ms` | GNU base32: `43.60 ms` | **3.52× faster** | **32.08× faster** |
| SHA-256 (4 MiB) | `3.68 ms` (`bchef-hash`: `3.59 ms`) | uutils sha256sum: `4.03 ms` | GNU sha256sum: `5.14 ms` | **1.09× faster** | **1.40× faster** |
| SHA-1 (4 MiB) | `3.55 ms` | uutils sha1sum: `3.84 ms` | GNU sha1sum: `4.97 ms` | **1.08× faster** | **1.40× faster** |
| SHA-512 (4 MiB) | `7.55 ms` | uutils sha512sum: `9.35 ms` | GNU sha512sum: `10.54 ms` | **1.24× faster** | **1.39× faster** |
| MD5 (4 MiB) | `9.40 ms` | uutils md5sum: `8.76 ms` | GNU md5sum: `10.14 ms` | 1.07× slower | **1.08× faster** |
| BLAKE2b (4 MiB) | `5.48 ms` | uutils b2sum: `5.59 ms` | GNU b2sum: `6.69 ms` | **1.02× faster** | **1.22× faster** |
| BLAKE3 (4 MiB) | `2.19 ms` (`bchef-hash`: `2.12 ms`) | b3sum (1T): `1.69 ms` / (MT): `1.33 ms` | — | 1.30× slower | — |
| JSON Minify (~2 MiB) | `9.29 ms` (`bchef-json`: `9.22 ms`) | jaq -c .: `50.39 ms` | jq -c .: `96.12 ms` | **5.42× faster** | **10.35× faster** |
| Regex Match (4 MiB) | `7.23 ms` | rg -o: `22.76 ms` | — | **3.15× faster** | — |
| Hex Dump (1 MiB) | `3.69 ms` | uutils od: `170.48 ms` | GNU od: `163.96 ms` | **46.22× faster** | **44.46× faster** |
| Gzip -6 Compress (4 MiB) | `13.32 ms` (`bchef-gz -6`: `13.28 ms`) | — | gzip -6: `9.67 ms` | — | 1.38× slower |
| Gunzip Decompress (4 MiB) | `2.39 ms` (`bchef-gz -d`: `2.34 ms`) | — | gzip -dc: `2.93 ms` | — | **1.22× faster** |
| Zstd Compress (4 MiB) | `2.11 ms` | — | zstd -c: `6.44 ms` | — | **3.06× faster** |
| Zstd Decompress (4 MiB) | `2.43 ms` | — | zstd -dc: `3.61 ms` | — | **1.48× faster** |
| Base64 Encode (32 MiB) | `5.21 ms` | uutils base64: `16.67 ms` | GNU base64: `20.27 ms` | **3.20× faster** | **3.89× faster** |
| Gunzip Decompress (32 MiB) | `12.76 ms` | — | gzip -dc: `18.69 ms` | — | **1.46× faster** |

### macOS (`arm64`, Apple M1 Virtual, 3 cores)

| Workload | `bchef` (Blood) | Rust Alternative | C / OS Alternative | vs Rust | vs C / OS |
|---|---:|---:|---:|---:|---:|
| Base64 Encode (4 MiB) | `4.56 ms` (`bchef-b64`: `7.37 ms`) | uutils base64: `5.15 ms` | — | **1.13× faster** | — |
| Base64 Decode (4 MiB) | `9.70 ms` | uutils base64 -d: `26.64 ms` | — | **2.75× faster** | — |
| Base32 Encode (4 MiB) | `1.60 ms` | uutils base32: `7.30 ms` | — | **4.57× faster** | — |
| SHA-256 (4 MiB) | `5.03 ms` (`bchef-hash`: `2.75 ms`) | uutils sha256sum: `6.52 ms` | GNU sha256sum: `7.44 ms` | **1.30× faster** | **1.48× faster** |
| SHA-1 (4 MiB) | `8.91 ms` | uutils sha1sum: `7.42 ms` | GNU sha1sum: `4.99 ms` | 1.20× slower | 1.79× slower |
| SHA-512 (4 MiB) | `5.98 ms` | uutils sha512sum: `11.84 ms` | GNU sha512sum: `8.66 ms` | **1.98× faster** | **1.45× faster** |
| MD5 (4 MiB) | `13.36 ms` | uutils md5sum: `18.05 ms` | GNU md5sum: `14.26 ms` | **1.35× faster** | **1.07× faster** |
| BLAKE2b (4 MiB) | `16.61 ms` | uutils b2sum: `15.75 ms` | — | 1.05× slower | — |
| BLAKE3 (4 MiB) | `8.49 ms` (`bchef-hash`: `3.90 ms`) | b3sum (1T): `3.67 ms` / (MT): `5.87 ms` | — | 2.32× slower | — |
| JSON Minify (~2 MiB) | `14.60 ms` (`bchef-json`: `15.26 ms`) | jaq -c .: `50.31 ms` | jq -c .: `168.58 ms` | **3.44× faster** | **11.54× faster** |
| Regex Match (4 MiB) | `5.23 ms` | rg -o: `17.29 ms` | — | **3.31× faster** | — |
| Hex Dump (1 MiB) | `6.00 ms` | uutils od: `190.87 ms` | GNU od: `126.07 ms` | **31.79× faster** | **20.99× faster** |
| Gzip -6 Compress (4 MiB) | `17.73 ms` (`bchef-gz -6`: `16.22 ms`) | — | gzip -6: `17.44 ms` | — | 1.02× slower |
| Gunzip Decompress (4 MiB) | `4.50 ms` (`bchef-gz -d`: `3.73 ms`) | — | gzip -dc: `3.13 ms` | — | 1.44× slower |
| Zstd Compress (4 MiB) | `3.39 ms` | — | zstd -c: `5.91 ms` | — | **1.74× faster** |
| Zstd Decompress (4 MiB) | `3.64 ms` | — | zstd -dc: `5.61 ms` | — | **1.54× faster** |
| Base64 Encode (32 MiB) | `8.97 ms` | uutils base64: `23.45 ms` | — | **2.61× faster** | — |
| Gunzip Decompress (32 MiB) | `6.12 ms` | — | gzip -dc: `8.77 ms` | — | **1.43× faster** |

*Note:* Virtual macOS arm64 runners show mild run-to-run variance on short (<10 ms) process runs; standalone binaries like `bchef-hash` SHA-256 (`2.75 ms`) and BLAKE3 (`3.90 ms`) minimize Mach-O startup overhead.

### Windows (`x86_64`, AMD EPYC 9V45, 4 cores)

| Workload | `bchef.exe` (Blood) | Rust Alternative | C / OS Alternative | vs Rust | vs C / OS |
|---|---:|---:|---:|---:|---:|
| Base64 Encode (4 MiB) | `6.97 ms` (`bchef-b64`: `7.87 ms`) | uutils base64: `15.41 ms` | — | **2.21× faster** | — |
| Base64 Decode (4 MiB) | `10.31 ms` | uutils base64 -d: `23.99 ms` | — | **2.33× faster** | — |
| Base32 Encode (4 MiB) | `7.36 ms` | uutils base32: `15.09 ms` | — | **2.05× faster** | — |
| SHA-256 (4 MiB) | `10.55 ms` (`bchef-hash`: `10.92 ms`) | uutils sha256sum: `16.73 ms` | — | **1.59× faster** | — |
| SHA-1 (4 MiB) | `9.86 ms` | uutils sha1sum: `15.62 ms` | — | **1.58× faster** | — |
| SHA-512 (4 MiB) | `10.92 ms` | uutils sha512sum: `15.62 ms` | — | **1.43× faster** | — |
| MD5 (4 MiB) | `11.66 ms` | uutils md5sum: `16.68 ms` | — | **1.43× faster** | — |
| BLAKE2b (4 MiB) | `11.35 ms` | uutils b2sum: `18.74 ms` | — | **1.65× faster** | — |
| BLAKE3 (4 MiB) | `7.14 ms` (`bchef-hash`: `7.40 ms`) | b3sum (1T): `8.77 ms` / (MT): `8.36 ms` | — | **1.23× faster** | — |
| JSON Minify (~2 MiB) | `10.55 ms` (`bchef-json`: `12.17 ms`) | jaq -c .: `126.90 ms` | jq -c .: `1036.16 ms` | **12.03× faster** | **98.25× faster** |
| Regex Match (4 MiB) | `10.69 ms` | rg -o: `46.05 ms` | — | **4.31× faster** | — |
| Hex Dump (1 MiB) | `6.87 ms` | uutils od: `163.68 ms` | — | **23.82× faster** | — |
| Gzip -6 Compress (4 MiB) | `11.33 ms` (`bchef-gz -6`: `10.69 ms`) | — | — | — | — |
| Gunzip Decompress (4 MiB) | `6.09 ms` (`bchef-gz -d`: `5.91 ms`) | — | — | — | — |
| Base64 Encode (32 MiB) | `11.89 ms` | uutils base64: `30.89 ms` | — | **2.60× faster** | — |

## BloodyChef Native vs Blood WASM vs CyberChef JS (`v11.7.0`)

Measured with `scripts/bench-wasm-vs-cyberchef.mjs` (`bun 1.5.0`, warmup=1, median of 5 runs, verified byte-for-byte parity / gunzip round-trip parity; CLI column includes process spawn + file I/O):

| Workload | Native (`bchef`) | Blood WASM | CyberChef JS | WASM vs CC |
|---|---:|---:|---:|---:|
| To Base64 (1 MiB) | `3.09 ms` | `3.20 ms` | `142.78 ms` | **44.68× faster** |
| From Base64 (1 MiB) | `4.09 ms` | `2.49 ms` | `33.76 ms` | **13.55× faster** |
| To Hex (1 MiB) | `3.77 ms` | `2.22 ms` | `216.76 ms` | **97.42× faster** |
| SHA-256 (1 MiB) | `3.37 ms` | `7.35 ms` | `91.04 ms` | **12.39× faster** |
| MD5 (1 MiB) | `3.34 ms` | `2.28 ms` | `89.35 ms` | **39.17× faster** |
| Gzip (1 MiB) | `4.02 ms` | `9.71 ms` | `146.21 ms` | **15.06× faster** |
| Gunzip (1 MiB) | `2.75 ms` | `1.73 ms` | `33.76 ms` | **19.51× faster** |
| JSON Minify (~1 MiB) | `7.37 ms` | `8.20 ms` | `26.93 ms` | **3.28× faster** |
| XOR (1 MiB, key='42') | `2.61 ms` | `1.08 ms` | `91.74 ms` | **84.57× faster** |
| Chain: B64d → Gunzip → JSON Minify | `8.09 ms` | `10.64 ms` | `49.61 ms` | **4.66× faster** |

## In-Browser Chromium Benchmark (Blood WASM vs Native Browser APIs)

Measured inside the built-in `BenchDialog` (1 warmup + median of 5 runs, includes Web Worker transfer overhead) vs native browser C++/Rust APIs (`btoa`, `crypto.subtle`, `CompressionStream`, `JSON.parse`):

| Workload | Blood WASM | Browser Web API | Speed / Rate |
|---|---:|---:|---:|
| To Base64 (1 MiB) | `2.80 ms` | `54.90 ms` | **19.61× faster** |
| SHA-256 (1 MiB) | `3.90 ms` | `3.00 ms` | `1.30× slower` |
| Gzip -6 (1 MiB) | `4.70 ms` | `5.70 ms` | **1.21× faster** |
| Gunzip (1 MiB) | `1.50 ms` | `1.90 ms` | **1.27× faster** |
| JSON Minify | `5.20 ms` | `2.40 ms` | `2.17× slower` |
| BLAKE3 (1 MiB) | `1.10 ms` | — | `909.1 MiB/s` |
| Zstd Compress (1 MiB) | `0.90 ms` | — | `1,111.1 MiB/s` |
| LZ4 Compress (1 MiB) | `0.80 ms` | — | `1,250.0 MiB/s` |
| Chain: B64d → Gunzip | `4.10 ms` | — | `243.9 MiB/s` |

## Operations Matrix (102 ops across 9 categories)

| Category | Count | Operations |
|---|---:|---|
| **Encoding** | 21 | `to_base64`, `from_base64`, `to_base32`, `from_base32`, `to_base58`, `from_base58`, `to_hex`, `from_hex`, `hex_dump`, `to_binary`, `from_binary`, `to_charcode`, `from_charcode`, `url_encode`, `url_decode`, `html_encode`, `html_decode`, `escape_unicode`, `unescape_unicode`, `punycode_encode`, `punycode_decode` |
| **Hashing** | 13 | `md5`, `sha1`, `sha256`, `sha384`, `sha512`, `sha3_256`, `sha3_512`, `keccak256`, `blake2b`, `blake2s`, `blake3`, `hmac`, `checksum` (CRC32, CRC32C, Adler32, FNV-1a 64, xxHash64) |
| **Compression** | 14 | `gzip`, `gunzip`, `deflate`, `inflate` (raw & zlib), `zstd_compress`, `zstd_decompress`, `brotli_compress`, `brotli_decompress`, `lz4_compress`, `lz4_decompress`, `snappy_compress`, `snappy_decompress`, `xz_compress`, `xz_decompress` |
| **Data Format** | 17 | `json_pretty`, `json_minify`, `json_to_csv`, `jwt_decode`, `url_parse`, `from_unix_timestamp`, `to_unix_timestamp`, `convert_base`, `swap_endianness`, `csv_to_json`, `toml_to_json`, `yaml_to_json`, `cbor_to_json`, `msgpack_to_json`, `md_to_html`, `pdf_text`, `binfmt_info` (ELF64/Mach-O 64/PE/ar/strings) |
| **Text & Bytes** | 14 | `xor`, `rot13`, `reverse`, `change_case`, `sort_lines`, `unique_lines`, `strip_whitespace`, `find_replace`, `split_join`, `bit_shift`, `count_stats` (Shannon entropy), `strip_ansi`, `regex_match`, `regex_replace` |
| **Archive** | 4 | `zip_list`, `zip_extract`, `tar_list`, `tar_extract` |
| **Media** | 3 | `mermaid_to_svg`, `color_convert`, `image_info` |
| **Crypto (Unaudited)** | 12 | `aes_gcm_encrypt`, `aes_gcm_decrypt`, `chacha20_poly1305_encrypt`, `chacha20_poly1305_decrypt`, `pbkdf2_sha256`, `hkdf_sha256`, `argon2id`, `ed25519_public`, `ed25519_sign`, `ed25519_verify`, `x25519_public`, `x25519_shared` |
| **Flow** | 4 | `fork`, `register`, `label`, `conditional_jump` (plus step **breakpoints** and **click-to-inspect** intermediate outputs) |

## Key Web UI Features
- **Mobile-first layout:** Bottom tab bar (`Input`, `Recipe`, `Output`), 44×44px touch targets (`@media (pointer: coarse)`), `100dvh`, `safe-area-inset-*`, bottom-sheet native `<dialog>` picker (centered command palette on desktop).
- **CyberChef interop:** Full **102/102** op mapping for BloodyChef JSON, CyberChef JSON arrays (unknown third-party ops flagged clearly), CyberChef `#recipe=` URL fragments (auto-imported on load), and `bchef bake "..."` CLI pipelines.
- **Debugging, highlighting & previews:** Duplicate step button, live wall-clock bake duration, per-step breakpoints, click-to-inspect intermediate outputs, XSS-safe syntax highlighting for JSON and HTML/SVG/XML, sandboxed HTML/SVG `Preview` tab (`<iframe sandbox="">`), Hex dump, Trace table, and smart MIME-based downloads.
- **Offline PWA & Device Benchmark:** Service Worker caches the app shell + WASM offline; built-in head-to-head WASM vs Browser JS/Web APIs benchmark modal (1 MiB workloads).
- **Customizable:** System/Light/Dark theme (`<meta name="color-scheme">` + `light-dark()`), Auto/Tabs/Split layout, Comfortable/Compact density, font size, word wrap, auto-bake, favorite ops.
