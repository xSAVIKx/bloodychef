import type { OpMeta, OutputMode, RecipeStep } from "../types";
import { nextStepUid } from "./storage";

export interface OpExample {
  input?: string;
  inputBase64?: string;
  fileName?: string;
  args?: Array<{ key: string; value: string }>;
  steps?: Array<{ op: string; args?: Array<{ key: string; value: string }> }>;
  outputMode?: OutputMode;
}

export interface ShowcaseRecipe {
  slug: string;
  title: string;
  ops: string;
  description: string;
  steps: Array<{ op: string; args?: Array<{ key: string; value: string }> }>;
  input?: string;
  inputBase64?: string;
  fileName?: string;
  outputMode?: OutputMode;
}

export interface ResolvedDemo {
  label: string;
  steps: Array<{ op: string; args?: Array<{ key: string; value: string }> }>;
  input?: string;
  inputBase64?: string;
  fileName?: string;
  outputMode?: OutputMode;
}

export const DEFAULT_INPUT = "Hello, BloodyChef!";

const SAMPLE_JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzQyIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSIsInJvbGUiOiJlbmdpbmVlciIsImlhdCI6MTc2NzA0NzQwMCwiZXhwIjoxNzY3MTMzODAwfQ.Ymxvb2R5Y2hlZi1kZW1vLXNpZ25hdHVyZS0zMmIh";

const SAMPLE_B64_GZ_JSON =
  "H4sIAAAAAAAAA6tWSiwoULJScsrJz0+pdM5ITVPSUUrNS8/MS4WJKoQ7BvsCRfMLipWsDA2MdJTSEotLlKxKikpTdZRKEovSU0uAMtFK5YnFuUB1OZl5pRVAOjcxOb8YSJdn5qXklxcrxdYCAGW3ViBtAAAA";

const SAMPLE_YAML = `app: BloodyChef
engine: Blood WASM
version: 0.0.26
features:
  - zero-unsafe
  - zero-imports
  - offline-pwa
targets:
  web: wasm32
  native:
    - linux-x64
    - darwin-arm64
    - win32-x64
`;

const SAMPLE_MERMAID = `graph LR
  A[Input Bytes] --> B[Blood WASM]
  B --> C{Pipeline}
  C --> D[Text / JSON]
  C --> E[Hex Dump]
  C --> F[SVG Preview]
`;

const SAMPLE_JSON_PRETTY = JSON.stringify(
  {
    app: "BloodyChef",
    engine: "Blood WASM",
    ops: 102,
    mobile_first: true,
    targets: ["wasm", "linux", "macos", "windows"],
  },
  null,
  2,
);

const SAMPLE_JSON_MINIFIED =
  '{"app":"BloodyChef","engine":"Blood WASM","ops":102,"fast":true,"targets":["wasm","linux","macos","windows"]}';

const SAMPLE_JSON_ARRAY = JSON.stringify([
  { name: "to_base64", category: "Encoding", speedup: "44.7x" },
  { name: "to_hex", category: "Encoding", speedup: "97.4x" },
  { name: "blake3", category: "Hashing", speedup: "1.22x" },
  { name: "json_minify", category: "Data Format", speedup: "5.34x" },
]);

const SAMPLE_CSV = `op,category,speedup,pure_blood
to_base64,Encoding,44.7x,true
to_hex,Encoding,97.4x,true
json_minify,Data Format,5.34x,true
hex_dump,Encoding,47.0x,true
`;

const SAMPLE_TOML = `[app]
name = "BloodyChef"
ops = 102
offline_pwa = true

[build]
opt_level = 3
lto = "full"
targets = ["wasm", "linux", "macos", "windows"]
`;

const SAMPLE_MARKDOWN = `# BloodyChef

Fast data transformation powered by **pure Blood** WebAssembly.

- **102 operations** across 9 categories
- Zero \`unsafe\` blocks, zero WASM host imports
- Runs offline in any modern browser

\`\`\`sh
echo -n "Hello, Blood!" | bchef blake3
\`\`\`
`;

