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
| `dist/bloodychef.wasm` (0 imports, 102 ops, 21 pure packages) | `5,095,617 B` (4.86 MiB) | `1,825,979 B` (1.74 MiB, `-9`) |
| `dist/bchef` (native Linux x86-64 release) | `5,195,392 B` (5.0 MiB) | — |
| `dist/bchef-b64` (standalone Base64 tool) | `210,352 B` (206 KiB) | — |
| `dist/bchef-json` (standalone JSON tool) | `254,576 B` (249 KiB) | — |
| `dist/bchef-hash` (standalone Hash tool) | `378,032 B` (370 KiB) | — |
| `dist/bchef-gz` (standalone Gzip tool) | `437,168 B` (427 KiB) | — |
| `dist/release/bloodychef-web.tar.gz` | `1.8 MiB` | — |
| `dist/release/bloodychef-linux-x86_64.tar.gz` | `4.9 MiB` | — |
| `web/dist` app shell (JS + CSS + Worker + HTML) | Vite + Preact | cached offline by Service Worker |

## Native Benchmarks (`hyperfine`)

| Workload | `bchef` (Blood) | Linux Alternative | Winner |
|---|---|---|---|
| Base64 Encode (4 MiB) | `6.3 ms ± 0.1 ms` *(1.4 ms user)* | `base64 -w0`: `5.4 ms ± 0.8 ms` | `base64` (`1.15×`) |
| Base64 Decode (4 MiB) | `8.9 ms ± 0.1 ms` | `base64 -d`: `11.8 ms ± 0.3 ms` | **`bchef` (`1.34×`)** |
| Base32 Encode (4 MiB) | `10.3 ms ± 0.5 ms` | `base32 -w0`: `6.1 ms ± 0.1 ms` | `base32` (`1.70×`) |
| MD5 (4 MiB) | `8.6 ms ± 0.1 ms` | `md5sum`: `7.9 ms ± 0.2 ms` | `md5sum` (`1.09×`) |
| SHA-1 (4 MiB) | `8.8 ms ± 0.5 ms` | `sha1sum`: `8.1 ms ± 0.1 ms` | `sha1sum` (`1.09×`) |
| SHA-256 (4 MiB) | `13.6 ms ± 0.2 ms` | `sha256sum`: `13.0 ms ± 2.0 ms` | `sha256sum` (`1.05×`) |
| SHA-256 vs OpenSSL (4 MiB) | `12.7 ms ± 0.1 ms` | `openssl dgst -sha256`: `14.4 ms ± 1.5 ms` | **`bchef` (`1.14×`)** |
| SHA-512 (4 MiB) | `9.4 ms ± 0.2 ms` | `sha512sum`: `8.5 ms ± 0.6 ms` | `sha512sum` (`1.10×`) |
| BLAKE2b (4 MiB) | `9.2 ms ± 0.4 ms` | `b2sum`: `6.1 ms ± 0.1 ms` | `b2sum` (`1.50×`) |
| Gzip `-6` Compress (4 MiB) | `14.0 ms ± 0.4 ms` | `gzip -6`: `19.3 ms ± 0.7 ms` | **`bchef` (`1.38×`)** |
| Gunzip Decompress (4 MiB) | `3.9 ms ± 0.2 ms` | `gzip -dc`: `12.7 ms ± 0.7 ms` | **`bchef` (`3.23×`)** |
| Zstd Compress (4 MiB) | `4.1 ms ± 0.1 ms` | `zstd -c`: `6.7 ms ± 0.5 ms` | **`bchef` (`1.64×`)** |
| Zstd Decompress (4 MiB) | `3.9 ms ± 0.2 ms` | `zstd -dc`: `3.2 ms ± 0.3 ms` | `zstd` (`1.23×`) |
| XZ Compress (1 MiB) | `8.4 ms ± 0.3 ms` | `xz -c`: `22.2 ms ± 0.5 ms` | **`bchef` (`2.66×`)** |
| XZ Decompress (1 MiB) | `2.2 ms ± 0.0 ms` | `xz -dc`: `2.9 ms ± 0.2 ms` | **`bchef` (`1.29×`)** |
| JSON Minify (~2 MiB) | `9.8 ms ± 0.7 ms` | `jq -c .`: `116.2 ms ± 11.2 ms` | **`bchef` (`11.87×`)** |
| YAML → JSON (336 KB) | `9.2 ms ± 0.9 ms` | `yq -o=json`: `99.8 ms ± 3.6 ms` | **`bchef` (`10.80×`)** |
| CSV → JSON (966 KB) | `52.0 ms ± 7.8 ms` | `python3` (`csv`+`json`): `98.6 ms ± 1.9 ms` | **`bchef` (`1.90×`)** |
| Regex Match (4 MiB) | `8.8 ms ± 0.3 ms` | `rg -o`: `28.1 ms ± 2.9 ms` | **`bchef` (`3.19×`)** |
| Hex Dump (1 MiB) | `15.1 ms ± 1.5 ms` | `od -Ax -tx1 -v`: `182.4 ms ± 15.8 ms` | **`bchef` (`12.06×`)** |
| Chained `from_base64 \| gunzip \| json_minify` | `14.4 ms ± 0.5 ms` | `base64 -d \| gzip -d \| jq -c .`: `117.3 ms ± 12.1 ms` | **`bchef` (`8.16×`)** |
| Standalone Tools (4 MiB) | `bchef-b64`: `7.1 ms` / `bchef-gz -6`: `12.4 ms` / `bchef-hash --alg sha256`: `13.3 ms` | `base64 -w0`: `5.3 ms` / `gzip -6`: `18.8 ms` / `sha256sum`: `12.3 ms` | **`bchef-gz` (`1.51×`)**, `base64` (`1.34×`), `sha256sum` (`1.08×`) |

