# BloodyChef (`bchef`)

> Fast, mobile-first CyberChef-inspired data transformation workbench powered by a single pure **Blood** engine targeting **WebAssembly** and **native Linux binaries** — **102 operations** across 9 categories, zero host WASM imports, offline PWA, standalone single-op binaries, and CyberChef recipe/URL import & export.
>
> **Live Demo:** https://xsavikx.github.io/bloodychef/

> **Warning (Pre-alpha):** Built with Blood `v0.0.26` (pre-alpha). Any cryptographic primitives from Blood `std.crypto` / `std.hash` are unaudited — do not use BloodyChef for production secrets.

See [PLAN.md](PLAN.md) for architecture and roadmap. Licensed under [MIT](LICENSE).

## Quick Start

### Prerequisites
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
./dist/bchef list
./dist/bchef list --category Hashing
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

### Run native benchmarks vs Linux tools
```sh
./scripts/bench-native.sh
```

## Artifact Sizes

| Artifact | Raw | Gzipped |
|---|---|---|
| `dist/bloodychef.wasm` (0 imports, 102 ops, 21 pure packages) | `4,906,261 B` (4.68 MiB) | `1,767,243 B` (1.69 MiB) |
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
| Base64 Encode (32 MiB) | `8.3 ms ± 0.8 ms` | `base64 -w0`: `31.1 ms ± 0.5 ms` | **`bchef` (`3.75×`)** |
| SHA-256 (32 MiB) | `87.6 ms ± 2.9 ms` | `sha256sum`: `83.9 ms ± 1.2 ms` | `sha256sum` (`1.04×`) |
| Gunzip (32 MiB) | `5.1 ms ± 0.1 ms` | `gzip -dc`: `91.7 ms ± 2.9 ms` | **`bchef` (`18.00×`)** |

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
- **CyberChef interop:** Import/export BloodyChef JSON, CyberChef JSON arrays (flags unsupported ops), CyberChef `#recipe=` URL fragments (auto-imported on load), and `bchef bake "..."` CLI pipelines.
- **Debugging, highlighting & previews:** Per-step breakpoints, click-to-inspect intermediate outputs, XSS-safe syntax highlighting for JSON and HTML/SVG/XML, sandboxed HTML/SVG `Preview` tab (`<iframe sandbox="">`), Hex dump, Trace table, and smart MIME-based downloads.
- **Offline PWA & Device Benchmark:** Service Worker caches the app shell + WASM offline; built-in head-to-head WASM vs Browser JS/Web APIs benchmark modal (1 MiB workloads).
- **Customizable:** System/Light/Dark theme (`<meta name="color-scheme">` + `light-dark()`), Auto/Tabs/Split layout, Comfortable/Compact density, font size, word wrap, auto-bake, favorite ops.