const SAMPLE_LOG_STATS = `2026-12-29T22:30:00Z INFO  worker ready wasm=4.68MiB ops=102 imports=0
2026-12-29T22:30:01Z INFO  bake chain="from_base64|gunzip|json_pretty" bytes=2048
2026-12-29T22:30:02Z WARN  token=9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08
2026-12-29T22:30:03Z INFO  sha256 complete duration=3.2ms
`;

const SAMPLE_EMAILS = `Reach the team for demos or bug reports:
  core-team@bloodychef.dev
  benchmarks@example.org
  security@blood-lang.org
Invalid entries ignored: foo@, @bar.com, plain-text
`;

// Verified binary fixtures (generated directly from web/public/bloodychef.wasm)
const FX_GZIP =
  "H4sIAAAAAAAAAx3KwQ2AIAxG4btT/G6gbqAO4RmkxiZYSAsmbC/x+PK9LaYU2n7TBa1imKcFuSrhB6RM6gqnLoGVzhIbWHCQX83o8T2dBEh/XoJnccpk4/AB9FFnPVcAAAA=";
const FX_DEFLATE_RAW =
  "HcrBDYAgDEbhu1P8bqBuoA7hGaTGJlhICyZsL/H48r0tphTaftMFrWKYpwW5KuEHpEzqCqcugZXOEhtYcJBfzejxPZ0ESH9egmdxymTj8AE=";
const FX_ZSTD =
  "KLUv/SRXfQIAIoURF5CrDQCIiAySNOCwItbMVZHqSHWOR9QFQNCYfJrn2OQ6PdJ7S4fB7uIgcs23tBLkRG/dXMeo9kdm6oQwvJXxFVyOhnaTEQFUFAQCcdT1yoo=";
const FX_BROTLI =
  "CysAAACouXU7/ewEtRPUTjX/3IsP83/8b8JqIpWi8qOY5XG+/MC7BtZlQ+3O4INVdmpiGsjifLcyIIqL0x7BXyoDpBlKTX5GEiUXjnka";
const FX_LZ4 =
  "BCJNGGxwVwAAAAAAAAAdVwAAgEJsb29keUNoZWYgcnVucyAxMDIgcHVyZSBCbG9vZCBvcGVyYXRpb25zIGRpcmVjdGx5IGluIFdlYkFzc2VtYmx5IGFuZCBuYXRpdmUgYmluYXJpZXMhCgAAAADVuj81";
const FX_SNAPPY =
  "/wYAAHNOYVBwWQFbAACH8SRUQmxvb2R5Q2hlZiBydW5zIDEwMiBwdXJlIEJsb29kIG9wZXJhdGlvbnMgZGlyZWN0bHkgaW4gV2ViQXNzZW1ibHkgYW5kIG5hdGl2ZSBiaW5hcmllcyEK";
const FX_XZ =
  "/Td6WFoAAATm1rRGAsBaVyEBDAC1ksV54ABWAFJdACEbCfhkPlneKjpx2xEuz8C5JTaf3dc1l+PeC/qkP6QJIQ1/SPKoMw4YIKQJN7nOX7EsMYI+R4/st3t6ELqofz4feAneB3pOXcJYS7KnPhWSGQAAAABm39UWixGNYAABbldVN/cuH7bzfQEAAAAABFla";
const FX_AES_GCM_CT = "6bDMEaid6mwiKyuYWuZmQbqXDV6aOCen36l1pUu2hMSydSOSF/bvQsKxq7qYWrc=";
const FX_CHACHA_CT = "Ojkfq1R+mDhBHhFLyld/d3bRWyWj3twFJEPZR0iKvnCJsz+6iDVuXYKzlVdy0Tc=";
const FX_CBOR = "o2NhcHBqQmxvb2R5Q2hlZmNvcHMYZmRmYXN09Q==";
const FX_MSGPACK = "g6NhcHCqQmxvb2R5Q2hlZqNvcHNmpGZhc3TD";
const FX_ZIP =
  "UEsDBBQAAAAAAAAAAABaHfk5IwAAACMAAAAJAAAAaGVsbG8udHh0SGVsbG8gZnJvbSBCbG9vZHlDaGVmIFpJUCBhcmNoaXZlIQpQSwECFAAUAAAAAAAAAAAAWh35OSMAAAAjAAAACQAAAAAAAAAAAAAAAAAAAAAAaGVsbG8udHh0UEsFBgAAAAABAAEANwAAAEoAAAAAAA==";