### Startup Latency, Peak RSS & 32 MiB Scaling

| Measurement | `bchef` / Standalone | Linux Alternative | Notes |
|---|---|---|---|
| Empty-input startup | `bchef`: `744.5 µs` / `bchef-b64`: `1.1 ms` | `base64 -w0`: `573.5 µs` / `jq -c .`: `2.3 ms` / `python3`: `12.2 ms` | `bchef` starts **16× faster** than `python3` |
| Peak RSS (4 MiB Base64) | `bchef`: `12.21 MiB` / `bchef-b64`: `11.63 MiB` | `base64 -w0`: `11.63 MiB` | Identical RSS at 4 MiB |
| Peak RSS (~2 MiB JSON) | `bchef json-minify`: `11.76 MiB` | `jq -c .`: `23.44 MiB` | **2× lower** RSS than `jq` |
| Peak RSS (32 MiB Base64) | `bchef`: `77.43 MiB` | `base64 -w0`: `11.76 MiB` | Whole-buffer read vs streaming fd I/O |
| Base64 Encode (32 MiB) | `44.8 ms ± 1.4 ms` | `base64 -w0`: `32.8 ms ± 0.6 ms` | `base64` (`1.37×`) |
| SHA-256 (32 MiB) | `102.5 ms ± 4.0 ms` | `sha256sum`: `86.5 ms ± 4.4 ms` | `sha256sum` (`1.19×`) |
| Gunzip (32 MiB) | `25.4 ms ± 0.7 ms` | `gzip -dc`: `93.4 ms ± 4.0 ms` | **`bchef` (`3.68×`)** |

## BloodyChef Native vs Blood WASM vs CyberChef JS (`v11.7.0`)

Measured with `scripts/bench-wasm-vs-cyberchef.mjs` (`bun 1.5.0`, warmup=1, median of 5 runs, verified byte-for-byte parity / gunzip round-trip parity; CLI column includes process spawn + file I/O):

| Workload | Native (`bchef`) | Blood WASM | CyberChef JS | WASM vs CC |
|---|---:|---:|---:|---:|
| To Base64 (1 MiB) | `4.02 ms` | `3.04 ms` | `124.51 ms` | **40.99× faster** |
| From Base64 (1 MiB) | `4.02 ms` | `2.48 ms` | `29.21 ms` | **11.76× faster** |
| To Hex (1 MiB) | `7.46 ms` | `5.58 ms` | `259.78 ms` | **46.57× faster** |
| SHA-256 (1 MiB) | `3.83 ms` | `10.14 ms` | `76.22 ms` | **7.51× faster** |
| MD5 (1 MiB) | `2.84 ms` | `1.93 ms` | `79.29 ms` | **41.18× faster** |
| Gzip (1 MiB) | `4.07 ms` | `5.27 ms` | `129.98 ms` | **24.65× faster** |
| Gunzip (1 MiB) | `2.43 ms` | `1.61 ms` | `32.91 ms` | **20.45× faster** |
| JSON Minify (~1 MiB) | `6.37 ms` | `8.28 ms` | `25.39 ms` | **3.07× faster** |
| XOR (1 MiB, key='42') | `5.89 ms` | `10.78 ms` | `86.26 ms` | **8.00× faster** |
| Chain: B64d → Gunzip → JSON Minify | `9.00 ms` | `10.32 ms` | `41.85 ms` | **4.05× faster** |

## In-Browser Chromium Benchmark (Blood WASM vs Native Browser APIs)

Measured inside the built-in `BenchDialog` (includes Web Worker transfer overhead) vs native browser C++/Rust APIs (`btoa`, `crypto.subtle`, `CompressionStream`, `JSON.parse`):

| Workload | Blood WASM | Browser Web API | Speed / Rate |
|---|---:|---:|---:|
| To Base64 (1 MiB) | `7.30 ms` | `52.50 ms` | **7.19× faster** |
| SHA-256 (1 MiB) | `24.90 ms` | `3.30 ms` | `7.55× slower` |
| Gzip -6 (1 MiB) | `6.10 ms` | `5.80 ms` | `1.05× slower` |
| Gunzip (1 MiB) | `4.40 ms` | `2.50 ms` | `1.76× slower` |
| JSON Minify | `6.10 ms` | `2.90 ms` | `2.10× slower` |
| BLAKE3 (1 MiB) | `4.30 ms` | — | `232.6 MiB/s` |
| Zstd Compress (1 MiB) | `2.90 ms` | — | `344.8 MiB/s` |
| LZ4 Compress (1 MiB) | `2.70 ms` | — | `370.4 MiB/s` |
| Chain: B64d → Gunzip | `2.90 ms` | — | `344.8 MiB/s` |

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
