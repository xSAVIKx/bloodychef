import { nextStepUid } from "./storage";
import type { OpMeta, RecipeStep } from "../types";

export interface CyberChefOp {
  op: string;
  args?: unknown[];
  disabled?: boolean;
  breakpoint?: boolean;
}

const CYBERCHEF_TO_BLOOD: Record<string, string> = {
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
  md5: "md5",
  "sha1": "sha1",
  "sha-1": "sha1",
  "sha2": "sha256",
  "sha-256": "sha256",
  "sha-384": "sha384",
  "sha-512": "sha512",
  "sha3": "sha3_256",
  "keccak": "keccak256",
  "blake2b": "blake2b",
  "blake2s": "blake2s",
  "hmac": "hmac",
  "gzip": "gzip",
  "gunzip": "gunzip",
  "raw deflate": "deflate",
  "raw inflate": "inflate",
  "zlib deflate": "deflate",
  "zlib inflate": "inflate",
  "json beautify": "json_pretty",
  "json minify": "json_minify",
  "jwt decode": "jwt_decode",
  "parse uri": "url_parse",
  "from unix timestamp": "from_unix_timestamp",
  "to unix timestamp": "to_unix_timestamp",
  "to upper case": "change_case",
  "to lower case": "change_case",
  "reverse": "reverse",
  "sort": "sort_lines",
  "unique": "unique_lines",
  "rot13": "rot13",
  "xor": "xor",
  "find / replace": "find_replace",
  "strip ansi codes": "strip_ansi",
  "fork": "fork",
  "regular expression": "regex_match",
  "swap endianness": "swap_endianness",
  "from base": "convert_base",
  "to base": "convert_base",
};

const BLOOD_TO_CYBERCHEF: Record<string, string> = {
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
  hmac: "HMAC",
  gzip: "Gzip",
  gunzip: "Gunzip",
  deflate: "Raw Deflate",
  inflate: "Raw Inflate",
  json_pretty: "JSON Beautify",
  json_minify: "JSON Minify",
  jwt_decode: "JWT Decode",
  url_parse: "Parse URI",
  from_unix_timestamp: "From UNIX Timestamp",
  to_unix_timestamp: "To UNIX Timestamp",
  reverse: "Reverse",
  sort_lines: "Sort",
  unique_lines: "Unique",
  rot13: "ROT13",
  xor: "XOR",
  find_replace: "Find / Replace",
  strip_ansi: "Strip ANSI Codes",
  fork: "Fork",
  regex_match: "Regular expression",
  swap_endianness: "Swap endianness",
};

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
      const lower = item.op.trim().toLowerCase();
      let mapped = CYBERCHEF_TO_BLOOD[lower];
      if (!mapped && catalogById.has(lower.replace(/\s+/g, "_"))) {
        mapped = lower.replace(/\s+/g, "_");
      }
      if (!mapped) {
        unmapped.push(item.op);
        continue;
      }
      const meta = catalogById.get(mapped);
      const args = (meta?.args ?? []).map((spec) => ({
        key: spec.name,
        value: spec.default_val,
      }));
      if (lower === "to upper case") {
        args.splice(0, args.length, { key: "mode", value: "upper" });
      } else if (lower === "to lower case") {
        args.splice(0, args.length, { key: "mode", value: "lower" });
      } else if (lower === "zlib deflate" || lower === "zlib inflate") {
        const f = args.find((a) => a.key === "format");
        if (f) f.value = "zlib";
      } else if (lower === "sha2" && Array.isArray(item.args) && typeof item.args[0] === "string") {
        const size = item.args[0];
        if (size === "384") mapped = "sha384";
        else if (size === "512") mapped = "sha512";
        else mapped = "sha256";
      }
      steps.push({
        uid: nextStepUid(),
        op: mapped,
        enabled: !item.disabled,
        breakpoint: Boolean(item.breakpoint),
        args,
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
    const lower = rawName.toLowerCase();
    let mapped = CYBERCHEF_TO_BLOOD[lower];
    if (!mapped && catalogById.has(lower.replace(/\s+/g, "_"))) {
      mapped = lower.replace(/\s+/g, "_");
    }
    if (!mapped) {
      unmapped.push(rawName);
      continue;
    }
    const meta = catalogById.get(mapped);
    const args = (meta?.args ?? []).map((spec) => ({
      key: spec.name,
      value: spec.default_val,
    }));
    if (lower === "to upper case") {
      args.splice(0, args.length, { key: "mode", value: "upper" });
    } else if (lower === "to lower case") {
      args.splice(0, args.length, { key: "mode", value: "lower" });
    } else if (lower === "sha2") {
      if (m[2].includes("512")) mapped = "sha512";
      else if (m[2].includes("384")) mapped = "sha384";
      else mapped = "sha256";
    }
    steps.push({
      uid: nextStepUid(),
      op: mapped,
      enabled: true,
      breakpoint: false,
      args,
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