const FX_TAR =
  "aGVsbG8udHh0AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAwMDA2NDQAMDAwMDAwMAAwMDAwMDAwADAwMDAwMDAwMDQzADAwMDAwMDAwMDAwADAwNzYwNgAgMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB1c3RhcgAwMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABIZWxsbyBmcm9tIEJsb29keUNoZWYgVEFSIGFyY2hpdmUhCgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
const FX_PNG_1X1 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const FX_PDF =
  "JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFszIDAgUl0gL0NvdW50IDEgPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA2MTIgNzkyXSAvUmVzb3VyY2VzIDw8IC9Gb250IDw8IC9GMSA1IDAgUiA+PiA+PiAvQ29udGVudHMgNCAwIFIgPj4KZW5kb2JqCjQgMCBvYmoKPDwgL0xlbmd0aCA1NyA+PgpzdHJlYW0KQlQgL0YxIDEyIFRmIDcyIDcyMCBUZCAoSGVsbG8gZnJvbSBCbG9vZHlDaGVmIFBERiEpIFRqIEVUCmVuZHN0cmVhbQplbmRvYmoKNSAwIG9iago8PCAvVHlwZSAvRm9udCAvU3VidHlwZSAvVHlwZTEgL0Jhc2VGb250IC9IZWx2ZXRpY2EgPj4KZW5kb2JqCnhyZWYKMCA2CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAwOSAwMDAwMCBuIAowMDAwMDAwMDU4IDAwMDAwIG4gCjAwMDAwMDAxMTUgMDAwMDAgbiAKMDAwMDAwMDI0MSAwMDAwMCBuIAowMDAwMDAwMzQ4IDAwMDAwIG4gCnRyYWlsZXIKPDwgL1NpemUgNiAvUm9vdCAxIDAgUiA+PgpzdGFydHhyZWYKNDE4CiUlRU9GCg==";
const FX_ELF64 =
  "f0VMRgIBAQAAAAAAAAAAAAIAPgABAAAAABBAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAA==";

// RFC 8032 / RFC 7748 test vectors (matching core/ops_ext_tests.blood)
const ED25519_SEED = "9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60";
const ED25519_PUB = "d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a";
const ED25519_SIG =
  "d945fb92d14dc6322f47e6f97450bd8ac6719a74ed175bbcb0d6c8d1d688022dcd793d6a5664c8613424e3d8f0e54c18753dd3b908705b1f1826c28a850e3e0b";
const X25519_SECRET_1 = "77076d0a7318a57d3c16c17251b26645df4c2f87ebc0992ab177fba51db92c2a";
const X25519_PEER_2 = "de9edb7d7b7dc1b4d35b61c2ece435373f8343c85b78674dadfc7e146f882b4f";

