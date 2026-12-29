import { nextStepUid } from "./storage";
import type { OpMeta, RecipeStep } from "../types";

export interface CyberChefOp {
  op: string;
  args?: unknown[];
  disabled?: boolean;
  breakpoint?: boolean;
}

const CYBERCHEF_TO_BLOOD: Record<string, string> = {
  // Encoding (21)
  "to base64": "to_base64",
  "from base64": "from_base64",
  "to base32": "to_base32",
  "from base32": "from_base32",
  "to base58": "to_base58",
  "from base58": "from_base58",
  "to hex": "to_hex",
  "from hex": "from_hex",
  "to hex dump": "hex_dump",
  "to binary": "to_binary",
  "from binary": "from_binary",
  "to charcode": "to_charcode",
  "from charcode": "from_charcode",
  "url encode": "url_encode",
  "url decode": "url_decode",
  "to html entity": "html_encode",
  "from html entity": "html_decode",
  "escape unicode characters": "escape_unicode",
  "unescape unicode characters": "unescape_unicode",
  "to punycode": "punycode_encode",
  "from punycode": "punycode_decode",
  // Hashing (13)
  md5: "md5",
  sha1: "sha1",
  "sha-1": "sha1",
  sha2: "sha256",
  "sha-256": "sha256",
  "sha-384": "sha384",
  "sha-512": "sha512",
  sha3: "sha3_256",
  "sha3-256": "sha3_256",
  "sha3-512": "sha3_512",
  keccak: "keccak256",
  "keccak-256": "keccak256",
  blake2b: "blake2b",
  blake2s: "blake2s",
  blake3: "blake3",
  hmac: "hmac",
  "crc-32 checksum": "checksum",
  "crc32 checksum": "checksum",
  "crc-32c checksum": "checksum",
  "adler-32 checksum": "checksum",
  "fnv-1a": "checksum",
  xxhash: "checksum",
  checksum: "checksum",
  // Compression (14)
  gzip: "gzip",
  gunzip: "gunzip",
  "raw deflate": "deflate",
  "raw inflate": "inflate",
  "zlib deflate": "deflate",
  "zlib inflate": "inflate",
  "brotli compress": "brotli_compress",
  "brotli decompress": "brotli_decompress",
  brotli: "brotli_compress",
  "zstd compress": "zstd_compress",
  "zstd decompress": "zstd_decompress",
  zstd: "zstd_compress",
  "lz4 compress": "lz4_compress",
  "lz4 decompress": "lz4_decompress",
  lz4: "lz4_compress",
  "snappy compress": "snappy_compress",
  "snappy decompress": "snappy_decompress",
  snappy: "snappy_compress",
  "xz compress": "xz_compress",
  "xz decompress": "xz_decompress",
  xz: "xz_compress",
  // Data Format (17)
  "json beautify": "json_pretty",
  "json minify": "json_minify",
  "json to csv": "json_to_csv",
  "csv to json": "csv_to_json",
  "toml to json": "toml_to_json",
  "yaml to json": "yaml_to_json",
  "cbor decode": "cbor_to_json",
  "cbor to json": "cbor_to_json",
  "msgpack decode": "msgpack_to_json",
  "msgpack to json": "msgpack_to_json",
  "markdown to html": "md_to_html",
  "extract text from pdf": "pdf_text",
  "pdf text": "pdf_text",
  "binary info": "binfmt_info",
  "elf info": "binfmt_info",
  "jwt decode": "jwt_decode",
  "parse uri": "url_parse",
  "from unix timestamp": "from_unix_timestamp",
  "to unix timestamp": "to_unix_timestamp",
  "from base": "convert_base",
  "to base": "convert_base",
  "swap endianness": "swap_endianness",
  // Text & Bytes (14)
  xor: "xor",
  rot13: "rot13",
  reverse: "reverse",
  "to upper case": "change_case",
  "to lower case": "change_case",
  "to title case": "change_case",
  "swap case": "change_case",
  "change case": "change_case",
  sort: "sort_lines",
  unique: "unique_lines",
  "remove whitespace": "strip_whitespace",
  "strip whitespace": "strip_whitespace",
  "find / replace": "find_replace",
  split: "split_join",
  join: "split_join",
  "bit shift left": "bit_shift",
  "bit shift right": "bit_shift",
  "rotate left": "bit_shift",
  "rotate right": "bit_shift",
  entropy: "count_stats",
  "frequency distribution": "count_stats",
  "strip ansi codes": "strip_ansi",
  "regular expression": "regex_match",
  "regular expression replace": "regex_replace",
  // Archive (4)
  "zip list": "zip_list",
  unzip: "zip_extract",
  "tar list": "tar_list",
  untar: "tar_extract",
  // Media (3)
  "mermaid to svg": "mermaid_to_svg",
  mermaid: "mermaid_to_svg",
  "color convert": "color_convert",
  "image info": "image_info",
  "render image": "image_info",
  // Crypto (12)
  "aes encrypt": "aes_gcm_encrypt",
  "aes decrypt": "aes_gcm_decrypt",
  "chacha20-poly1305 encrypt": "chacha20_poly1305_encrypt",
  "chacha20-poly1305 decrypt": "chacha20_poly1305_decrypt",
  chacha20: "chacha20_poly1305_encrypt",
  pbkdf2: "pbkdf2_sha256",
  hkdf: "hkdf_sha256",
  argon2: "argon2id",
  argon2id: "argon2id",
  "ed25519 public key": "ed25519_public",
  "ed25519 sign": "ed25519_sign",
  "ed25519 verify": "ed25519_verify",
  "x25519 public key": "x25519_public",
  "x25519 shared secret": "x25519_shared",
  // Flow (4)
  fork: "fork",
  register: "register",
  label: "label",
  "conditional jump": "conditional_jump",
};

