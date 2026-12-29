# BloodyChef (`bchef`) — Plan & Architecture

> A fast, mobile-first, CyberChef-inspired data transformation workbench powered by a single pure **Blood** engine that compiles to both **WebAssembly** (for the browser PWA) and **native Linux binaries** (`bchef`).

> **Note on Blood maturity:** Blood is early pre-alpha (`v0.0.26`). Any cryptography/TLS primitives used from Blood `std` are unaudited and must not be used for production secrets.

---

## 1. Goals

1. **Fix CyberChef's mobile UI/UX:** Bottom tab bar, 44×44px touch targets, bottom-sheet operation picker with instant search (no awkward touch drag-and-drop), 1-tap Magic auto-detect suggestions, and crisp dark/light customization.
2. **Blazing fast end-to-end execution:** Execute entire chained recipes inside Blood WASM linear memory (one copy in, one copy out) in a dedicated Web Worker with instant cancellation.
3. **One core, three outputs:** Share the same pure Blood `core/` package across:
   - `wasm/` (`bloodychef.wasm`, freestanding `wasm32-unknown-unknown`, zero host imports)
   - `cli/` (`bchef`, native Linux binary + future standalone single-op binaries)
   - `web/` (mobile-first Vite + TypeScript + Preact PWA)
4. **Reproducible native benchmarks:** Compare `bchef` directly against Linux native alternatives (`base64`, `sha256sum`, `gzip`, `jq`, and multi-process shell pipelines).
5. **Private → Public ready:** Run CI on private `[self-hosted, jobvm]` runners now, switching cleanly to public `ubuntu-latest` runners + static hosting when ready.

---

## 2. Architecture

```text
/srv/work/blood-playground
├── workspace.blood          # Blood workspace: core, wasm, cli
├── core/                    # bloodychef.core (caps: [], pure Blood)
│   ├── types.blood          # OpMeta, Recipe, ArgKV, BakeMeta, StepTrace, MagicSuggestion
│   ├── ops.blood            # Ops, catalog JSON, aliases, Magic auto-detector
│   ├── engine.blood         # Pipeline parser, timed recipe runner, binary envelope encoder
│   └── core_tests.blood     # Unit + golden vectors + property-based round-trip tests
├── wasm/                    # bloodychef.wasm (cdylib, wasm32-unknown-unknown, zero unsafe)
│   └── lib.blood            # chef_* C ABI using std.hot opaque u64 handles
├── cli/                     # bloodychef.cli (native binary: bchef)
│   ├── main.blood           # list, bake, magic, single-op subcommands
│   └── tools/               # Standalone single-op binaries: b64, hash, gz, json
├── web/                     # Mobile-first PWA (Vite + TypeScript + Preact + modern CSS)
│   ├── index.html           # viewport-fit=cover, color-scheme + FOUC guard, manifest
│   └── src/
│       ├── worker/          # Dedicated Web Worker + cancellable ChefClient
│       ├── lib/             # URL-hash sharing, localStorage prefs, hex formatter
│       └── components/      # Header, InputPane, RecipePane, OutputPane, OpPickerDialog, SettingsDialog
├── scripts/
│   ├── build-wasm.sh        # Build bloodychef.wasm and copy to web/public/
│   ├── build-tools.sh       # Build bchef and standalone bchef-{b64,hash,gz,json}
│   ├── package-release.sh   # Package web + linux tarballs with SHA256SUMS.txt
│   ├── test-wasm.mjs        # Node/Bun ABI, zero-imports, and parity tests
│   ├── test-cli.mjs         # Native CLI & standalone tools parity tests
│   ├── test-all.sh          # Full 4-layer verification suite
│   └── bench-native.sh      # hyperfine benchmark: bchef vs Linux native tools
└── .github/workflows/       # ci.yml (jobvm runners) + pages.yml (GitHub Pages)
```

### WASM Binary Envelope
`chef_bake(recipe_json, input)` returns an opaque `u64` handle to a buffer shaped:
```text
[meta_len: u32 LE][meta_json UTF-8 bytes][raw output bytes]
```
This keeps binary output (e.g. `gzip`) zero-base64 overhead across the WASM ↔ Worker boundary while shipping structured per-step timing, error location, and UTF-8 flags in the same call.

---

## 3. Phased Roadmap

### Phase 0 — Minimal Vertical Slice (Done)
- Workspace with `core/`, `wasm/`, `cli/`, and `web/`
- Self-describing JSON catalog (`chef_catalog`) driving dynamic UI controls
- Chained recipes with per-step timing & traces + pipeline syntax (`"from_base64 | gunzip | json_pretty"`)
- Mobile-first PWA (bottom tabs, bottom-sheet `<dialog>` picker, customizable `<dialog>` settings, Web Worker cancel, URL-hash recipe sharing, Hex/Text/Trace output views)
- Native `bchef` CLI + `hyperfine` benchmark script + `jobvm` CI workflow