export const SHOWCASE_RECIPES: ShowcaseRecipe[] = [
  {
    slug: "jwt",
    title: "JWT Inspector",
    ops: "jwt_decode",
    description: "Decode header, payload, and signature hex cleanly without leaving the browser.",
    steps: [{ op: "jwt_decode" }],
    input: SAMPLE_JWT,
  },
  {
    slug: "b64-gz-json",
    title: "Base64 → Gunzip → JSON",
    ops: "from_base64 | gunzip | json_pretty",
    description: "Classic multi-step CyberChef chain running in one zero-copy WASM pipeline.",
    steps: [{ op: "from_base64" }, { op: "gunzip" }, { op: "json_pretty" }],
    input: SAMPLE_B64_GZ_JSON,
  },
  {
    slug: "blake3",
    title: "SHA-256 & BLAKE3",
    ops: "blake3",
    description: "Compute fast digests with pure Blood std.hash (pre-alpha, unaudited).",
    steps: [{ op: "blake3" }],
    input: "BloodyChef fast hashing benchmark payload",
  },
  {
    slug: "mermaid-svg",
    title: "Mermaid → SVG Preview",
    ops: "mermaid_to_svg",
    description: "Render Mermaid diagrams to standalone SVG inside a sandboxed preview iframe.",
    steps: [{ op: "mermaid_to_svg", args: [{ key: "theme", value: "dark" }] }],
    input: SAMPLE_MERMAID,
    outputMode: "preview",
  },
  {
    slug: "yaml-minify",
    title: "YAML → JSON → Minify",
    ops: "yaml_to_json | json_minify",
    description: "Convert YAML 1.2.2 configs and minify output in a single fast pass.",
    steps: [{ op: "yaml_to_json" }, { op: "json_minify" }],
    input: SAMPLE_YAML,
  },
  {
    slug: "entropy-stats",
    title: "Entropy & Byte Stats",
    ops: "count_stats",
    description: "Inspect byte count, printable ratio, and Shannon entropy for triage.",
    steps: [{ op: "count_stats" }],
    input: SAMPLE_LOG_STATS,
  },
];

