import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { performance } from "node:perf_hooks";
import zlib from "node:zlib";

const ROOT = path.resolve(import.meta.dirname ?? path.dirname(new URL(import.meta.url).pathname), "..");
const WASM_PATH = path.join(ROOT, "dist", "bloodychef.wasm");
const CLI_PATH = path.join(ROOT, "dist", "bchef");

const encoder = new TextEncoder();
const decoder = new TextDecoder();

assert.ok(fs.existsSync(WASM_PATH), `Missing WASM: ${WASM_PATH}`);
assert.ok(fs.existsSync(CLI_PATH), `Missing CLI: ${CLI_PATH}`);

// Instantiate BloodyChef WASM directly (0 imports)
const wasmBytes = fs.readFileSync(WASM_PATH);
const { instance } = await WebAssembly.instantiate(wasmBytes, {});
const wasm = instance.exports;
if (typeof wasm.__wasm_call_ctors === "function") wasm.__wasm_call_ctors();
wasm.chef_root(0);

let scratchPtr = 0;
let scratchCap = 0;
let recipeScratchPtr = 0;
let recipeScratchCap = 0;

function ensureScratch(need) {
  if (need === 0) return 0;
  if (scratchCap >= need && scratchPtr !== 0) return scratchPtr;
  if (scratchPtr !== 0) wasm.blood_free(scratchPtr, scratchCap);
  const allocSize = Math.max(need, 4096);
  const ptr = wasm.blood_alloc(allocSize, 16) >>> 0;
  if (ptr === 0) throw new Error("WASM alloc failed");
  scratchPtr = ptr;
  scratchCap = allocSize;
  return ptr;
}

function withRecipeBytes(data, fn) {
  if (data.length === 0) return fn(0, 0);
  if (recipeScratchCap < data.length || recipeScratchPtr === 0) {
    if (recipeScratchPtr !== 0) wasm.blood_free(recipeScratchPtr, recipeScratchCap);
    const allocSize = Math.max(data.length, 4096);
    const ptr = wasm.blood_alloc(allocSize, 16) >>> 0;
    if (ptr === 0) throw new Error("WASM recipe alloc failed");
    recipeScratchPtr = ptr;
    recipeScratchCap = allocSize;
  }
  new Uint8Array(wasm.memory.buffer).set(data, recipeScratchPtr);
  return fn(recipeScratchPtr, data.length);
}

function copyOut(len, copyFn) {
  const out = new Uint8Array(len);
  if (len === 0) return out;
  const dst = ensureScratch(len);
  const copied = Number(copyFn(0n, dst, len));
  out.set(new Uint8Array(wasm.memory.buffer).subarray(dst, dst + copied));
  return out;
}

function wasmBake(recipe, input) {
  const rBytes = encoder.encode(JSON.stringify(recipe));
  const iLen = input.length;
  const iPtr = ensureScratch(iLen);
  if (iLen > 0) new Uint8Array(wasm.memory.buffer).set(input, iPtr);
  const handle = withRecipeBytes(rBytes, (rPtr, rLen) => wasm.chef_bake_split(rPtr, rLen, iPtr, iLen));
  if (handle === 0n) throw new Error("WASM returned null bake handle");
  try {
    const metaLen = Number(wasm.chef_bake_meta_len(handle));
    const metaBytes = copyOut(metaLen, (off, dst, n) => wasm.chef_bake_meta_copy(handle, off, dst, n));
    const meta = JSON.parse(decoder.decode(metaBytes));
    if (!meta.ok) throw new Error(`WASM bake failed: ${meta.error}`);
    const outLen = Number(wasm.chef_bake_out_len(handle));
    return copyOut(outLen, (off, dst, n) => wasm.chef_bake_out_copy(handle, off, dst, n));
  } finally {
    wasm.chef_bake_free(handle);
  }
}