const BLOOD_TO_CYBERCHEF: Record<string, string> = {
  // Encoding (21)
  to_base64: "To Base64",
  from_base64: "From Base64",
  to_base32: "To Base32",
  from_base32: "From Base32",
  to_base58: "To Base58",
  from_base58: "From Base58",
  to_hex: "To Hex",
  from_hex: "From Hex",
  hex_dump: "To Hex Dump",
  to_binary: "To Binary",
  from_binary: "From Binary",
  to_charcode: "To Charcode",
  from_charcode: "From Charcode",
  url_encode: "URL Encode",
  url_decode: "URL Decode",
  html_encode: "To HTML Entity",
  html_decode: "From HTML Entity",
  escape_unicode: "Escape Unicode Characters",
  unescape_unicode: "Unescape Unicode Characters",
  punycode_encode: "To Punycode",
  punycode_decode: "From Punycode",
  // Hashing (13)
  md5: "MD5",
  sha1: "SHA1",
  sha256: "SHA2",
  sha384: "SHA2",
  sha512: "SHA2",
  sha3_256: "SHA3",
  sha3_512: "SHA3",
  keccak256: "Keccak",
  blake2b: "BLAKE2b",
  blake2s: "BLAKE2s",
  blake3: "BLAKE3",
  hmac: "HMAC",
  checksum: "CRC-32 Checksum",
  // Compression (14)
  gzip: "Gzip",
  gunzip: "Gunzip",
  deflate: "Raw Deflate",
  inflate: "Raw Inflate",
  zstd_compress: "Zstd Compress",
  zstd_decompress: "Zstd Decompress",
  brotli_compress: "Brotli Compress",
  brotli_decompress: "Brotli Decompress",
  lz4_compress: "LZ4 Compress",
  lz4_decompress: "LZ4 Decompress",
  snappy_compress: "Snappy Compress",
  snappy_decompress: "Snappy Decompress",
  xz_compress: "XZ Compress",
  xz_decompress: "XZ Decompress",
  // Data Format (17)
  json_pretty: "JSON Beautify",
  json_minify: "JSON Minify",
  json_to_csv: "JSON to CSV",
  csv_to_json: "CSV to JSON",
  toml_to_json: "TOML to JSON",
  yaml_to_json: "YAML to JSON",
  cbor_to_json: "CBOR to JSON",
  msgpack_to_json: "MessagePack Decode",
  md_to_html: "Markdown to HTML",
  pdf_text: "Extract Text from PDF",
  binfmt_info: "Binary Info",
  jwt_decode: "JWT Decode",
  url_parse: "Parse URI",
  from_unix_timestamp: "From UNIX Timestamp",
  to_unix_timestamp: "To UNIX Timestamp",
  convert_base: "To Base",
  swap_endianness: "Swap endianness",
  // Text & Bytes (14)
  xor: "XOR",
  rot13: "ROT13",
  reverse: "Reverse",
  change_case: "Change Case",
  sort_lines: "Sort",
  unique_lines: "Unique",
  strip_whitespace: "Remove Whitespace",
  find_replace: "Find / Replace",
  split_join: "Split",
  bit_shift: "Bit shift left",
  count_stats: "Entropy",
  strip_ansi: "Strip ANSI Codes",
  regex_match: "Regular expression",
  regex_replace: "Regular expression replace",
  // Archive (4)
  zip_list: "ZIP List",
  zip_extract: "Unzip",
  tar_list: "TAR List",
  tar_extract: "Untar",
  // Media (3)
  mermaid_to_svg: "Mermaid to SVG",
  color_convert: "Color Convert",
  image_info: "Image Info",
  // Crypto (12)
  aes_gcm_encrypt: "AES Encrypt",
  aes_gcm_decrypt: "AES Decrypt",
  chacha20_poly1305_encrypt: "ChaCha20-Poly1305 Encrypt",
  chacha20_poly1305_decrypt: "ChaCha20-Poly1305 Decrypt",
  pbkdf2_sha256: "PBKDF2",
  hkdf_sha256: "HKDF",
  argon2id: "Argon2id",
  ed25519_public: "Ed25519 Public Key",
  ed25519_sign: "Ed25519 Sign",
  ed25519_verify: "Ed25519 Verify",
  x25519_public: "X25519 Public Key",
  x25519_shared: "X25519 Shared Secret",
  // Flow (4)
  fork: "Fork",
  register: "Register",
  label: "Label",
  conditional_jump: "Conditional Jump",
};

