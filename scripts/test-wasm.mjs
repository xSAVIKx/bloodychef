import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const wasmPath = process.argv[2] ?? path.resolve("dist/bloodychef.wasm");
const bytes = fs.readFileSync(wasmPath);
const mod = await WebAssembly.compile(bytes);

// 1. Zero host imports & required export surface
const imports = WebAssembly.Module.imports(mod);
assert.equal(imports.length, 0, `Expected 0 host imports, got: ${JSON.stringify(imports)}`);

const exportNames = new Set(WebAssembly.Module.exports(mod).map((ex) => ex.name));
for (const name of [
  "memory",
  "blood_alloc",
  "blood_free",
  "chef_root",
  "chef_catalog",
  "chef_bake",
  "chef_bake_split",
  "chef_bake_meta_len",
  "chef_bake_meta_copy",
  "chef_bake_out_len",
  "chef_bake_out_copy",
  "chef_bake_free",
  "chef_magic",
  "chef_buf_len",
  "chef_buf_copy",
  "chef_buf_free",
]) {
  assert.ok(exportNames.has(name), `Missing required WASM export: ${name}`);
}

const instance = await WebAssembly.instantiate(mod, {});
const e = instance.exports;

if (typeof e.__wasm_call_ctors === "function") {
  e.__wasm_call_ctors();
}

assert.equal(e.chef_root(0) >>> 0, 0x42434846, "chef_root sentinel mismatch");

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function memBytes() {
  return new Uint8Array(e.memory.buffer);
}

function withWasmBytes(data, fn) {
  const arr = data instanceof Uint8Array ? data : encoder.encode(data);
  if (arr.length === 0) {
    return fn(0, 0);
  }
  const ptr = e.blood_alloc(arr.length, 16) >>> 0;
  assert.ok(ptr !== 0, "blood_alloc returned 0");
  try {
    memBytes().set(arr, ptr);
    return fn(ptr, arr.length);
  } finally {
    e.blood_free(ptr, arr.length);
  }
}

function readAndFreeBuf(handle, chunkSize = 0) {
  assert.notEqual(handle, 0n, "handle must be non-zero");
  try {
    const len = Number(e.chef_buf_len(handle));
    const out = new Uint8Array(len);
    if (len > 0) {
      if (chunkSize > 0) {
        let offset = 0;
        const dst = e.blood_alloc(chunkSize, 16) >>> 0;
        assert.ok(dst !== 0, "blood_alloc for chunked copy returned 0");
        try {
          while (offset < len) {
            const want = Math.min(chunkSize, len - offset);
            const copied = Number(e.chef_buf_copy(handle, BigInt(offset), dst, want));
            assert.equal(copied, want, "chef_buf_copy short chunk");
            out.set(memBytes().subarray(dst, dst + copied), offset);
            offset += copied;
          }
          // Out-of-bounds offset must copy 0 bytes
          assert.equal(Number(e.chef_buf_copy(handle, BigInt(len + 10), dst, 1)), 0);
        } finally {
          e.blood_free(dst, chunkSize);
        }
      } else {
        const dst = e.blood_alloc(len, 16) >>> 0;
        assert.ok(dst !== 0, "blood_alloc for copy returned 0");
        try {
          const copied = Number(e.chef_buf_copy(handle, 0n, dst, len));
          assert.equal(copied, len, "chef_buf_copy short read");
          out.set(memBytes().subarray(dst, dst + len));
        } finally {
          e.blood_free(dst, len);
        }
      }
    }
    return out;
  } finally {
    assert.equal(e.chef_buf_free(handle), 1, "chef_buf_free should return 1");
  }
}

function decodeEnvelope(buf) {
  assert.ok(buf.length >= 4, "envelope too short");
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const metaLen = dv.getUint32(0, true);
  assert.ok(4 + metaLen <= buf.length, "envelope meta_len out of bounds");
  const meta = JSON.parse(decoder.decode(buf.subarray(4, 4 + metaLen)));
  return { meta, output: buf.subarray(4 + metaLen) };
}