// Optional CyberChef JS loader
let cyberchef = null;
let cyberchefVersion = null;
const ccDir = process.env.CYBERCHEF_DIR;
if (ccDir) {
  const ccRoot = path.resolve(ccDir);
  const ccEntry = path.join(ccRoot, "node_modules", "cyberchef", "src", "node", "index.mjs");
  cyberchef = await import(pathToFileURL(ccEntry).href);
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(ccRoot, "node_modules", "cyberchef", "package.json"), "utf8"));
    cyberchefVersion = pkg.version;
  } catch {
    cyberchefVersion = "unknown";
  }
}

function toBytes(res) {
  if (res instanceof Uint8Array) return res;
  if (typeof Buffer !== "undefined" && Buffer.isBuffer(res)) return new Uint8Array(res);
  if (res && typeof res.get === "function") {
    const ba = res.get("byteArray");
    if (ba instanceof Uint8Array) return ba;
    if (Array.isArray(ba)) return new Uint8Array(ba);
    return encoder.encode(res.toString());
  }
  if (res && typeof res === "object" && "value" in res) {
    const v = res.value;
    if (v instanceof Uint8Array) return v;
    if (typeof v === "string") return encoder.encode(v);
    if (Array.isArray(v)) return new Uint8Array(v);
    if (v instanceof ArrayBuffer) return new Uint8Array(v);
    if (typeof v?.getBytes === "function") return new Uint8Array(v.getBytes());
  }
  if (typeof res === "string") return encoder.encode(res);
  if (res instanceof ArrayBuffer) return new Uint8Array(res);
  throw new Error(`Unexpected CyberChef result type: ${typeof res}`);
}

function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

async function timeRuns(fn, warmup = 1, runs = 5) {
  let last;
  for (let i = 0; i < warmup; i += 1) last = await fn();
  const times = [];
  for (let i = 0; i < runs; i += 1) {
    const t0 = performance.now();
    last = await fn();
    times.push(performance.now() - t0);
  }
  return { ms: median(times), out: last };
}

function bytesEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

