import { describe, expect, test } from "bun:test";
import {
  exportCyberChefJson,
  hasCyberChefMapping,
  importCyberChefUrl,
  importRecipeJson,
  toCliPipeline,
} from "./cyberchef";
import { OPS_CATALOG } from "./opsCatalog";
import type { OpMeta } from "../types";

const mockCatalog: OpMeta[] = [
  { id: "from_base64", name: "From Base64", category: "Encoding", description: "", aliases: [], args: [] },
  { id: "gunzip", name: "Gunzip", category: "Compression", description: "", aliases: [], args: [] },
  { id: "deflate", name: "Deflate", category: "Compression", description: "", aliases: [], args: [{ name: "format", label: "Format", kind: "select", default_val: "raw", options: ["raw", "zlib"] }] },
  { id: "json_pretty", name: "JSON Beautify", category: "Data Format", description: "", aliases: [], args: [{ name: "indent", label: "Indent", kind: "select", default_val: "2", options: ["2", "4"] }] },
  { id: "sha512", name: "SHA-512", category: "Hashing", description: "", aliases: [], args: [] },
  { id: "sha3_512", name: "SHA3-512", category: "Hashing", description: "", aliases: [], args: [] },
  { id: "checksum", name: "Checksum", category: "Hashing", description: "", aliases: [], args: [{ name: "alg", label: "Algorithm", kind: "select", default_val: "crc32", options: ["crc32", "crc32c", "adler32", "fnv1a64", "xxh64"] }] },
  { id: "change_case", name: "Change Case", category: "Text & Bytes", description: "", aliases: [], args: [{ name: "mode", label: "Mode", kind: "select", default_val: "upper", options: ["upper", "lower", "title", "swap"] }] },
  { id: "bit_shift", name: "Bit Shift", category: "Text & Bytes", description: "", aliases: [], args: [{ name: "mode", label: "Mode", kind: "select", default_val: "rol", options: ["rol", "ror", "left", "right"] }] },
  { id: "strip_whitespace", name: "Strip Whitespace", category: "Text & Bytes", description: "", aliases: [], args: [{ name: "mode", label: "Mode", kind: "select", default_val: "trim", options: ["trim", "lines", "all"] }] },
];