function bake(recipe, input, chunkSize = 0) {
  const rBytes = encoder.encode(JSON.stringify(recipe));
  const raw = withWasmBytes(rBytes, (rPtr, rLen) =>
    withWasmBytes(input, (iPtr, iLen) => readAndFreeBuf(e.chef_bake(rPtr, rLen, iPtr, iLen), chunkSize)),
  );
  return decodeEnvelope(raw);
}

// 2. Handle safety edge cases
assert.equal(e.chef_buf_len(0n), 0n);
assert.equal(e.chef_buf_len(999999999n), 0n);
assert.equal(e.chef_buf_free(0n), 0);

// 3. Catalog + chunked 17-byte copy read
const catalog = JSON.parse(decoder.decode(readAndFreeBuf(e.chef_catalog(), 17)));
assert.ok(catalog.length >= 100, `Expected >=100 ops, got ${catalog.length}`);
assert.ok(catalog.some((op) => op.id === "to_base64"));
assert.ok(catalog.some((op) => op.id === "fork"));
assert.ok(catalog.some((op) => op.id === "register"));
assert.ok(catalog.some((op) => op.id === "conditional_jump"));
assert.ok(catalog.some((op) => op.id === "regex_match"));
assert.ok(catalog.some((op) => op.id === "brotli_compress"));
assert.ok(catalog.some((op) => op.id === "md_to_html"));
assert.ok(catalog.some((op) => op.id === "mermaid_to_svg"));
assert.ok(catalog.some((op) => op.id === "toml_to_json"));
assert.ok(catalog.some((op) => op.id === "yaml_to_json"));
assert.ok(catalog.some((op) => op.id === "lz4_compress"));
assert.ok(catalog.some((op) => op.id === "xz_compress"));

// 4. Cross-check every op against Node/Bun built-ins
const sample = Buffer.from("Hello, BloodyChef! 🔥 日本語 0123456789");