// Generate 1 MiB deterministic fixtures
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bchef-wasm-cc-"));
try {
  const SIZE = 1024 * 1024;
  const line = encoder.encode("BloodyChef fast WASM vs Native vs CyberChef line 0123456789abcdef\n");
  const data = new Uint8Array(SIZE);
  for (let i = 0; i < SIZE; i += 1) data[i] = line[i % line.length];
  const dataPath = path.join(tmp, "data.bin");
  fs.writeFileSync(dataPath, data);

  const b64Str = Buffer.from(data).toString("base64");
  const b64Bytes = encoder.encode(b64Str);
  const b64Path = path.join(tmp, "data.b64");
  fs.writeFileSync(b64Path, b64Bytes);

  const gzBytes = new Uint8Array(zlib.gzipSync(data, { level: 6 }));
  const gzPath = path.join(tmp, "data.gz");
  fs.writeFileSync(gzPath, gzBytes);

  // ~1 MiB JSON
  const jsonRows = [];
  let len = 2;
  for (let i = 0; i < 20000 && len < SIZE; i += 1) {
    const row = { id: i, name: `item_${i}`, ok: i % 2 === 0, score: (i * 17) % 1000 };
    jsonRows.push(row);
    len += JSON.stringify(row, null, 2).length + 2;
  }
  const jsonStr = JSON.stringify(jsonRows, null, 2);
  const jsonBytes = encoder.encode(jsonStr);
  const jsonPath = path.join(tmp, "data.json");
  fs.writeFileSync(jsonPath, jsonBytes);

  const chainedGz = zlib.gzipSync(jsonBytes, { level: 6 });
  const chainedStr = chainedGz.toString("base64");
  const chainedBytes = encoder.encode(chainedStr);
  const chainedPath = path.join(tmp, "chained.b64gz");
  fs.writeFileSync(chainedPath, chainedBytes);

  const xorKeyStr = "42";
  const xorKeyBytes = encoder.encode(xorKeyStr);
  const xorBuf = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i += 1) xorBuf[i] = data[i] ^ xorKeyBytes[i % xorKeyBytes.length];

  function cliRun(args) {
    const r = spawnSync(CLI_PATH, args, { encoding: null, maxBuffer: 64 * 1024 * 1024 });
    if (r.status !== 0) {
      throw new Error(`CLI failed (${args.join(" ")}): ${r.stderr?.toString()}`);
    }
    return new Uint8Array(r.stdout);
  }

  const dataBuf = Buffer.from(data);
  const gzBuf = Buffer.from(gzBytes);

  const workloads = [
    {
      name: "To Base64 (1 MiB)",
      parity: "exact",
      wasm: () => wasmBake({ steps: [{ op: "to_base64", enabled: true, args: [] }] }, data),
      native: () => cliRun(["to-base64", "-i", dataPath]),
      cc: cyberchef ? () => toBytes(cyberchef.toBase64(dataBuf)) : null,
    },
    {
      name: "From Base64 (1 MiB)",
      parity: "exact",
      wasm: () => wasmBake({ steps: [{ op: "from_base64", enabled: true, args: [] }] }, b64Bytes),
      native: () => cliRun(["from-base64", "-i", b64Path]),
      cc: cyberchef ? () => toBytes(cyberchef.fromBase64(b64Str)) : null,
    },
    {
      name: "To Hex (1 MiB)",
      parity: "exact",
      wasm: () => wasmBake({ steps: [{ op: "to_hex", enabled: true, args: [] }] }, data),
      native: () => cliRun(["to-hex", "-i", dataPath]),
      cc: cyberchef ? () => toBytes(cyberchef.toHex(dataBuf, { delimiter: "None" })) : null,
    },
    {
      name: "SHA-256 (1 MiB)",
      parity: "exact",
      wasm: () => wasmBake({ steps: [{ op: "sha256", enabled: true, args: [] }] }, data),
      native: () => cliRun(["sha256", "-i", dataPath]),
      cc: cyberchef ? () => toBytes(cyberchef.SHA2(dataBuf, { size: "256" })) : null,
    },
    {
      name: "MD5 (1 MiB)",
      parity: "exact",
      wasm: () => wasmBake({ steps: [{ op: "md5", enabled: true, args: [] }] }, data),
      native: () => cliRun(["md5", "-i", dataPath]),
      cc: cyberchef ? () => toBytes(cyberchef.MD5(dataBuf)) : null,
    },
    {
      name: "Gzip (1 MiB)",
      parity: "gunzip",
      expectBytes: data,
      wasm: () => wasmBake({ steps: [{ op: "gzip", enabled: true, args: [{ key: "level", value: "6" }] }] }, data),
      native: () => cliRun(["gzip", "level=6", "-i", dataPath]),
      cc: cyberchef ? () => toBytes(cyberchef.gzip(dataBuf)) : null,
    },
    {
      name: "Gunzip (1 MiB)",
      parity: "exact",
      wasm: () => wasmBake({ steps: [{ op: "gunzip", enabled: true, args: [] }] }, gzBytes),
      native: () => cliRun(["gunzip", "-i", gzPath]),
      cc: cyberchef ? () => toBytes(cyberchef.gunzip(gzBuf)) : null,
    },
    {
      name: "JSON Minify (~1 MiB)",
      parity: "exact",
      wasm: () => wasmBake({ steps: [{ op: "json_minify", enabled: true, args: [] }] }, jsonBytes),
      native: () => cliRun(["json-minify", "-i", jsonPath]),
      cc: cyberchef ? () => toBytes(cyberchef.JSONMinify(jsonStr)) : null,
    },
    {
      name: "XOR (1 MiB, key='42')",
      parity: "exact",
      wasm: () =>
        wasmBake(
          {
            steps: [
              {
                op: "xor",
                enabled: true,
                args: [
                  { key: "key", value: xorKeyStr },
                  { key: "key_encoding", value: "utf8" },
                ],
              },
            ],
          },
          data,
        ),
      native: () => cliRun(["xor", `key=${xorKeyStr}`, "key_encoding=utf8", "-i", dataPath]),
      cc: cyberchef ? () => toBytes(cyberchef.XOR(dataBuf, { key: { option: "UTF8", string: xorKeyStr } })) : null,
    },
    {
      name: "Chain: B64d → Gunzip → JSON Minify",
      parity: "exact",
      wasm: () =>
        wasmBake(
          {
            steps: [
              { op: "from_base64", enabled: true, args: [] },
              { op: "gunzip", enabled: true, args: [] },
              { op: "json_minify", enabled: true, args: [] },
            ],
          },
          chainedBytes,
        ),
      native: () => cliRun(["bake", "from_base64 | gunzip | json_minify", "-i", chainedPath]),
      cc: cyberchef
        ? async () =>
            toBytes(
              await cyberchef.bake(chainedStr, [
                { op: "From Base64", args: ["A-Za-z0-9+/=", true, false] },
                { op: "Gunzip", args: [] },
                { op: "JSON Minify", args: [] },
              ]),
            )
        : null,
    },
  ];

  console.log(
    `Runtime: ${process.versions.bun ? `bun ${process.versions.bun}` : `node ${process.version}`}` +
      (cyberchef ? ` | CyberChef ${cyberchefVersion}` : " | CyberChef: skipped (set CYBERCHEF_DIR)"),
  );
  console.log("Timing: warmup=1, median of 5 runs (CLI includes process spawn + file I/O)\n");

  const header = cyberchef
    ? `| Workload | Native (\`bchef\`) | Blood WASM | CyberChef JS | WASM vs CC |`
    : `| Workload | Native (\`bchef\`) | Blood WASM |`;
  const sep = cyberchef
    ? `|---|---:|---:|---:|---:|`
    : `|---|---:|---:|`;
  console.log(header);
  console.log(sep);

  for (const w of workloads) {
    const rWasm = await timeRuns(w.wasm);
    const rNative = await timeRuns(w.native);

    if (w.parity === "gunzip") {
      const decWasm = new Uint8Array(zlib.gunzipSync(rWasm.out));
      const decNative = new Uint8Array(zlib.gunzipSync(rNative.out));
      assert.ok(bytesEqual(decWasm, w.expectBytes), `${w.name}: WASM gunzip parity mismatch`);
      assert.ok(bytesEqual(decNative, w.expectBytes), `${w.name}: Native gunzip parity mismatch`);
    } else {
      assert.ok(
        bytesEqual(rWasm.out, rNative.out),
        `${w.name}: WASM vs Native parity mismatch (wasm=${rWasm.out.length}, native=${rNative.out.length})`,
      );
    }

    if (w.cc) {
      const rCc = await timeRuns(w.cc);
      if (w.parity === "gunzip") {
        const decCc = new Uint8Array(zlib.gunzipSync(rCc.out));
        assert.ok(bytesEqual(decCc, w.expectBytes), `${w.name}: CyberChef gunzip parity mismatch`);
      } else {
        const norm = (buf) => (w.name.includes("SHA") || w.name.includes("MD5") ? decoder.decode(buf).trim().toLowerCase() : null);
        const nw = norm(rWasm.out);
        const nc = norm(rCc.out);
        if (nw !== null && nc !== null) {
          assert.equal(nw, nc, `${w.name}: WASM vs CyberChef hash mismatch`);
        } else {
          assert.ok(
            bytesEqual(rWasm.out, rCc.out),
            `${w.name}: WASM vs CyberChef parity mismatch (wasm=${rWasm.out.length}, cc=${rCc.out.length})`,
          );
        }
      }
      const ratio = rCc.ms / rWasm.ms;
      const cmp = ratio >= 1 ? `**${ratio.toFixed(2)}× faster**` : `${(1 / ratio).toFixed(2)}× slower`;
      console.log(
        `| ${w.name} | ${rNative.ms.toFixed(2)} ms | ${rWasm.ms.toFixed(2)} ms | ${rCc.ms.toFixed(2)} ms | ${cmp} |`,
      );
    } else {
      console.log(`| ${w.name} | ${rNative.ms.toFixed(2)} ms | ${rWasm.ms.toFixed(2)} ms |`);
    }
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
