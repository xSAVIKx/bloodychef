/// <reference lib="webworker" />
import type { BakeMeta, MagicSuggestion, OpMeta, WireRecipe } from "../types";

interface ChefExports {
  memory: WebAssembly.Memory;
  __wasm_call_ctors?: () => void;
  blood_alloc: (len: number, align: number) => number;
  blood_free: (ptr: number, len: number) => void;
  chef_root: (flag: number) => number;
  chef_catalog: () => bigint;
  chef_bake: (rPtr: number, rLen: number, iPtr: number, iLen: number) => bigint;
  chef_bake_split: (rPtr: number, rLen: number, iPtr: number, iLen: number) => bigint;
  chef_bake_meta_len: (handle: bigint) => bigint;
  chef_bake_meta_copy: (handle: bigint, offset: bigint, dstPtr: number, dstLen: number) => bigint;
  chef_bake_out_len: (handle: bigint) => bigint;
  chef_bake_out_copy: (handle: bigint, offset: bigint, dstPtr: number, dstLen: number) => bigint;
  chef_bake_free: (handle: bigint) => number;
  chef_magic: (iPtr: number, iLen: number) => bigint;
  chef_buf_len: (handle: bigint) => bigint;
  chef_buf_copy: (handle: bigint, offset: bigint, dstPtr: number, dstLen: number) => bigint;
  chef_buf_free: (handle: bigint) => number;
}

type WorkerRequest =
  | { id: number; type: "init"; wasmUrl?: string }
  | { id: number; type: "bake"; recipe: WireRecipe; inputRev?: number; input?: Uint8Array }
  | { id: number; type: "magic"; inputRev?: number; input?: Uint8Array };

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const MAX_RETAINED_SCRATCH = 16 * 1024 * 1024;
const COPY_CHUNK_MAX = 4 * 1024 * 1024;

let configuredWasmUrl = "/bloodychef.wasm";
let exportsPromise: Promise<ChefExports> | null = null;
let wasmBytesSize = 0;
let inputPtr = 0;
let inputCap = 0;
let cachedInputRev = -1;
let cachedInputLen = 0;
let copyScratchPtr = 0;
let copyScratchCap = 0;
let recipeScratchPtr = 0;
let recipeScratchCap = 0;

async function instantiateChef(resp: Response): Promise<{ instance: WebAssembly.Instance; size: number }> {
  const mime = resp.headers.get("content-type") ?? "";
  if (typeof WebAssembly.instantiateStreaming === "function" && mime.includes("application/wasm")) {
    try {
      const cloned = resp.clone();
      const { instance } = await WebAssembly.instantiateStreaming(resp, {});
      const cl = Number(cloned.headers.get("content-length") ?? "0");
      return { instance, size: Number.isFinite(cl) && cl > 0 ? cl : 0 };
    } catch {
      // Fall through to arrayBuffer instantiate
    }
  }
  const raw = await resp.arrayBuffer();
  const { instance } = await WebAssembly.instantiate(raw, {});
  return { instance, size: raw.byteLength };
}

async function loadChef(): Promise<ChefExports> {
  if (exportsPromise) return exportsPromise;
  exportsPromise = (async () => {
    const resp = await fetch(configuredWasmUrl);
    if (!resp.ok) {
      throw new Error(`Failed to fetch ${configuredWasmUrl} (${resp.status})`);
    }
    const { instance, size } = await instantiateChef(resp);
    wasmBytesSize = size;
    const e = instance.exports as unknown as ChefExports;
    if (typeof e.__wasm_call_ctors === "function") {
      e.__wasm_call_ctors();
    }
    e.chef_root(0);
    inputPtr = 0;
    inputCap = 0;
    cachedInputRev = -1;
    cachedInputLen = 0;
    copyScratchPtr = 0;
    copyScratchCap = 0;
    recipeScratchPtr = 0;
    recipeScratchCap = 0;
    return e;
  })();
  return exportsPromise;
}

function ensureCopyScratch(e: ChefExports, need: number): number {
  if (need === 0) return 0;
  if (copyScratchCap >= need && copyScratchPtr !== 0) return copyScratchPtr;
  if (copyScratchPtr !== 0) {
    e.blood_free(copyScratchPtr, copyScratchCap);
    copyScratchPtr = 0;
    copyScratchCap = 0;
  }
  const allocSize = Math.max(need, 4096);
  const ptr = e.blood_alloc(allocSize, 16) >>> 0;
  if (ptr === 0) throw new Error("WASM allocation failed (out of memory)");
  copyScratchPtr = ptr;
  copyScratchCap = allocSize;
  return ptr;
}

function maybeShrinkScratch(e: ChefExports): void {
  if (copyScratchCap > MAX_RETAINED_SCRATCH && copyScratchPtr !== 0) {
    e.blood_free(copyScratchPtr, copyScratchCap);
    copyScratchPtr = 0;
    copyScratchCap = 0;
  }
}

