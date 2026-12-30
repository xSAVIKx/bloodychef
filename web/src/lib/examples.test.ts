import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, test } from "bun:test";
import {
  OP_EXAMPLES,
  SHOWCASE_RECIPES,
  base64ToBytes,
  getDemoByKey,
  getExampleForSteps,
  mergeStepArgs,
} from "./examples";
import { OPS_CATALOG } from "./opsCatalog";
import type { BakeMeta, OpMeta } from "../types";

const enc = new TextEncoder();
const dec = new TextDecoder();

async function loadWasm() {
  const wasmPath = resolve(import.meta.dir, "../../public/bloodychef.wasm");
  const { instance } = await WebAssembly.instantiate(readFileSync(wasmPath), {});
  const e = instance.exports as unknown as {
    memory: WebAssembly.Memory;
    __wasm_call_ctors?: () => void;
    blood_alloc: (len: number, align: number) => number;
    blood_free: (ptr: number, len: number) => void;
    chef_root: (flag: number) => number;
    chef_catalog: () => bigint;
    chef_buf_len: (h: bigint) => bigint;
    chef_buf_copy: (h: bigint, off: bigint, dst: number, len: number) => bigint;
    chef_buf_free: (h: bigint) => number;
    chef_bake_split: (rPtr: number, rLen: number, iPtr: number, iLen: number) => bigint;
    chef_bake_meta_len: (h: bigint) => bigint;
    chef_bake_meta_copy: (h: bigint, off: bigint, dst: number, len: number) => bigint;
    chef_bake_out_len: (h: bigint) => bigint;
    chef_bake_out_copy: (h: bigint, off: bigint, dst: number, len: number) => bigint;
    chef_bake_free: (h: bigint) => number;
  };
  if (typeof e.__wasm_call_ctors === "function") e.__wasm_call_ctors();
  e.chef_root(0);

  const catH = e.chef_catalog();
  const catLen = Number(e.chef_buf_len(catH));
  const catPtr = e.blood_alloc(Math.max(catLen, 16), 16) >>> 0;
  e.chef_buf_copy(catH, 0n, catPtr, catLen);
  const catalog = JSON.parse(dec.decode(new Uint8Array(e.memory.buffer).subarray(catPtr, catPtr + catLen))) as OpMeta[];
  e.blood_free(catPtr, Math.max(catLen, 16));
  e.chef_buf_free(catH);
  const byId = new Map(catalog.map((o) => [o.id, o]));

  function bake(
    rawSteps: Array<{ op: string; args?: Array<{ key: string; value: string }> }>,
    input: Uint8Array,
  ): { meta: BakeMeta; output: Uint8Array } {
    const recipe = {
      steps: rawSteps.map((s) => ({
        op: s.op,
        enabled: true,
        breakpoint: false,
        args: mergeStepArgs(byId.get(s.op), s.args),
      })),
      inspect_step: -1,
    };
    const rBytes = enc.encode(JSON.stringify(recipe));
    const rPtr = e.blood_alloc(Math.max(rBytes.length, 16), 16) >>> 0;
    new Uint8Array(e.memory.buffer).set(rBytes, rPtr);
    const iPtr = input.length > 0 ? e.blood_alloc(Math.max(input.length, 16), 16) >>> 0 : 0;
    if (input.length > 0) new Uint8Array(e.memory.buffer).set(input, iPtr);
    const h = e.chef_bake_split(rPtr, rBytes.length, iPtr, input.length);
    const mLen = Number(e.chef_bake_meta_len(h));
    const mPtr = e.blood_alloc(Math.max(mLen, 16), 16) >>> 0;
    e.chef_bake_meta_copy(h, 0n, mPtr, mLen);
    const meta = JSON.parse(dec.decode(new Uint8Array(e.memory.buffer).subarray(mPtr, mPtr + mLen))) as BakeMeta;
    e.blood_free(mPtr, Math.max(mLen, 16));
    const oLen = Number(e.chef_bake_out_len(h));
    const oPtr = oLen > 0 ? e.blood_alloc(Math.max(oLen, 16), 16) >>> 0 : 0;
    if (oLen > 0) e.chef_bake_out_copy(h, 0n, oPtr, oLen);
    const output = oLen > 0 ? new Uint8Array(e.memory.buffer).slice(oPtr, oPtr + oLen) : new Uint8Array();
    if (oPtr) e.blood_free(oPtr, Math.max(oLen, 16));
    e.chef_bake_free(h);
    e.blood_free(rPtr, Math.max(rBytes.length, 16));
    if (iPtr) e.blood_free(iPtr, Math.max(input.length, 16));
    return { meta, output };
  }

  return { catalog, bake };
}

describe("demo examples catalog", () => {
  test("covers all 102 operations", () => {
    expect(OPS_CATALOG.length).toBe(102);
    const catalogIds = new Set(OPS_CATALOG.map((o) => o.id));
    const missing = OPS_CATALOG.map((o) => o.id).filter((id) => !(id in OP_EXAMPLES));
    const orphans = Object.keys(OP_EXAMPLES).filter((id) => !catalogIds.has(id));
    expect(missing).toEqual([]);
    expect(orphans).toEqual([]);

    const slugs = new Set(SHOWCASE_RECIPES.map((r) => r.slug));
    expect(slugs.size).toBe(SHOWCASE_RECIPES.length);
    for (const r of SHOWCASE_RECIPES) {
      expect(r.slug.length).toBeGreaterThan(0);
      expect(r.title.length).toBeGreaterThan(0);
      expect(r.steps.length).toBeGreaterThan(0);
      for (const s of r.steps) {
        expect(catalogIds.has(s.op), `showcase ${r.slug} references unknown op ${s.op}`).toBe(true);
      }
    }
  });

  test("resolves showcase and op demo keys and step lookup", () => {
    expect(getDemoByKey("recipe:jwt")?.label).toBe("JWT Inspector");
    expect(getDemoByKey("mermaid_to_svg")?.outputMode).toBe("preview");
    expect(getDemoByKey("nonexistent_op")).toBeNull();
    expect(
      getExampleForSteps([{ op: "from_base64" }, { op: "gunzip" }, { op: "json_pretty" }])?.label,
    ).toBe("Base64 → Gunzip → JSON");
    expect(getExampleForSteps([{ op: "yaml_to_json" }])?.input).toContain("app: BloodyChef");
  });

  test("every showcase recipe and all 102 op examples succeed in Blood WASM", async () => {
    const { bake } = await loadWasm();

    for (const r of SHOWCASE_RECIPES) {
      const input = r.inputBase64 ? base64ToBytes(r.inputBase64) : enc.encode(r.input ?? "");
      const res = bake(r.steps, input);
      expect(res.meta.ok, `showcase ${r.slug} failed: ${res.meta.error}`).toBe(true);
      expect(res.output.length, `showcase ${r.slug} produced empty output`).toBeGreaterThan(0);
    }

    for (const op of OPS_CATALOG) {
      const ex = OP_EXAMPLES[op.id];
      const input = ex.inputBase64 ? base64ToBytes(ex.inputBase64) : enc.encode(ex.input ?? "");
      const steps = ex.steps ?? [{ op: op.id, args: ex.args }];
      const res = bake(steps, input);
      expect(res.meta.ok, `op ${op.id} failed: ${res.meta.error}`).toBe(true);
      expect(res.output.length, `op ${op.id} produced empty output`).toBeGreaterThan(0);
    }
  });
});