export const OP_EXAMPLES: Record<string, OpExample> = {
  // Encoding (21)
  to_base64: { input: "Hello, BloodyChef!" },
  from_base64: { input: "SGVsbG8gZnJvbSBCbG9vZHlDaGVmIQ==" },
  to_base32: { input: "BloodyChef!" },
  from_base32: { input: "IJWG633EPFBWQZLGEE======" },
  to_base58: { input: "BloodyChef WASM" },
  from_base58: { input: "2rnQhBsEQk9T5TPUT5bT2" },
  to_hex: { input: "BloodyChef!" },
  from_hex: { input: "426c6f6f64794368656621" },
  hex_dump: { input: "BloodyChef canonical hex dump preview — 0123456789abcdef\n" },
  to_binary: { input: "Blood" },
  from_binary: { input: "01000010 01101100 01101111 01101111 01100100" },
  to_charcode: { input: "Chef!" },
  from_charcode: { input: "43 68 65 66 21" },
  url_encode: { input: "https://example.org/search?q=Bloody Chef & WASM=100%" },
  url_decode: { input: "https%3A%2F%2Fexample.org%2Fsearch%3Fq%3DBloody%20Chef%20%26%20WASM%3D100%25" },
  html_encode: { input: `<script>alert("BloodyChef & 'WASM'")</script>` },
  html_decode: { input: "&lt;strong&gt;BloodyChef&lt;/strong&gt; &amp; &quot;WASM&quot; &#x2713;" },
  escape_unicode: { input: "BloodyChef — café, 日本語, 🔥" },
  unescape_unicode: { input: "BloodyChef \\u2014 caf\\u00e9, \\u65e5\\u672c\\u8a9e, \\uD83D\\uDD25" },
  punycode_encode: { input: "bücher" },
  punycode_decode: { input: "bcher-kva" },

  // Hashing (13)
  md5: { input: "Hello, BloodyChef!" },
  sha1: { input: "Hello, BloodyChef!" },
  sha256: { input: "Hello, BloodyChef!" },
  sha384: { input: "Hello, BloodyChef!" },
  sha512: { input: "Hello, BloodyChef!" },
  sha3_256: { input: "Hello, BloodyChef!" },
  sha3_512: { input: "Hello, BloodyChef!" },
  keccak256: { input: "transfer(address,uint256)" },
  blake2b: { input: "BloodyChef fast digest" },
  blake2s: { input: "BloodyChef fast digest" },
  blake3: { input: "BloodyChef fast hashing benchmark payload" },
  hmac: { input: "GET /api/v1/items?limit=10", args: [{ key: "alg", value: "sha256" }, { key: "key", value: "demo-secret" }] },
  checksum: { input: "123456789", args: [{ key: "alg", value: "crc32" }] },

  // Compression (14)
  gzip: { input: "BloodyChef compresses repetitive text! BloodyChef compresses repetitive text!\n", outputMode: "hex" },
  gunzip: { inputBase64: FX_GZIP, fileName: "sample.gz" },
  deflate: { input: "BloodyChef raw deflate demo! BloodyChef raw deflate demo!\n", outputMode: "hex" },
  inflate: { inputBase64: FX_DEFLATE_RAW, fileName: "sample.deflate", args: [{ key: "format", value: "raw" }] },
  zstd_compress: { input: "BloodyChef Zstandard compression demo! BloodyChef Zstandard compression demo!\n", outputMode: "hex" },
  zstd_decompress: { inputBase64: FX_ZSTD, fileName: "sample.zst" },
  brotli_compress: { input: "BloodyChef Brotli compression demo! BloodyChef Brotli compression demo!\n", outputMode: "hex" },
  brotli_decompress: { inputBase64: FX_BROTLI, fileName: "sample.br" },
  lz4_compress: { input: "BloodyChef LZ4 frame compression demo! BloodyChef LZ4 frame compression demo!\n", outputMode: "hex" },
  lz4_decompress: { inputBase64: FX_LZ4, fileName: "sample.lz4" },
  snappy_compress: { input: "BloodyChef Snappy compression demo! BloodyChef Snappy compression demo!\n", outputMode: "hex" },
  snappy_decompress: { inputBase64: FX_SNAPPY, fileName: "sample.sz" },
  xz_compress: { input: "BloodyChef XZ/LZMA2 compression demo! BloodyChef XZ/LZMA2 compression demo!\n", outputMode: "hex" },
  xz_decompress: { inputBase64: FX_XZ, fileName: "sample.xz" },

  // Data Format (17)
  json_pretty: { input: SAMPLE_JSON_MINIFIED },
  json_minify: { input: SAMPLE_JSON_PRETTY },
  json_to_csv: { input: SAMPLE_JSON_ARRAY },
  jwt_decode: { input: SAMPLE_JWT },
  url_parse: { input: "https://xsavikx.github.io:443/bloodychef/app/?mode=fast&ops=102#demo=jwt" },
  from_unix_timestamp: { input: "1767047400", args: [{ key: "unit", value: "s" }] },
  to_unix_timestamp: { input: "2026-12-29T22:30:00Z", args: [{ key: "unit", value: "s" }] },
  convert_base: { input: "255", args: [{ key: "from_base", value: "10" }, { key: "to_base", value: "16" }] },
  swap_endianness: { input: "ABCD", args: [{ key: "word_size", value: "4" }] },
  csv_to_json: { input: SAMPLE_CSV },
  toml_to_json: { input: SAMPLE_TOML },
  yaml_to_json: { input: SAMPLE_YAML },
  cbor_to_json: { inputBase64: FX_CBOR, fileName: "sample.cbor" },
  msgpack_to_json: { inputBase64: FX_MSGPACK, fileName: "sample.msgpack" },
  md_to_html: { input: SAMPLE_MARKDOWN, outputMode: "preview" },
  pdf_text: { inputBase64: FX_PDF, fileName: "sample.pdf" },
  binfmt_info: { inputBase64: FX_ELF64, fileName: "sample.elf" },

  // Text & Bytes (14)
  xor: { input: "XOR symmetric demo!", args: [{ key: "key", value: "42" }], outputMode: "hex" },
  rot13: { input: "OynqqlPurf EBG13 qrpbqr!", args: [{ key: "shift", value: "13" }] },
  reverse: { input: "feChydoolB", args: [{ key: "mode", value: "bytes" }] },
  change_case: { input: "bloodyChef data workbench", args: [{ key: "mode", value: "title" }] },
  sort_lines: { input: "zstd\nbrotli\ngzip\nlz4\nsnappy\ngzip\nxz", args: [{ key: "order", value: "asc" }, { key: "unique", value: "true" }] },
  unique_lines: { input: "alpha\nbeta\nalpha\ngamma\nbeta\ndelta" },
  strip_whitespace: { input: "   BloodyChef   \n\n   trimmed cleanly   \n", args: [{ key: "mode", value: "lines" }] },
  find_replace: { input: "CyberChef is fast, CyberChef is everywhere.", args: [{ key: "find", value: "CyberChef" }, { key: "replace", value: "BloodyChef" }] },
  split_join: { input: "base64,hex,sha256,gzip,zstd", args: [{ key: "split", value: "," }, { key: "join", value: "\\n" }] },
  bit_shift: { input: "Blood", args: [{ key: "mode", value: "rol" }, { key: "amount", value: "1" }], outputMode: "hex" },
  count_stats: { input: SAMPLE_LOG_STATS },
  strip_ansi: { input: "\x1b[31mERROR\x1b[0m: \x1b[1mWASM\x1b[0m check \x1b[32mpassed\x1b[0m!\n" },
  regex_match: { input: SAMPLE_EMAILS },
  regex_replace: { input: "api_key=sk_live_12345 user=ada token=tok_98765", args: [{ key: "pattern", value: "(sk_live|tok)_[0-9]+" }, { key: "replacement", value: "[REDACTED]" }] },

  // Archive (4)
  zip_list: { inputBase64: FX_ZIP, fileName: "sample.zip" },
  zip_extract: { inputBase64: FX_ZIP, fileName: "sample.zip", args: [{ key: "name", value: "hello.txt" }] },
  tar_list: { inputBase64: FX_TAR, fileName: "sample.tar" },
  tar_extract: { inputBase64: FX_TAR, fileName: "sample.tar", args: [{ key: "name", value: "hello.txt" }] },

  // Media (3)
  mermaid_to_svg: { input: SAMPLE_MERMAID, args: [{ key: "theme", value: "dark" }], outputMode: "preview" },
  color_convert: { input: "#dc2626" },
  image_info: { inputBase64: FX_PNG_1X1, fileName: "pixel.png" },

  // Crypto (Unaudited) (12)
  aes_gcm_encrypt: { input: "Secret BloodyChef demo payload!", outputMode: "hex" },
  aes_gcm_decrypt: { inputBase64: FX_AES_GCM_CT, fileName: "aes-gcm.bin" },
  chacha20_poly1305_encrypt: { input: "Secret BloodyChef demo payload!", outputMode: "hex" },
  chacha20_poly1305_decrypt: { inputBase64: FX_CHACHA_CT, fileName: "chacha20.bin" },
  pbkdf2_sha256: { input: "demo-password-not-for-prod", args: [{ key: "salt", value: "salt" }, { key: "iterations", value: "1000" }, { key: "out_len", value: "32" }] },
  hkdf_sha256: { input: "input-keying-material", args: [{ key: "salt", value: "bloodychef" }, { key: "info", value: "demo" }, { key: "out_len", value: "32" }] },
  argon2id: { input: "demo-password", args: [{ key: "salt", value: "bloodychef-salt" }, { key: "mem_kib", value: "512" }, { key: "iterations", value: "1" }, { key: "parallelism", value: "1" }, { key: "out_len", value: "32" }] },
  ed25519_public: { input: "", args: [{ key: "seed_hex", value: ED25519_SEED }] },
  ed25519_sign: { input: "BloodyChef message", args: [{ key: "seed_hex", value: ED25519_SEED }] },
  ed25519_verify: { input: "BloodyChef message", args: [{ key: "pubkey_hex", value: ED25519_PUB }, { key: "sig_hex", value: ED25519_SIG }] },
  x25519_public: { input: "", args: [{ key: "secret_hex", value: X25519_SECRET_1 }] },
  x25519_shared: { input: "", args: [{ key: "secret_hex", value: X25519_SECRET_1 }, { key: "peer_hex", value: X25519_PEER_2 }] },

  // Flow (4)
  fork: {
    input: "alpha\nbeta\ngamma\n",
    steps: [{ op: "fork", args: [{ key: "split", value: "\\n" }, { key: "join", value: "\\n" }] }, { op: "to_base64" }],
  },
  register: {
    input: "hi",
    steps: [
      { op: "register", args: [{ key: "name", value: "R0" }] },
      { op: "find_replace", args: [{ key: "find", value: "hi" }, { key: "replace", value: "R0=$$R0" }] },
    ],
  },
  label: {
    input: "xxxxxx",
    steps: [
      { op: "label", args: [{ key: "name", value: "top" }] },
      { op: "find_replace", args: [{ key: "find", value: "xx" }, { key: "replace", value: "x" }] },
      { op: "conditional_jump", args: [{ key: "label", value: "top" }, { key: "contains", value: "xx" }, { key: "max_jumps", value: "10" }] },
    ],
  },
  conditional_jump: {
    input: "xxxxxx",
    steps: [
      { op: "label", args: [{ key: "name", value: "top" }] },
      { op: "find_replace", args: [{ key: "find", value: "xx" }, { key: "replace", value: "x" }] },
      { op: "conditional_jump", args: [{ key: "label", value: "top" }, { key: "contains", value: "xx" }, { key: "max_jumps", value: "10" }] },
    ],
  },
};