export function hasCyberChefMapping(opId: string): boolean {
  return opId in BLOOD_TO_CYBERCHEF;
}

function setArg(args: Array<{ key: string; value: string }>, key: string, value: string): void {
  const existing = args.find((a) => a.key === key);
  if (existing) existing.value = value;
  else args.push({ key, value });
}

function normalizeCyberChefOp(
  rawName: string,
  argHint: string,
  rawArgs: unknown[] | undefined,
  catalogById: Map<string, OpMeta>,
): { op: string; args: Array<{ key: string; value: string }> } | null {
  const lower = rawName.trim().toLowerCase();
  let mapped = CYBERCHEF_TO_BLOOD[lower];
  if (!mapped && catalogById.has(lower.replace(/\s+/g, "_"))) {
    mapped = lower.replace(/\s+/g, "_");
  }
  if (!mapped) return null;

  const firstStr = Array.isArray(rawArgs) && typeof rawArgs[0] === "string" ? rawArgs[0] : argHint;
  if (lower === "sha2") {
    if (firstStr.includes("384")) mapped = "sha384";
    else if (firstStr.includes("512")) mapped = "sha512";
    else mapped = "sha256";
  } else if (lower === "sha3") {
    if (firstStr.includes("512")) mapped = "sha3_512";
    else mapped = "sha3_256";
  }

  const meta = catalogById.get(mapped);
  const args = (meta?.args ?? []).map((spec) => ({
    key: spec.name,
    value: spec.default_val,
  }));

  if (lower === "to upper case") setArg(args, "mode", "upper");
  else if (lower === "to lower case") setArg(args, "mode", "lower");
  else if (lower === "to title case") setArg(args, "mode", "title");
  else if (lower === "swap case") setArg(args, "mode", "swap");
  else if (lower === "zlib deflate" || lower === "zlib inflate") setArg(args, "format", "zlib");
  else if (lower === "crc-32 checksum" || lower === "crc32 checksum") setArg(args, "alg", "crc32");
  else if (lower === "crc-32c checksum") setArg(args, "alg", "crc32c");
  else if (lower === "adler-32 checksum") setArg(args, "alg", "adler32");
  else if (lower === "fnv-1a") setArg(args, "alg", "fnv1a64");
  else if (lower === "xxhash") setArg(args, "alg", "xxh64");
  else if (lower === "bit shift left") setArg(args, "mode", "left");
  else if (lower === "bit shift right") setArg(args, "mode", "right");
  else if (lower === "rotate left") setArg(args, "mode", "rol");
  else if (lower === "rotate right") setArg(args, "mode", "ror");
  else if (lower === "remove whitespace") setArg(args, "mode", "all");

  return { op: mapped, args };
}

