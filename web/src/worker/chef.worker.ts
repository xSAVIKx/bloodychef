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
  chef_magic: (iPtr: number, iLen: number) => bigint;
  chef_buf_len: (handle: bigint) => bigint;
  chef_buf_copy: (handle: bigint, offset: bigint, dstPtr: number, dstLen: number) => bigint;
  chef_buf_free: (handle: bigint) => number;
}

type WorkerRequest =
  | { id: number; type: "init"; wasmUrl?: string }
  | { id: number; type: "bake"; recipe: WireRecipe; input: Uint8Array }
  | { id: number; type: "magic"; input: Uint8Array };

const encoder = new TextEncoder();
const decoder = new TextDecoder();

let configuredWasmUrl = "/bloodychef.wasm";
let exportsPromise: Promise<ChefExports> | null = null;
let wasmBytesSize = 0;

async function loadChef(): Promise<ChefExports> {
  if (exportsPromise) return exportsPromise;
  exportsPromise = (async () => {
    const resp = await fetch(configuredWasmUrl);
    if (!resp.ok) {
      throw new Error(`Failed to fetch ${configuredWasmUrl} (${resp.status})`);
    }
    const raw = await resp.arrayBuffer();
    wasmBytesSize = raw.byteLength;
    const { instance } = await WebAssembly.instantiate(raw, {});
    const e = instance.exports as unknown as ChefExports;
    if (typeof e.__wasm_call_ctors === "function") {
      e.__wasm_call_ctors();
    }
    e.chef_root(0);
    return e;
  })();
  return exportsPromise;
}

function withBytes<T>(e: ChefExports, data: Uint8Array, fn: (ptr: number, len: number) => T): T {
  if (data.length === 0) return fn(0, 0);
  const ptr = e.blood_alloc(data.length, 16) >>> 0;
  if (ptr === 0) throw new Error("WASM allocation failed (out of memory)");
  try {
    new Uint8Array(e.memory.buffer).set(data, ptr);
    return fn(ptr, data.length);
  } finally {
    e.blood_free(ptr, data.length);
  }
}

function readAndFree(e: ChefExports, handle: bigint): Uint8Array {
  if (handle === 0n) throw new Error("WASM returned null buffer handle");
  try {
    const len = Number(e.chef_buf_len(handle));
    const out = new Uint8Array(len);
    if (len > 0) {
      const dst = e.blood_alloc(len, 16) >>> 0;
      if (dst === 0) throw new Error("WASM copy allocation failed");
      try {
        const copied = Number(e.chef_buf_copy(handle, 0n, dst, len));
        out.set(new Uint8Array(e.memory.buffer).subarray(dst, dst + copied));
      } finally {
        e.blood_free(dst, len);
      }
    }
    return out;
  } finally {
    e.chef_buf_free(handle);
  }
}

function decodeEnvelope(buf: Uint8Array): { meta: BakeMeta; output: Uint8Array } {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const metaLen = dv.getUint32(0, true);
  const metaJson = decoder.decode(buf.subarray(4, 4 + metaLen));
  const meta = JSON.parse(metaJson) as BakeMeta;
  const output = buf.slice(4 + metaLen);
  return { meta, output };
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
      const raw = withBytes(e, msg.input, (iPtr, iLen) => readAndFree(e, e.chef_magic(iPtr, iLen)));
      const suggestions = JSON.parse(decoder.decode(raw)) as MagicSuggestion[];
      self.postMessage({ id: msg.id, ok: true, suggestions });
      return;
    }
    if (msg.type === "bake") {
      const rBytes = encoder.encode(JSON.stringify(msg.recipe));
      const envelope = withBytes(e, rBytes, (rPtr, rLen) =>
        withBytes(e, msg.input, (iPtr, iLen) =>
          readAndFree(e, e.chef_bake(rPtr, rLen, iPtr, iLen)),
        ),
      );
      const { meta, output } = decodeEnvelope(envelope);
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
