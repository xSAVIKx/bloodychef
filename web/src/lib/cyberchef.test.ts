import { describe, expect, test } from "bun:test";
import { exportCyberChefJson, importCyberChefUrl, importRecipeJson, toCliPipeline } from "./cyberchef";
import type { OpMeta } from "../types";

const mockCatalog: OpMeta[] = [
  { id: "from_base64", name: "From Base64", category: "Encoding", description: "", aliases: [], args: [] },
  { id: "gunzip", name: "Gunzip", category: "Compression", description: "", aliases: [], args: [] },
  { id: "json_pretty", name: "JSON Beautify", category: "Data Format", description: "", aliases: [], args: [{ name: "indent", label: "Indent", kind: "select", default_val: "2", options: ["2", "4"] }] },
  { id: "sha512", name: "SHA-512", category: "Hashing", description: "", aliases: [], args: [] },
  { id: "change_case", name: "Change Case", category: "Text & Bytes", description: "", aliases: [], args: [{ name: "mode", label: "Mode", kind: "select", default_val: "upper", options: ["upper", "lower"] }] },
];

describe("cyberchef recipe interop", () => {
  test("imports CyberChef JSON recipe and flags unknown ops", () => {
    const raw = JSON.stringify([
      { op: "From Base64", args: [] },
      { op: "Gunzip", args: [], breakpoint: true },
      { op: "Some Unknown Op", args: [] },
      { op: "SHA2", args: ["512"] },
      { op: "To Lower Case", args: [] },
      { op: "JSON Beautify", args: [], disabled: true },
    ]);
    const res = importRecipeJson(raw, mockCatalog);
    expect(res.unmapped).toEqual(["Some Unknown Op"]);
    expect(res.steps.map((s) => s.op)).toEqual([
      "from_base64",
      "gunzip",
      "sha512",
      "change_case",
      "json_pretty",
    ]);
    expect(res.steps[1].breakpoint).toBe(true);
    expect(res.steps[3].args).toEqual([{ key: "mode", value: "lower" }]);
    expect(res.steps[4].enabled).toBe(false);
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

  test("imports CyberChef URL fragment with optional input", () => {
    const url = "https://gchq.github.io/CyberChef/#recipe=From_Base64('std',true)Gunzip()SHA2('512')Mystery_Op()&input=SGVsbG8=";
    const res = importCyberChefUrl(url, mockCatalog);
    expect(res.steps.map((s) => s.op)).toEqual(["from_base64", "gunzip", "sha512"]);
    expect(res.unmapped).toEqual(["Mystery Op"]);
    expect(res.input).toBe("Hello");
  });
});