export function toCliPipeline(steps: RecipeStep[]): string {
  return steps
    .filter((s) => s.enabled)
    .map((s) => {
      const argStr = s.args
        .filter((a) => a.value !== "")
        .map((a) => `${a.key}=${a.value}`)
        .join(" ");
      return argStr ? `${s.op} ${argStr}` : s.op;
    })
    .join(" | ");
}

export function exportCyberChefJson(steps: RecipeStep[]): string {
  const out: CyberChefOp[] = steps.map((s) => {
    const entry: CyberChefOp = {
      op: BLOOD_TO_CYBERCHEF[s.op] ?? s.op,
      args: s.args.map((a) => a.value),
    };
    if (!s.enabled) entry.disabled = true;
    if (s.breakpoint) entry.breakpoint = true;
    return entry;
  });
  return JSON.stringify(out, null, 2);
}

export function importRecipeJson(
  raw: string,
  catalog: OpMeta[],
): { steps: RecipeStep[]; unmapped: string[] } {
  const parsed = JSON.parse(raw);
  const catalogById = new Map(catalog.map((o) => [o.id, o]));
  const steps: RecipeStep[] = [];
  const unmapped: string[] = [];

  // BloodyChef native format: { steps: [...] }
  if (parsed && !Array.isArray(parsed) && Array.isArray(parsed.steps)) {
    for (const item of parsed.steps) {
      if (!item || typeof item.op !== "string") continue;
      if (!catalogById.has(item.op)) {
        unmapped.push(item.op);
        continue;
      }
      steps.push({
        uid: nextStepUid(),
        op: item.op,
        enabled: item.enabled !== false,
        breakpoint: Boolean(item.breakpoint),
        args: Array.isArray(item.args)
          ? item.args
              .filter((a: any) => a && typeof a.key === "string" && typeof a.value === "string")
              .map((a: any) => ({ key: a.key, value: a.value }))
          : [],
      });
    }
    return { steps, unmapped };
  }

  // CyberChef JSON format: [{ op, args, disabled, breakpoint }, ...]
  if (Array.isArray(parsed)) {
    for (const item of parsed as CyberChefOp[]) {
      if (!item || typeof item.op !== "string") continue;
      const normalized = normalizeCyberChefOp(item.op, "", item.args, catalogById);
      if (!normalized) {
        unmapped.push(item.op);
        continue;
      }
      steps.push({
        uid: nextStepUid(),
        op: normalized.op,
        enabled: !item.disabled,
        breakpoint: Boolean(item.breakpoint),
        args: normalized.args,
      });
    }
    return { steps, unmapped };
  }

  throw new Error("Expected BloodyChef recipe JSON ({ steps: [...] }) or CyberChef JSON array.");
}

/**
 * Parses a CyberChef URL or hash fragment such as:
 *   https://gchq.github.io/CyberChef/#recipe=From_Base64('A-Za-z0-9%2B/%3D',true)Gunzip()&input=SEk=
 */
export function importCyberChefUrl(
  rawInput: string,
  catalog: OpMeta[],
): { steps: RecipeStep[]; unmapped: string[]; input?: string } {
  const hashIdx = rawInput.indexOf("#");
  const fragment = hashIdx >= 0 ? rawInput.slice(hashIdx + 1) : rawInput.trim();
  const params = new URLSearchParams(fragment);
  const recipeSpec = params.get("recipe");
  if (!recipeSpec) {
    throw new Error("No CyberChef #recipe= parameter found.");
  }
  const catalogById = new Map(catalog.map((o) => [o.id, o]));
  const steps: RecipeStep[] = [];
  const unmapped: string[] = [];

  const re = /([A-Za-z0-9_/%+-]+)\(([^)]*)\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(recipeSpec)) !== null) {
    const rawName = decodeURIComponent(m[1]).replace(/_/g, " ").trim();
    const normalized = normalizeCyberChefOp(rawName, m[2], undefined, catalogById);
    if (!normalized) {
      unmapped.push(rawName);
      continue;
    }
    steps.push({
      uid: nextStepUid(),
      op: normalized.op,
      enabled: true,
      breakpoint: false,
      args: normalized.args,
    });
  }

  let input: string | undefined;
  const rawB64 = params.get("input");
  if (rawB64) {
    try {
      const padded = rawB64.replace(/-/g, "+").replace(/_/g, "/");
      const bin = atob(padded);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
      input = new TextDecoder().decode(bytes);
    } catch {
      // ignore invalid base64 input param
    }
  }
  return { steps, unmapped, input };
}
