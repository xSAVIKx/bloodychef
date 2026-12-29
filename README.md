# BloodyChef (`bchef`)

> Fast, mobile-first CyberChef-inspired data transformation workbench powered by a single pure **Blood** engine targeting **WebAssembly** and **native Linux binaries** — **102 operations** across 9 categories, zero host WASM imports, offline PWA, standalone single-op binaries, and CyberChef recipe/URL import & export.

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

## Native Benchmarks (`hyperfine`, warmup 3 / runs 10)

| Workload | `bchef` (Blood) | Linux Alternative | Winner |
|---|---|---|---|
| Base64 Encode (4 MiB) | `6.1 ms` *(1.1 ms user)* | `base64 -w0`: `4.3 ms` | `base64` (`1.42×`) |
| Base64 Decode (4 MiB) | `9.4 ms` | `base64 -d`: `10.9 ms` | **`bchef` (`1.16×`)** |
| Base32 Encode (4 MiB) | `17.1 ms` | `base32 -w0`: `6.7 ms` | `base32` (`2.54×`) |
| MD5 (4 MiB) | `10.5 ms` | `md5sum`: `11.6 ms` | **`bchef` (`1.10×`)** |
| SHA-256 (4 MiB) | `14.1 ms` | `sha256sum`: `13.2 ms` | `sha256sum` (`1.07×`) |
| BLAKE2b (4 MiB) | `7.4 ms` | `b2sum`: `6.3 ms` | `b2sum` (`1.17×`) |
| Gzip `-6` Compress (4 MiB) | `14.1 ms` | `gzip -6`: `18.3 ms` | **`bchef` (`1.30×`)** |
| Gunzip Decompress (4 MiB) | `3.9 ms` | `gzip -dc`: `16.5 ms` | **`bchef` (`4.28×`)** |
| Zstd Compress (4 MiB) | `4.9 ms` | `zstd -c`: `8.9 ms` | **`bchef` (`1.82×`)** |
| JSON Minify (~2 MiB) | `11.4 ms` | `jq -c .`: `126.3 ms` | **`bchef` (`11.13×`)** |
| Chained `from_base64 \| gunzip \| json_minify` | `14.9 ms` | `base64 -d \| gzip -d \| jq -c .`: `123.7 ms` | **`bchef` (`8.30×`)** |
| Standalone Tools (4 MiB) | `bchef-b64`: `8.7 ms` / `bchef-gz -6`: `13.4 ms` / `bchef-hash --alg sha256`: `13.5 ms` | `base64 -w0`: `7.2 ms` / `gzip -6`: `17.4 ms` / `sha256sum`: `11.9 ms` | **`bchef-gz` (`1.29×`)**, `base64` (`1.21×`), `sha256sum` (`1.13×`) |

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