function resolveInput(e: ChefExports, inputRev?: number, input?: Uint8Array): { ptr: number; len: number } {
  if (input === undefined) {
    if (inputRev !== undefined && inputRev === cachedInputRev) {
      return { ptr: inputPtr, len: cachedInputLen };
    }
    throw new Error("Input cache miss in worker");
  }
  const len = input.length;
  if (len === 0) {
    cachedInputRev = inputRev ?? -1;
    cachedInputLen = 0;
    return { ptr: 0, len: 0 };
  }
  if (inputCap < len || inputPtr === 0) {
    if (inputPtr !== 0) {
      e.blood_free(inputPtr, inputCap);
      inputPtr = 0;
      inputCap = 0;
    }
    const allocSize = Math.max(len, 4096);
    const ptr = e.blood_alloc(allocSize, 16) >>> 0;
    if (ptr === 0) throw new Error("WASM input allocation failed (out of memory)");
    inputPtr = ptr;
    inputCap = allocSize;
  }
  new Uint8Array(e.memory.buffer).set(input, inputPtr);
  cachedInputRev = inputRev ?? -1;
  cachedInputLen = len;
  return { ptr: inputPtr, len };
}

function encodeRecipeInto(e: ChefExports, jsonStr: string): { ptr: number; len: number } {
  const maxBytes = jsonStr.length * 3 + 16;
  if (recipeScratchCap < maxBytes || recipeScratchPtr === 0) {
    if (recipeScratchPtr !== 0) {
      e.blood_free(recipeScratchPtr, recipeScratchCap);
    }
    const allocSize = Math.max(maxBytes, 4096);
    const ptr = e.blood_alloc(allocSize, 16) >>> 0;
    if (ptr === 0) throw new Error("WASM recipe allocation failed");
    recipeScratchPtr = ptr;
    recipeScratchCap = allocSize;
  }
  const target = new Uint8Array(e.memory.buffer).subarray(recipeScratchPtr, recipeScratchPtr + maxBytes);
  const { written } = encoder.encodeInto(jsonStr, target);
  return { ptr: recipeScratchPtr, len: written };
}

function copyOutSplit(
  e: ChefExports,
  len: number,
  copyFn: (offset: bigint, dstPtr: number, dstLen: number) => bigint,
): Uint8Array {
  const out = new Uint8Array(len);
  if (len === 0) return out;
  const chunkCap = Math.min(len, COPY_CHUNK_MAX);
  const dst = ensureCopyScratch(e, chunkCap);
  let offset = 0;
  while (offset < len) {
    const want = Math.min(chunkCap, len - offset);
    const copied = Number(copyFn(BigInt(offset), dst, want));
    out.set(new Uint8Array(e.memory.buffer).subarray(dst, dst + copied), offset);
    offset += copied;
  }
  return out;
}

function readAndFree(e: ChefExports, handle: bigint): Uint8Array {
  if (handle === 0n) throw new Error("WASM returned null buffer handle");
  try {
    const len = Number(e.chef_buf_len(handle));
    return copyOutSplit(e, len, (off, dst, n) => e.chef_buf_copy(handle, off, dst, n));
  } finally {
    e.chef_buf_free(handle);
    maybeShrinkScratch(e);
  }
}

self.onmessage = async (ev: MessageEvent<WorkerRequest>) => {
  const msg = ev.data;
  try {
    if (msg.type === "init" && msg.wasmUrl) {
      configuredWasmUrl = msg.wasmUrl;
    }
    const e = await loadChef();
    if (msg.type === "init") {
      const catalogBytes = readAndFree(e, e.chef_catalog());
      const catalog = JSON.parse(decoder.decode(catalogBytes)) as OpMeta[];
      self.postMessage({ id: msg.id, ok: true, catalog, wasmSize: wasmBytesSize });
      return;
    }
    if (msg.type === "magic") {
      const { ptr: iPtr, len: iLen } = resolveInput(e, msg.inputRev, msg.input);
      const raw = readAndFree(e, e.chef_magic(iPtr, Math.min(iLen, 64 * 1024)));
      const suggestions = JSON.parse(decoder.decode(raw)) as MagicSuggestion[];
      self.postMessage({ id: msg.id, ok: true, suggestions });
      return;
    }
    if (msg.type === "bake") {
      const { ptr: iPtr, len: iLen } = resolveInput(e, msg.inputRev, msg.input);
      const { ptr: rPtr, len: rLen } = encodeRecipeInto(e, JSON.stringify(msg.recipe));
      const handle = e.chef_bake_split(rPtr, rLen, iPtr, iLen);
      if (handle === 0n) throw new Error("WASM returned null bake handle");
      let meta: BakeMeta;
      let output: Uint8Array;
      try {
        const metaLen = Number(e.chef_bake_meta_len(handle));
        const metaBytes = copyOutSplit(e, metaLen, (off, dst, n) =>
          e.chef_bake_meta_copy(handle, off, dst, n),
        );
        meta = JSON.parse(decoder.decode(metaBytes)) as BakeMeta;
        const outLen = Number(e.chef_bake_out_len(handle));
        output = copyOutSplit(e, outLen, (off, dst, n) =>
          e.chef_bake_out_copy(handle, off, dst, n),
        );
      } finally {
        e.chef_bake_free(handle);
        maybeShrinkScratch(e);
      }
      self.postMessage(
        { id: msg.id, ok: true, meta, output },
        [output.buffer] as Transferable[],
      );
      return;
    }
  } catch (err) {
    self.postMessage({
      id: msg.id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