for (const [alpha, expectFn] of [
  ["standard", (b) => b.toString("base64")],
  ["standard_nopad", (b) => b.toString("base64").replace(/=+$/, "")],
  ["url", (b) => b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_")],
  ["url_nopad", (b) => b.toString("base64url")],
]) {
  const enc = bake({ steps: [{ op: "to_base64", enabled: true, args: [{ key: "alphabet", value: alpha }] }] }, sample);
  assert.equal(enc.meta.ok, true);
  assert.equal(decoder.decode(enc.output), expectFn(sample));
  const dec = bake({ steps: [{ op: "from_base64", enabled: true, args: [{ key: "alphabet", value: alpha }] }] }, enc.output);
  assert.equal(dec.meta.ok, true);
  assert.deepEqual(Buffer.from(dec.output), sample);
}

const hexEnc = bake(
  { steps: [{ op: "to_hex", enabled: true, args: [{ key: "case", value: "upper" }, { key: "delimiter", value: "colon" }] }] },
  sample,
);
assert.equal(hexEnc.meta.ok, true);
const wantHex = [...sample].map((x) => x.toString(16).padStart(2, "0").toUpperCase()).join(":");
assert.equal(decoder.decode(hexEnc.output), wantHex);
const hexDec = bake({ steps: [{ op: "from_hex", enabled: true, args: [] }] }, hexEnc.output);
assert.equal(hexDec.meta.ok, true);
assert.deepEqual(Buffer.from(hexDec.output), sample);

const sha = bake({ steps: [{ op: "sha256", enabled: true, args: [] }] }, sample);
assert.equal(sha.meta.ok, true);
assert.equal(decoder.decode(sha.output), crypto.createHash("sha256").update(sample).digest("hex"));

const gz = bake({ steps: [{ op: "gzip", enabled: true, args: [{ key: "level", value: "6" }] }] }, sample);
assert.equal(gz.meta.ok, true);
assert.equal(gz.meta.output_is_utf8, false);
assert.deepEqual(zlib.gunzipSync(gz.output), sample);

const nodeGz = zlib.gzipSync(sample);
const ungz = bake({ steps: [{ op: "gunzip", enabled: true, args: [] }] }, nodeGz);
assert.equal(ungz.meta.ok, true);
assert.deepEqual(Buffer.from(ungz.output), sample);

const srcJson = '{  "name": "BloodyChef",  "fast": true,  "nums": [1, 2, 3], "emoji": "🔥"  }';
const jMin = bake({ steps: [{ op: "json_minify", enabled: true, args: [] }] }, srcJson);
assert.equal(jMin.meta.ok, true);
assert.equal(decoder.decode(jMin.output), JSON.stringify(JSON.parse(srcJson)));
const jPretty = bake({ steps: [{ op: "json_pretty", enabled: true, args: [{ key: "indent", value: "4" }] }] }, jMin.output);
assert.equal(jPretty.meta.ok, true);
assert.deepEqual(JSON.parse(decoder.decode(jPretty.output)), JSON.parse(srcJson));
assert.ok(decoder.decode(jPretty.output).includes("\n    \"name\":"));

// 5. Chained round-trip + error pinning
const chained = bake(
  {
    steps: [
      { op: "gzip", enabled: true, args: [{ key: "level", value: "6" }] },
      { op: "to_base64", enabled: true, args: [] },
      { op: "from_base64", enabled: true, args: [] },
      { op: "gunzip", enabled: true, args: [] },
      { op: "json_minify", enabled: true, args: [] },
    ],
  },
  srcJson,
);
assert.equal(chained.meta.ok, true);
assert.equal(chained.meta.steps.length, 5);
assert.equal(decoder.decode(chained.output), JSON.stringify(JSON.parse(srcJson)));

const badStep = bake(
  { steps: [{ op: "to_hex", enabled: true, args: [] }, { op: "gunzip", enabled: true, args: [] }] },
  "abc",
);
assert.equal(badStep.meta.ok, false);
assert.equal(badStep.meta.error_step, 1);

const badRecipe = withWasmBytes("{not json", (ptr, len) =>
  decodeEnvelope(readAndFreeBuf(e.chef_bake(ptr, len, 0, 0))),
);
assert.equal(badRecipe.meta.ok, false);

// 5a. Split bake handle parity & double-free safety
const splitHandle = withWasmBytes(
  encoder.encode(JSON.stringify({ steps: [{ op: "to_base64", enabled: true, args: [] }] })),
  (rPtr, rLen) => withWasmBytes(sample, (iPtr, iLen) => e.chef_bake_split(rPtr, rLen, iPtr, iLen)),
);
assert.notEqual(splitHandle, 0n);
const splitMetaLen = Number(e.chef_bake_meta_len(splitHandle));
const splitMetaPtr = e.blood_alloc(splitMetaLen, 16) >>> 0;
assert.equal(Number(e.chef_bake_meta_copy(splitHandle, 0n, splitMetaPtr, splitMetaLen)), splitMetaLen);
const splitMeta = JSON.parse(decoder.decode(memBytes().subarray(splitMetaPtr, splitMetaPtr + splitMetaLen)));
e.blood_free(splitMetaPtr, splitMetaLen);
assert.equal(splitMeta.ok, true);
const splitOutLen = Number(e.chef_bake_out_len(splitHandle));
const splitOutPtr = e.blood_alloc(splitOutLen, 16) >>> 0;
assert.equal(Number(e.chef_bake_out_copy(splitHandle, 0n, splitOutPtr, splitOutLen)), splitOutLen);
const splitOut = decoder.decode(memBytes().subarray(splitOutPtr, splitOutPtr + splitOutLen));
e.blood_free(splitOutPtr, splitOutLen);
assert.equal(splitOut, sample.toString("base64"));
assert.equal(e.chef_bake_free(splitHandle), 1);
assert.equal(e.chef_bake_free(splitHandle), 0);

// 5b. Extra hash, compression, flow, breakpoint, inspect_step, and package ops
for (const [op, nodeAlg] of [
  ["md5", "md5"],
  ["sha1", "sha1"],
  ["sha512", "sha512"],
]) {
  const r = bake({ steps: [{ op, enabled: true, args: [] }] }, sample);
  assert.equal(r.meta.ok, true);
  assert.equal(decoder.decode(r.output), crypto.createHash(nodeAlg).update(sample).digest("hex"));
}

const zstEnc = bake({ steps: [{ op: "zstd_compress", enabled: true, args: [] }] }, sample);
assert.equal(zstEnc.meta.ok, true);
assert.equal(zstEnc.meta.detected_mime, "application/zstd");
const zstDec = bake({ steps: [{ op: "zstd_decompress", enabled: true, args: [] }] }, zstEnc.output);
assert.equal(zstDec.meta.ok, true);
assert.deepEqual(Buffer.from(zstDec.output), sample);

const brEnc = bake({ steps: [{ op: "brotli_compress", enabled: true, args: [] }] }, sample);
assert.equal(brEnc.meta.ok, true);
assert.deepEqual(zlib.brotliDecompressSync(brEnc.output), sample);

const forked = bake(
  { steps: [{ op: "fork", enabled: true, args: [] }, { op: "to_base64", enabled: true, args: [] }] },
  "a\nb\nc",
);
assert.equal(forked.meta.ok, true);
assert.equal(decoder.decode(forked.output), "YQ==\nYg==\nYw==");

const bp = bake(
  {
    steps: [
      { op: "to_base64", enabled: true, breakpoint: true, args: [] },
      { op: "sha256", enabled: true, breakpoint: false, args: [] },
    ],
    inspect_step: -1,
  },
  "hi",
);
assert.equal(bp.meta.ok, true);
assert.equal(bp.meta.stopped_at_step, 0);
assert.equal(decoder.decode(bp.output), "aGk=");

const insp = bake(
  {
    steps: [
      { op: "to_base64", enabled: true, breakpoint: false, args: [] },
      { op: "sha256", enabled: true, breakpoint: false, args: [] },
    ],
    inspect_step: 0,
  },
  "hi",
);
assert.equal(insp.meta.ok, true);
assert.equal(insp.meta.inspected_step, 0);
assert.equal(decoder.decode(insp.output), "aGk=");

const mdRes = bake({ steps: [{ op: "md_to_html", enabled: true, args: [] }] }, "# Title\n\nHello **WASM**");
assert.equal(mdRes.meta.ok, true);
assert.equal(mdRes.meta.detected_mime, "text/html");
assert.ok(decoder.decode(mdRes.output).includes("<strong>WASM</strong>"));

const rxRes = bake(
  { steps: [{ op: "regex_match", enabled: true, args: [{ key: "pattern", value: "[0-9]+" }, { key: "join", value: "," }] }] },
  "x1 y22 z333",
);
assert.equal(rxRes.meta.ok, true);
assert.equal(decoder.decode(rxRes.output), "1,22,333");

const csvRes = bake({ steps: [{ op: "csv_to_json", enabled: true, args: [] }] }, "k,v\na,1\nb,2\n");
assert.equal(csvRes.meta.ok, true);
assert.equal(csvRes.meta.detected_mime, "application/json");
assert.deepEqual(JSON.parse(decoder.decode(csvRes.output)), [{ k: "a", v: "1" }, { k: "b", v: "2" }]);

const tomlRes = bake({ steps: [{ op: "toml_to_json", enabled: true, args: [] }] }, 'name = "BloodyChef"\n');
assert.equal(tomlRes.meta.ok, true);
assert.equal(JSON.parse(decoder.decode(tomlRes.output)).name, "BloodyChef");

const yamlRes = bake({ steps: [{ op: "yaml_to_json", enabled: true, args: [] }] }, "name: BloodyChef\nok: true\n");
assert.equal(yamlRes.meta.ok, true);
assert.equal(JSON.parse(decoder.decode(yamlRes.output)).name, "BloodyChef");

const lz4Enc = bake({ steps: [{ op: "lz4_compress", enabled: true, args: [] }] }, sample);
assert.equal(lz4Enc.meta.ok, true);
const lz4Dec = bake({ steps: [{ op: "lz4_decompress", enabled: true, args: [] }] }, lz4Enc.output);
assert.equal(lz4Dec.meta.ok, true);
assert.deepEqual(Buffer.from(lz4Dec.output), sample);

const snEnc = bake({ steps: [{ op: "snappy_compress", enabled: true, args: [] }] }, sample);
assert.equal(snEnc.meta.ok, true);
const snDec = bake({ steps: [{ op: "snappy_decompress", enabled: true, args: [] }] }, snEnc.output);
assert.equal(snDec.meta.ok, true);
assert.deepEqual(Buffer.from(snDec.output), sample);

const xzEnc = bake({ steps: [{ op: "xz_compress", enabled: true, args: [] }] }, sample);
assert.equal(xzEnc.meta.ok, true);
const xzDec = bake({ steps: [{ op: "xz_decompress", enabled: true, args: [] }] }, xzEnc.output);
assert.equal(xzDec.meta.ok, true);
assert.deepEqual(Buffer.from(xzDec.output), sample);

const mmRes = bake({ steps: [{ op: "mermaid_to_svg", enabled: true, args: [] }] }, "graph TD\n  A-->B\n");
assert.equal(mmRes.meta.ok, true);
assert.equal(mmRes.meta.detected_mime, "image/svg+xml");
assert.ok(decoder.decode(mmRes.output).includes("<svg"));

const colRes = bake({ steps: [{ op: "color_convert", enabled: true, args: [] }] }, "#ff3366");
assert.equal(colRes.meta.ok, true);
assert.ok(decoder.decode(colRes.output).includes("rgb(255, 51, 102)"));

const regRes = bake(
  {
    steps: [
      { op: "register", enabled: true, args: [{ key: "name", value: "R0" }] },
      { op: "find_replace", enabled: true, args: [{ key: "find", value: "hi" }, { key: "replace", value: "val=$R0" }] },
    ],
  },
  "hi",
);
assert.equal(regRes.meta.ok, true);
assert.equal(decoder.decode(regRes.output), "val=hi");

// 6. Magic detection
const magicB64 = withWasmBytes("SGVsbG8sIFdvcmxkIQ==", (ptr, len) =>
  JSON.parse(decoder.decode(readAndFreeBuf(e.chef_magic(ptr, len)))),
);
assert.ok(magicB64.length >= 1 && magicB64[0].op === "from_base64");

const magicGz = withWasmBytes(nodeGz, (ptr, len) =>
  JSON.parse(decoder.decode(readAndFreeBuf(e.chef_magic(ptr, len)))),
);
assert.ok(magicGz.length >= 1 && magicGz[0].op === "gunzip");

// 7. Large 2 MiB buffer (forces wasm memory.grow)
const bigSize = 2 * 1024 * 1024;
const big = new Uint8Array(bigSize);
for (let i = 0; i < bigSize; i += 1) {
  big[i] = (i * 31 + (i >> 8)) & 0xff;
}
const bigSha = bake({ steps: [{ op: "sha256", enabled: true, args: [] }] }, big);
assert.equal(bigSha.meta.ok, true);
assert.equal(decoder.decode(bigSha.output), crypto.createHash("sha256").update(big).digest("hex"));

const bigRt = bake(
  {
    steps: [
      { op: "gzip", enabled: true, args: [{ key: "level", value: "1" }] },
      { op: "to_base64", enabled: true, args: [] },
      { op: "from_base64", enabled: true, args: [] },
      { op: "gunzip", enabled: true, args: [{ key: "max_mb", value: "16" }] },
    ],
  },
  big,
);
assert.equal(bigRt.meta.ok, true);
assert.equal(bigRt.output.length, big.length);
assert.ok(Buffer.from(bigRt.output).equals(Buffer.from(big)), "2 MiB WASM round-trip mismatch");

// 8. Double-free check & 200-iteration memory stability check
const h = e.chef_catalog();
assert.equal(e.chef_buf_free(h), 1);
assert.equal(e.chef_buf_free(h), 0);

const memBefore = e.memory.buffer.byteLength;
for (let i = 0; i < 200; i += 1) {
  const res = bake(
    { steps: [{ op: "to_base64", enabled: true, args: [] }, { op: "sha256", enabled: true, args: [] }] },
    sample,
  );
  assert.equal(res.meta.ok, true);
  const m = withWasmBytes(sample, (ptr, len) => readAndFreeBuf(e.chef_magic(ptr, len)));
  assert.ok(m.length >= 2);
}
const memAfter = e.memory.buffer.byteLength;
assert.equal(memAfter, memBefore, `WASM memory grew during steady-state loop: ${memBefore} -> ${memAfter}`);

console.log(
  `PASS: ${wasmPath} (${bytes.length} bytes, 0 imports, ${catalog.length} ops, 2 MiB grow + 200-iter leak check ok)`,
);