### Phase 1 — Everyday Ops & Multi-Layer Testing (Done)
- Expanded pure-`std` `core/` into modular packs: `helpers.blood`, `ops_encoding.blood`, `ops_hash.blood`, `ops_compress.blood`, `ops_data.blood`, `ops_text.blood`, `ops_crypto.blood`, `ops.blood`
- Added Base32/Base58, Binary, Charcode, URL/HTML/Unicode/Punycode, Hex Dump, MD5/SHA-1/SHA-2/SHA-3/Keccak/BLAKE2/BLAKE3/HMAC/Checksums, Deflate/Zlib/Zstd, JWT Decode, Parse URI, Unix Timestamp, Convert Base, Swap Endianness, XOR, ROT13, Reverse, Case, Sort/Unique, Strip Whitespace/ANSI, Find/Replace, Split/Join, Bit Shift, Byte Stats/Entropy, and unaudited pre-alpha AEAD/KDF playground
- Unified 4-layer test suite (`./scripts/test-all.sh`): Blood unit + 50-seed property/fuzz tests, WASM 2 MiB + leak + parity tests, native CLI Linux parity tests, and Bun frontend unit tests

### Phase 2 — Power Features & CyberChef Ergonomics (Done)
- `fork` control flow, step breakpoints (`stopped_at_step`), and click-to-inspect intermediate outputs (`inspect_step`)
- Upgraded Magic auto-detect (Gzip, Zstd, Zlib, JSON, JWT, URL, Unix timestamp, HTML entities, URL-encoded, Binary, Hex, Base64 incl. gzip/zstd inside Base64)
- CyberChef recipe JSON import/export + `bchef bake "..."` CLI pipeline export
- Sandboxed HTML/SVG `Preview` tab (`<iframe sandbox="">`) and smart MIME-based downloads (`detected_mime`)
- Offline PWA Service Worker (`sw.js`) + SVG app icon + in-browser 1 MiB WASM benchmark modal (`BenchDialog.tsx`)
- CLI `--trace` and `list --category` flags

### Phase 3 — Extended Pure Blood Package Pack & Benchmarks (Done)
- Added 5 pure (`caps: []`, zero-FFI) Blood packages: `regex`, `brotli`, `csv`, `md` (+ `ansi`, `html`), `binfmt` (75 ops total)
- `dist/bloodychef.wasm`: `2,709,439 B` raw / `1,001,352 B` gzip (0 host imports); `dist/bchef`: `3.0 MiB`
- 11-matchup `hyperfine` native benchmark suite vs `base64`, `base32`, `md5sum`, `sha256sum`, `b2sum`, `gzip`, `zstd`, `jq`, and chained pipelines

### Phase 4 — Extended Ecosystem, Packaging & Release (Done)
- Added 16 more pure Blood packages (21 total) covering `toml`, `yaml`, `cbor`, `msgpack`, `lz4`, `snappy`, `xz`, `zip`, `tar`, `pdf`, `mermaid`, `color`, `image`, plus `json_to_csv`, Ed25519/X25519 (unaudited pre-alpha), and Flow ops (`register`, `label`, `conditional_jump`) — **102 ops across 9 categories**
- Standalone single-op binaries under `cli/tools/`: `bchef-b64` (`206K`), `bchef-json` (`249K`), `bchef-hash` (`370K`), `bchef-gz` (`427K`), alongside `bchef` (`5.0M`)
- Web UI polish: CyberChef `#recipe=` URL fragment auto-import, XSS-safe JSON & HTML/SVG/XML syntax highlighting, head-to-head WASM vs Browser JS/Web APIs benchmark modal (1 MiB workloads)
- Release packaging (`./scripts/package-release.sh` → `bloodychef-web.tar.gz` `1.8M`, `bloodychef-linux-x86_64.tar.gz` `4.9M`, `SHA256SUMS.txt`) and GitHub Pages workflow (`.github/workflows/pages.yml`)
- Expanded `hyperfine` native benchmark suite to 12 matchups (incl. standalone tools)
- *Optional future micro-optimization:* Chunked streaming fd I/O for very large files (currently skipped to keep `cli/main.blood` pure `std.sys.Host` without `Libc` FFI)

---

## 4. Customization & Device Flexibility

- **Theme:** System (default), Light, or Dark via `<meta name="color-scheme">` + CSS `light-dark()` with zero-FOUC inline init script
- **Layout:** Auto (container-query adaptive: bottom tabs on mobile, 2-pane tablet, 3-pane desktop), forced Tabs, or forced Split
- **Density:** Comfortable (44px+ touch targets) or Compact
- **Editor:** Font size (`sm`/`md`/`lg`), Word wrap toggle, Auto-bake toggle, Favorite ops
- **Sharing:** Stateless `#recipe=` URL-hash fragments