export function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export function getDemoByKey(key: string): ResolvedDemo | null {
  if (key.startsWith("recipe:")) {
    const slug = key.slice("recipe:".length);
    const recipe = SHOWCASE_RECIPES.find((r) => r.slug === slug);
    if (!recipe) return null;
    return {
      label: recipe.title,
      steps: recipe.steps,
      input: recipe.input,
      inputBase64: recipe.inputBase64,
      fileName: recipe.fileName,
      outputMode: recipe.outputMode,
    };
  }
  const ex = OP_EXAMPLES[key];
  if (!ex) return null;
  const steps = ex.steps ?? [{ op: key, args: ex.args }];
  return {
    label: key,
    steps,
    input: ex.input,
    inputBase64: ex.inputBase64,
    fileName: ex.fileName,
    outputMode: ex.outputMode,
  };
}

export function getExampleForSteps(steps: Array<{ op: string }>): ResolvedDemo | null {
  if (steps.length === 0) {
    return { label: "JSON sample", steps: [{ op: "json_pretty" }], input: SAMPLE_JSON_PRETTY };
  }
  const ids = steps.map((s) => s.op).join("|");
  const exactRecipe = SHOWCASE_RECIPES.find((r) => r.steps.map((s) => s.op).join("|") === ids);
  if (exactRecipe) {
    return {
      label: exactRecipe.title,
      steps: exactRecipe.steps,
      input: exactRecipe.input,
      inputBase64: exactRecipe.inputBase64,
      fileName: exactRecipe.fileName,
      outputMode: exactRecipe.outputMode,
    };
  }
  const firstOp = steps[0].op;
  const firstEx = OP_EXAMPLES[firstOp];
  if (firstEx) {
    return {
      label: firstOp,
      steps: firstEx.steps ?? [{ op: firstOp, args: firstEx.args }],
      input: firstEx.input,
      inputBase64: firstEx.inputBase64,
      fileName: firstEx.fileName,
      outputMode: firstEx.outputMode,
    };
  }
  return { label: "JSON sample", steps: [], input: SAMPLE_JSON_PRETTY };
}

export function mergeStepArgs(
  opMeta: OpMeta | undefined,
  explicitArgs?: Array<{ key: string; value: string }>,
): Array<{ key: string; value: string }> {
  const merged = new Map<string, string>();
  if (opMeta) {
    for (const a of opMeta.args) merged.set(a.name, a.default_val);
  }
  if (explicitArgs) {
    for (const a of explicitArgs) merged.set(a.key, a.value);
  }
  return Array.from(merged.entries()).map(([key, value]) => ({ key, value }));
}

export function buildStepsFromExample(
  opId: string,
  example: OpExample | undefined,
  catalog?: OpMeta[],
): RecipeStep[] {
  const byId = new Map((catalog ?? []).map((o) => [o.id, o]));
  const rawSteps = example?.steps ?? [{ op: opId, args: example?.args }];
  return rawSteps.map((s) => ({
    uid: nextStepUid(),
    op: s.op,
    enabled: true,
    breakpoint: false,
    args: mergeStepArgs(byId.get(s.op), s.args),
  }));
}