describe("cyberchef recipe interop", () => {
  test("covers all 102 operations in export mapping", () => {
    const missing = OPS_CATALOG.map((o) => o.id).filter((id) => !hasCyberChefMapping(id));
    expect(missing).toEqual([]);
  });

  test("imports CyberChef JSON recipe and flags unknown ops", () => {
    const raw = JSON.stringify([
      { op: "From Base64", args: [] },
      { op: "Gunzip", args: [], breakpoint: true },
      { op: "Some Unknown Op", args: [] },
      { op: "SHA2", args: ["512"] },
      { op: "SHA3", args: ["512"] },
      { op: "To Lower Case", args: [] },
      { op: "To Title Case", args: [] },
      { op: "CRC-32 Checksum", args: [] },
      { op: "Adler-32 Checksum", args: [] },
      { op: "Rotate left", args: [] },
      { op: "Bit shift right", args: [] },
      { op: "Zlib Deflate", args: [] },
      { op: "Remove Whitespace", args: [] },
      { op: "JSON Beautify", args: [], disabled: true },
    ]);
    const res = importRecipeJson(raw, mockCatalog);
    expect(res.unmapped).toEqual(["Some Unknown Op"]);
    expect(res.steps.map((s) => s.op)).toEqual([
      "from_base64",
      "gunzip",
      "sha512",
      "sha3_512",
      "change_case",
      "change_case",
      "checksum",
      "checksum",
      "bit_shift",
      "bit_shift",
      "deflate",
      "strip_whitespace",
      "json_pretty",
    ]);
    expect(res.steps[1].breakpoint).toBe(true);
    expect(res.steps[4].args).toEqual([{ key: "mode", value: "lower" }]);
    expect(res.steps[5].args).toEqual([{ key: "mode", value: "title" }]);
    expect(res.steps[6].args).toEqual([{ key: "alg", value: "crc32" }]);
    expect(res.steps[7].args).toEqual([{ key: "alg", value: "adler32" }]);
    expect(res.steps[8].args).toEqual([{ key: "mode", value: "rol" }]);
    expect(res.steps[9].args).toEqual([{ key: "mode", value: "right" }]);
    expect(res.steps[10].args).toEqual([{ key: "format", value: "zlib" }]);
    expect(res.steps[11].args).toEqual([{ key: "mode", value: "all" }]);
    expect(res.steps[12].enabled).toBe(false);
  });

  test("exports CLI pipeline and CyberChef JSON", () => {
    const steps = [
      { uid: "1", op: "from_base64", enabled: true, args: [] },
      { uid: "2", op: "gunzip", enabled: false, args: [] },
      { uid: "3", op: "json_pretty", enabled: true, args: [{ key: "indent", value: "4" }] },
    ];
    expect(toCliPipeline(steps)).toBe("from_base64 | json_pretty indent=4");
    const cc = JSON.parse(exportCyberChefJson(steps));
    expect(cc[0].op).toBe("From Base64");
    expect(cc[1].disabled).toBe(true);
    expect(cc[2].op).toBe("JSON Beautify");
  });

  test("imports CyberChef URL fragment with shared arg normalization and optional input", () => {
    const url =
      "https://gchq.github.io/CyberChef/#recipe=From_Base64('std',true)Gunzip()SHA2('512')Zlib_Deflate()To_Title_Case()Mystery_Op()&input=SGVsbG8=";
    const res = importCyberChefUrl(url, mockCatalog);
    expect(res.steps.map((s) => s.op)).toEqual([
      "from_base64",
      "gunzip",
      "sha512",
      "deflate",
      "change_case",
    ]);
    expect(res.steps[3].args).toEqual([{ key: "format", value: "zlib" }]);
    expect(res.steps[4].args).toEqual([{ key: "mode", value: "title" }]);
    expect(res.unmapped).toEqual(["Mystery Op"]);
    expect(res.input).toBe("Hello");
  });

  test("round-trips BloodyChef JSON and omits empty/disabled args in CLI pipeline", () => {
    const steps = [
      { uid: "1", op: "brotli_compress", enabled: true, args: [{ key: "quality", value: "4" }] },
      { uid: "2", op: "zstd_compress", enabled: true, args: [] },
      { uid: "3", op: "find_replace", enabled: true, args: [{ key: "find", value: "foo" }, { key: "replace", value: "" }] },
      { uid: "4", op: "lz4_compress", enabled: false, breakpoint: true, args: [] },
    ];
    const exported = JSON.stringify({ version: 1, steps: steps.map(({ uid: _u, ...rest }) => rest) });
    const reimported = importRecipeJson(exported, OPS_CATALOG);
    expect(reimported.unmapped).toEqual([]);
    expect(reimported.steps.map((s) => s.op)).toEqual([
      "brotli_compress",
      "zstd_compress",
      "find_replace",
      "lz4_compress",
    ]);
    expect(reimported.steps[3].enabled).toBe(false);
    expect(reimported.steps[3].breakpoint).toBe(true);
    expect(toCliPipeline(steps)).toBe(
      "brotli_compress quality=4 | zstd_compress | find_replace find=foo",
    );
  });

  test("maps compression and structured-format ops through CyberChef JSON export/import", () => {
    const targetOps = [
      "brotli_compress",
      "brotli_decompress",
      "zstd_compress",
      "zstd_decompress",
      "lz4_compress",
      "lz4_decompress",
      "snappy_compress",
      "snappy_decompress",
      "xz_compress",
      "xz_decompress",
      "yaml_to_json",
      "toml_to_json",
      "csv_to_json",
    ];
    const steps = targetOps.map((op, i) => ({ uid: String(i), op, enabled: true, args: [] }));
    const ccJson = exportCyberChefJson(steps);
    const back = importRecipeJson(ccJson, OPS_CATALOG);
    expect(back.unmapped).toEqual([]);
    expect(back.steps.map((s) => s.op)).toEqual(targetOps);
  });
});
