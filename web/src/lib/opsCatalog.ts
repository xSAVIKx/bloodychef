export interface CatalogOp {
  id: string;
  name: string;
  category: string;
  description: string;
}

export const OP_CATEGORIES = [
  "Encoding",
  "Hashing",
  "Compression",
  "Data Format",
  "Text & Bytes",
  "Crypto (Unaudited)",
  "Flow",
  "Archive",
  "Media"
] as const;

export const OPS_CATALOG: CatalogOp[] = [
  {
    "id": "to_base64",
    "name": "To Base64",
    "category": "Encoding",
    "description": "Encode bytes to Base64 (standard or URL-safe, padded or unpadded)."
  },
  {
    "id": "from_base64",
    "name": "From Base64",
    "category": "Encoding",
    "description": "Decode Base64 text into raw bytes. Lenient mode ignores whitespace."
  },
  {
    "id": "to_base32",
    "name": "To Base32",
    "category": "Encoding",
    "description": "Encode bytes to Base32 (RFC 4648 or hex alphabet)."
  },
  {
    "id": "from_base32",
    "name": "From Base32",
    "category": "Encoding",
    "description": "Decode Base32 text into raw bytes."
  },
  {
    "id": "to_base58",
    "name": "To Base58",
    "category": "Encoding",
    "description": "Encode bytes using the Bitcoin Base58 alphabet."
  },
  {
    "id": "from_base58",
    "name": "From Base58",
    "category": "Encoding",
    "description": "Decode Bitcoin Base58 text into raw bytes."
  },
  {
    "id": "to_hex",
    "name": "To Hex",
    "category": "Encoding",
    "description": "Encode bytes as hexadecimal with optional case and delimiter."
  },
  {
    "id": "from_hex",
    "name": "From Hex",
    "category": "Encoding",
    "description": "Decode hex bytes (strips whitespace, ':', '-', ',', and 0x)."
  },
  {
    "id": "hex_dump",
    "name": "To Hex Dump",
    "category": "Encoding",
    "description": "Format bytes as canonical offset + hex + ASCII dump."
  },
  {
    "id": "to_binary",
    "name": "To Binary",
    "category": "Encoding",
    "description": "Encode each byte as 8 binary digits."
  },
  {
    "id": "from_binary",
    "name": "From Binary",
    "category": "Encoding",
    "description": "Decode 8-bit binary strings into raw bytes."
  },
  {
    "id": "to_charcode",
    "name": "To Charcode",
    "category": "Encoding",
    "description": "Convert bytes to hex, decimal, or octal character codes."
  },
  {
    "id": "from_charcode",
    "name": "From Charcode",
    "category": "Encoding",
    "description": "Parse hex, decimal, or octal character codes into bytes."
  },
  {
    "id": "url_encode",
    "name": "URL Encode",
    "category": "Encoding",
    "description": "Percent-encode bytes for URL components or query forms."
  },
  {
    "id": "url_decode",
    "name": "URL Decode",
    "category": "Encoding",
    "description": "Decode percent-encoded URL components or query forms."
  },
  {
    "id": "html_encode",
    "name": "To HTML Entity",
    "category": "Encoding",
    "description": "Escape &, <, >, \", and ' as HTML entities."
  },
  {
    "id": "html_decode",
    "name": "From HTML Entity",
    "category": "Encoding",
    "description": "Decode named and numeric (&#...;, &#x...;) HTML entities."
  },
  {
    "id": "escape_unicode",
    "name": "Escape Unicode",
    "category": "Encoding",
    "description": "Escape non-ASCII and control characters as \\uXXXX sequences."
  },
  {
    "id": "unescape_unicode",
    "name": "Unescape Unicode",
    "category": "Encoding",
    "description": "Decode \\uXXXX, surrogate pairs, and standard C/JSON escapes."
  },
  {
    "id": "punycode_encode",
    "name": "To Punycode",
    "category": "Encoding",
    "description": "Encode Unicode text using RFC 3492 Punycode."
  },
  {
    "id": "punycode_decode",
    "name": "From Punycode",
    "category": "Encoding",
    "description": "Decode RFC 3492 Punycode back to Unicode."
  },
  {
    "id": "md5",
    "name": "MD5",
    "category": "Hashing",
    "description": "Compute MD5 hex digest (unaudited pre-alpha Blood std.crypto)."
  },
  {
    "id": "sha1",
    "name": "SHA-1",
    "category": "Hashing",
    "description": "Compute SHA-1 hex digest (unaudited pre-alpha Blood std.crypto)."
  },
  {
    "id": "sha256",
    "name": "SHA-256",
    "category": "Hashing",
    "description": "Compute SHA-256 hex digest (unaudited pre-alpha Blood std.crypto)."
  },
  {
    "id": "sha384",
    "name": "SHA-384",
    "category": "Hashing",
    "description": "Compute SHA-384 hex digest (unaudited pre-alpha Blood std.crypto)."
  },
  {
    "id": "sha512",
    "name": "SHA-512",
    "category": "Hashing",
    "description": "Compute SHA-512 hex digest (unaudited pre-alpha Blood std.crypto)."
  },
  {
    "id": "sha3_256",
    "name": "SHA3-256",
    "category": "Hashing",
    "description": "Compute SHA3-256 hex digest (unaudited pre-alpha Blood std.crypto)."
  },
  {
    "id": "sha3_512",
    "name": "SHA3-512",
    "category": "Hashing",
    "description": "Compute SHA3-512 hex digest (unaudited pre-alpha Blood std.crypto)."
  },
  {
    "id": "keccak256",
    "name": "Keccak-256",
    "category": "Hashing",
    "description": "Compute Ethereum-style Keccak-256 hex digest."
  },
  {
    "id": "blake2b",
    "name": "BLAKE2b-512",
    "category": "Hashing",
    "description": "Compute BLAKE2b 512-bit digest."
  },
  {
    "id": "blake2s",
    "name": "BLAKE2s-256",
    "category": "Hashing",
    "description": "Compute BLAKE2s 256-bit digest."
  },
  {
    "id": "blake3",
    "name": "BLAKE3",
    "category": "Hashing",
    "description": "Compute BLAKE3 256-bit digest (unaudited pre-alpha Blood std.hash)."
  },
  {
    "id": "hmac",
    "name": "HMAC",
    "category": "Hashing",
    "description": "Compute keyed HMAC (SHA-1/256/384/512; unaudited)."
  },
  {
    "id": "checksum",
    "name": "Checksum",
    "category": "Hashing",
    "description": "Compute CRC32, CRC32C, Adler32, FNV-1a 64, or xxHash64."
  },
  {
    "id": "gzip",
    "name": "Gzip",
    "category": "Compression",
    "description": "Compress input bytes into a Gzip stream."
  },
  {
    "id": "gunzip",
    "name": "Gunzip",
    "category": "Compression",
    "description": "Decompress a Gzip stream with a max output limit."
  },
  {
    "id": "deflate",
    "name": "Deflate",
    "category": "Compression",
    "description": "Compress with raw Deflate or Zlib wrapper."
  },
  {
    "id": "inflate",
    "name": "Inflate",
    "category": "Compression",
    "description": "Decompress raw Deflate or Zlib stream."
  },
  {
    "id": "zstd_compress",
    "name": "Zstd Compress",
    "category": "Compression",
    "description": "Compress input bytes using Zstandard."
  },
  {
    "id": "zstd_decompress",
    "name": "Zstd Decompress",
    "category": "Compression",
    "description": "Decompress a Zstandard frame."
  },
  {
    "id": "json_pretty",
    "name": "JSON Beautify",
    "category": "Data Format",
    "description": "Validate and pretty-print JSON."
  },
  {
    "id": "json_minify",
    "name": "JSON Minify",
    "category": "Data Format",
    "description": "Validate and strip non-significant JSON whitespace."
  },
  {
    "id": "jwt_decode",
    "name": "JWT Decode",
    "category": "Data Format",
    "description": "Decode a JWT header, payload, and signature hex (does not verify)."
  },
  {
    "id": "url_parse",
    "name": "Parse URI",
    "category": "Data Format",
    "description": "Break a URL into scheme, host, port, path, query params, and fragment."
  },
  {
    "id": "from_unix_timestamp",
    "name": "From UNIX Timestamp",
    "category": "Data Format",
    "description": "Convert epoch seconds/ms/us/ns into UTC RFC3339."
  },
  {
    "id": "to_unix_timestamp",
    "name": "To UNIX Timestamp",
    "category": "Data Format",
    "description": "Convert RFC3339 UTC timestamp into epoch seconds/ms/us/ns."
  },
  {
    "id": "convert_base",
    "name": "Convert Base",
    "category": "Data Format",
    "description": "Convert unsigned/signed 64-bit integer between bases 2 and 36."
  },
  {
    "id": "swap_endianness",
    "name": "Swap Endianness",
    "category": "Data Format",
    "description": "Reverse byte order within 2, 4, or 8-byte words."
  },
  {
    "id": "xor",
    "name": "XOR",
    "category": "Text & Bytes",
    "description": "Repeating-key XOR cipher (UTF-8 or hex key)."
  },
  {
    "id": "rot13",
    "name": "ROT13 / Caesar",
    "category": "Text & Bytes",
    "description": "Rotate ASCII letters by a configurable shift (default 13)."
  },
  {
    "id": "reverse",
    "name": "Reverse",
    "category": "Text & Bytes",
    "description": "Reverse raw bytes or line order."
  },
  {
    "id": "change_case",
    "name": "Change Case",
    "category": "Text & Bytes",
    "description": "Transform ASCII letter casing (upper, lower, title, swap)."
  },
  {
    "id": "sort_lines",
    "name": "Sort Lines",
    "category": "Text & Bytes",
    "description": "Sort lines ascending or descending with optional dedup."
  },
  {
    "id": "unique_lines",
    "name": "Unique Lines",
    "category": "Text & Bytes",
    "description": "Remove duplicate lines while preserving first-seen order."
  },
  {
    "id": "strip_whitespace",
    "name": "Strip Whitespace",
    "category": "Text & Bytes",
    "description": "Trim outer whitespace, drop blank lines, or strip all ASCII whitespace."
  },
  {
    "id": "find_replace",
    "name": "Find / Replace",
    "category": "Text & Bytes",
    "description": "Literal find and replace (supports \\n and \\t escapes)."
  },
  {
    "id": "split_join",
    "name": "Split / Join",
    "category": "Text & Bytes",
    "description": "Split text by delimiter and rejoin with another (supports \\n, \\t)."
  },
  {
    "id": "bit_shift",
    "name": "Bit Shift / Rotate",
    "category": "Text & Bytes",
    "description": "Shift or rotate every byte by 1–7 bits."
  },
  {
    "id": "count_stats",
    "name": "Byte Stats & Entropy",
    "category": "Text & Bytes",
    "description": "Compute bytes, lines, words, printable %, and Shannon entropy."
  },
  {
    "id": "strip_ansi",
    "name": "Strip ANSI Codes",
    "category": "Text & Bytes",
    "description": "Remove terminal CSI/OSC color and control escape sequences."
  },
  {
    "id": "aes_gcm_encrypt",
    "name": "AES-GCM Encrypt",
    "category": "Crypto (Unaudited)",
    "description": "AES-128/256-GCM seal (pre-alpha unaudited std.crypto; learning/CTF only)."
  },
  {
    "id": "aes_gcm_decrypt",
    "name": "AES-GCM Decrypt",
    "category": "Crypto (Unaudited)",
    "description": "AES-128/256-GCM open (pre-alpha unaudited std.crypto; learning/CTF only)."
  },
  {
    "id": "chacha20_poly1305_encrypt",
    "name": "ChaCha20-Poly1305 Encrypt",
    "category": "Crypto (Unaudited)",
    "description": "AEAD seal (pre-alpha unaudited std.crypto; learning/CTF only)."
  },
  {
    "id": "chacha20_poly1305_decrypt",
    "name": "ChaCha20-Poly1305 Decrypt",
    "category": "Crypto (Unaudited)",
    "description": "AEAD open (pre-alpha unaudited std.crypto; learning/CTF only)."
  },
  {
    "id": "pbkdf2_sha256",
    "name": "PBKDF2-SHA256",
    "category": "Crypto (Unaudited)",
    "description": "Derive hex key via PBKDF2-HMAC-SHA256 (unaudited)."
  },
  {
    "id": "hkdf_sha256",
    "name": "HKDF-SHA256",
    "category": "Crypto (Unaudited)",
    "description": "Extract-and-expand hex key via HKDF-SHA256 (unaudited)."
  },
  {
    "id": "argon2id",
    "name": "Argon2id",
    "category": "Crypto (Unaudited)",
    "description": "Derive hex key via Argon2id (unaudited)."
  },
  {
    "id": "fork",
    "name": "Fork",
    "category": "Flow",
    "description": "Split input by delimiter, run all following steps on each chunk, and merge."
  },
  {
    "id": "regex_match",
    "name": "Regex Extract",
    "category": "Text & Bytes",
    "description": "Extract all regex matches joined by delimiter."
  },
  {
    "id": "regex_replace",
    "name": "Regex Replace",
    "category": "Text & Bytes",
    "description": "Replace all regex matches with replacement text."
  },
  {
    "id": "brotli_compress",
    "name": "Brotli Compress",
    "category": "Compression",
    "description": "Compress input bytes using Brotli."
  },
  {
    "id": "brotli_decompress",
    "name": "Brotli Decompress",
    "category": "Compression",
    "description": "Decompress Brotli-compressed bytes."
  },
  {
    "id": "csv_to_json",
    "name": "CSV to JSON",
    "category": "Data Format",
    "description": "Parse RFC 4180 CSV/TSV into pretty JSON."
  },
  {
    "id": "md_to_html",
    "name": "Markdown to HTML",
    "category": "Data Format",
    "description": "Render GitHub Flavored Markdown into sanitized HTML."
  },
  {
    "id": "binfmt_info",
    "name": "Binary Info (ELF/Mach-O/PE)",
    "category": "Data Format",
    "description": "Inspect ELF64, Mach-O 64, PE, or archive headers (or extract ASCII strings)."
  },
  {
    "id": "json_to_csv",
    "name": "JSON to CSV",
    "category": "Data Format",
    "description": "Convert a JSON array of objects into RFC 4180 CSV/TSV."
  },
  {
    "id": "toml_to_json",
    "name": "TOML to JSON",
    "category": "Data Format",
    "description": "Parse TOML into pretty-printed JSON."
  },
  {
    "id": "yaml_to_json",
    "name": "YAML to JSON",
    "category": "Data Format",
    "description": "Parse YAML 1.2.2 into pretty-printed JSON."
  },
  {
    "id": "cbor_to_json",
    "name": "CBOR to JSON",
    "category": "Data Format",
    "description": "Decode binary CBOR into pretty-printed JSON."
  },
  {
    "id": "msgpack_to_json",
    "name": "MessagePack to JSON",
    "category": "Data Format",
    "description": "Decode binary MessagePack into pretty-printed JSON."
  },
  {
    "id": "lz4_compress",
    "name": "LZ4 Compress",
    "category": "Compression",
    "description": "Compress input bytes into an LZ4 frame."
  },
  {
    "id": "lz4_decompress",
    "name": "LZ4 Decompress",
    "category": "Compression",
    "description": "Decompress an LZ4 frame."
  },
  {
    "id": "snappy_compress",
    "name": "Snappy Compress",
    "category": "Compression",
    "description": "Compress input bytes into a Snappy frame."
  },
  {
    "id": "snappy_decompress",
    "name": "Snappy Decompress",
    "category": "Compression",
    "description": "Decompress a Snappy frame."
  },
  {
    "id": "xz_compress",
    "name": "XZ Compress",
    "category": "Compression",
    "description": "Compress input bytes into an XZ (LZMA2) stream."
  },
  {
    "id": "xz_decompress",
    "name": "XZ Decompress",
    "category": "Compression",
    "description": "Decompress an XZ (LZMA2) stream."
  },
  {
    "id": "zip_list",
    "name": "ZIP List",
    "category": "Archive",
    "description": "List entry sizes and paths inside a ZIP archive."
  },
  {
    "id": "zip_extract",
    "name": "ZIP Extract",
    "category": "Archive",
    "description": "Extract a named entry (or the first file) from a ZIP archive."
  },
  {
    "id": "tar_list",
    "name": "TAR List",
    "category": "Archive",
    "description": "List entry sizes and paths inside a TAR archive."
  },
  {
    "id": "tar_extract",
    "name": "TAR Extract",
    "category": "Archive",
    "description": "Extract a named file (or the first file) from a TAR archive."
  },
  {
    "id": "pdf_text",
    "name": "PDF Extract Text",
    "category": "Data Format",
    "description": "Extract raw text from PDF pages."
  },
  {
    "id": "mermaid_to_svg",
    "name": "Mermaid to SVG",
    "category": "Media",
    "description": "Render Mermaid diagrams into standalone SVG (viewable in Preview tab)."
  },
  {
    "id": "color_convert",
    "name": "Color Convert",
    "category": "Media",
    "description": "Parse hex, rgb(), or oklch() colors into hex and RGB components."
  },
  {
    "id": "image_info",
    "name": "Image Info",
    "category": "Media",
    "description": "Inspect PNG/JPEG/GIF/WebP/BMP/QOI dimensions, format, and channels."
  },
  {
    "id": "ed25519_public",
    "name": "Ed25519 Public Key",
    "category": "Crypto (Unaudited)",
    "description": "Derive Ed25519 public key hex from 32-byte seed hex (unaudited)."
  },
  {
    "id": "ed25519_sign",
    "name": "Ed25519 Sign",
    "category": "Crypto (Unaudited)",
    "description": "Sign input bytes with Ed25519 seed hex (unaudited)."
  },
  {
    "id": "ed25519_verify",
    "name": "Ed25519 Verify",
    "category": "Crypto (Unaudited)",
    "description": "Verify Ed25519 signature over input bytes (unaudited)."
  },
  {
    "id": "x25519_public",
    "name": "X25519 Public Key",
    "category": "Crypto (Unaudited)",
    "description": "Derive X25519 public key hex from 32-byte secret hex (unaudited)."
  },
  {
    "id": "x25519_shared",
    "name": "X25519 Shared Secret",
    "category": "Crypto (Unaudited)",
    "description": "Compute X25519 Diffie-Hellman shared secret hex (unaudited)."
  },
  {
    "id": "register",
    "name": "Register",
    "category": "Flow",
    "description": "Store current value in a named register ($$R0) for later step arguments."
  },
  {
    "id": "label",
    "name": "Label",
    "category": "Flow",
    "description": "Mark a target position for Conditional Jump."
  },
  {
    "id": "conditional_jump",
    "name": "Conditional Jump",
    "category": "Flow",
    "description": "Jump to a named Label if output contains (or omits) text, up to max_jumps."
  }
];
