import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const bin = path.resolve(process.argv[2] ?? "dist/bchef");
assert.ok(fs.existsSync(bin), `CLI binary not found: ${bin}`);

function run(cmd, args, input = undefined) {
  return spawnSync(cmd, args, {
    input,
    encoding: null,
    maxBuffer: 32 * 1024 * 1024,
  });
}

function bchef(args, input = undefined) {
  return run(bin, args, input);
}

// 1. Help & list
for (const flag of ["--help", "-h", "help"]) {
  const r = bchef([flag]);
  assert.equal(r.status, 0, `${flag} should exit 0`);
  assert.ok(r.stderr.toString().includes("BloodyChef"), `${flag} stderr missing title`);
}

const listRes = bchef(["list"]);
assert.equal(listRes.status, 0);
const listText = listRes.stdout.toString();
for (const id of [
  "to_base64",
  "from_base64",
  "to_hex",
  "from_hex",
  "sha256",
  "gzip",
  "gunzip",
  "json_pretty",
  "json_minify",
]) {
  assert.ok(listText.includes(id), `bchef list missing ${id}`);
}

// 2. Error paths return non-zero exit code
for (const badArgs of [
  [],
  ["unknown-op"],
  ["bake"],
  ["bake", "bad_op"],
  ["to-base64", "missing_equals"],
  ["to-base64", "-i"],
  ["to-base64", "-o"],
  ["to-base64", "-i", "/nonexistent/bloodychef-missing.bin"],
  ["from-hex", "extra=ignored"],
]) {
  const r = bchef(badArgs, badArgs[0] === "from-hex" ? Buffer.from("abc") : undefined);
  assert.equal(r.status, 1, `Expected exit 1 for ${JSON.stringify(badArgs)}, got ${r.status}`);
}

// 3. Stdin/stdout parity vs Linux native tools across fixtures
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bchef-cli-test-"));
try {
  const fixtures = [
    { name: "empty", buf: Buffer.alloc(0) },
    { name: "ascii", buf: Buffer.from("Hello, World!") },
    { name: "utf8", buf: Buffer.from("BloodyChef 🔥 日本語\nline2\tline3\n") },
    { name: "binary_128k", buf: crypto.randomBytes(128 * 1024) },
  ];

  for (const fx of fixtures) {
    const file = path.join(tmp, `${fx.name}.bin`);
    const outFile = path.join(tmp, `${fx.name}.out`);
    fs.writeFileSync(file, fx.buf);

    // base64 encode (stdin + -i/-o)
    const sysB64 = run("base64", ["-w0", file]);
    assert.equal(sysB64.status, 0);
    const cliB64 = bchef(["to-base64"], fx.buf);
    assert.equal(cliB64.status, 0);
    assert.ok(cliB64.stdout.equals(sysB64.stdout), `base64 encode mismatch on ${fx.name}`);

    const cliB64File = bchef(["to-base64", "-i", file, "-o", outFile]);
    assert.equal(cliB64File.status, 0);
    assert.ok(fs.readFileSync(outFile).equals(sysB64.stdout), `base64 -i/-o mismatch on ${fx.name}`);

    // base64 decode
    const cliB64d = bchef(["b64d"], sysB64.stdout);
    assert.equal(cliB64d.status, 0);
    assert.ok(cliB64d.stdout.equals(fx.buf), `base64 decode mismatch on ${fx.name}`);

    // hex round-trip
    const cliHex = bchef(["hex", "case=upper"], fx.buf);
    assert.equal(cliHex.status, 0);
    assert.equal(cliHex.stdout.toString(), fx.buf.toString("hex").toUpperCase());
    const cliHexd = bchef(["hexd"], cliHex.stdout);
    assert.equal(cliHexd.status, 0);
    assert.ok(cliHexd.stdout.equals(fx.buf), `hex decode mismatch on ${fx.name}`);

    // sha256 parity
    const sysSha = run("sha256sum", [file]).stdout.toString().trim().split(/\s+/)[0];
    const cliSha = bchef(["sha256"], fx.buf);
    assert.equal(cliSha.status, 0);
    assert.equal(cliSha.stdout.toString(), sysSha, `sha256 mismatch on ${fx.name}`);

    // gzip / gunzip interoperability with Linux gzip
    const cliGz = bchef(["gz", "level=6"], fx.buf);
    assert.equal(cliGz.status, 0);
    const sysUngz = run("gzip", ["-dc"], cliGz.stdout);
    assert.equal(sysUngz.status, 0);
    assert.ok(sysUngz.stdout.equals(fx.buf), `Linux gzip -dc failed on bchef output (${fx.name})`);

    const sysGz = run("gzip", ["-6", "-c", file]).stdout;
    const cliUngz = bchef(["ungz"], sysGz);
    assert.equal(cliUngz.status, 0);
    assert.ok(cliUngz.stdout.equals(fx.buf), `bchef ungz failed on Linux gzip output (${fx.name})`);
  }

  // 4. JSON parity vs jq
  const rawJson = Buffer.from('{  "a": 1, "b": [true, false, null, "hi  there"], "utf8": "🔥日本語"  }\n');
  const sysJq = run("jq", ["-c", "."], rawJson);
  assert.equal(sysJq.status, 0);
  const cliJq = bchef(["jq"], rawJson);
  assert.equal(cliJq.status, 0);
  assert.equal(cliJq.stdout.toString(), sysJq.stdout.toString().trim());

  const cliPretty = bchef(["jq-pretty", "indent=4"], cliJq.stdout);
  assert.equal(cliPretty.status, 0);
  assert.deepEqual(JSON.parse(cliPretty.stdout.toString()), JSON.parse(rawJson.toString()));

  // 5. Chained bake round-trip + --trace + category filter + fork + extra Linux tools
  const packed = bchef(["bake", "gzip level=6 | to_base64"], rawJson);
  assert.equal(packed.status, 0);
  const unpacked = bchef(["bake", "--trace", "from_base64 | gunzip | json_minify"], packed.stdout);
  assert.equal(unpacked.status, 0);
  assert.equal(unpacked.stdout.toString(), cliJq.stdout.toString());
  assert.ok(unpacked.stderr.toString().includes("[total]"));

  const listHash = bchef(["list", "--category", "Hashing"]);
  assert.equal(listHash.status, 0);
  assert.ok(listHash.stdout.toString().includes("blake3"));
  assert.ok(!listHash.stdout.toString().includes("to_base64"));

  const forked = bchef(["bake", "fork | to_base64"], Buffer.from("a\nb\nc"));
  assert.equal(forked.status, 0);
  assert.equal(forked.stdout.toString(), "YQ==\nYg==\nYw==");

  // Extra parity checks against Linux tools when installed
  const probeText = Buffer.from("BloodyChef cross-tool check!\n");
  for (const [op, cmd, args] of [
    ["md5", "md5sum", []],
    ["sha1", "sha1sum", []],
    ["sha512", "sha512sum", []],
    ["b2sum", "b2sum", []],
    ["b32", "base32", ["-w0"]],
  ]) {
    const sys = run(cmd, args, probeText);
    if (sys.status === 0 && !sys.error) {
      const want = sys.stdout.toString().trim().split(/\s+/)[0];
      const got = bchef([op], probeText);
      assert.equal(got.status, 0);
      assert.equal(got.stdout.toString(), want, `${op} mismatch vs ${cmd}`);
    }
  }

  // Zstd interop with Linux zstd
  const cliZst = bchef(["zstd"], probeText);
  assert.equal(cliZst.status, 0);
  const sysUnzst = run("zstd", ["-dc"], cliZst.stdout);
  if (sysUnzst.status === 0 && !sysUnzst.error) {
    assert.ok(sysUnzst.stdout.equals(probeText), "Linux zstd -dc failed on bchef zstd output");
  }

  // Standalone single-op binaries (when built)
  const distDir = path.dirname(bin);
  const b64Bin = path.join(distDir, "bchef-b64");
  if (fs.existsSync(b64Bin)) {
    const enc = run(b64Bin, [], probeText);
    assert.equal(enc.status, 0);
    const dec = run(b64Bin, ["-d"], enc.stdout);
    assert.equal(dec.status, 0);
    assert.ok(dec.stdout.equals(probeText), "bchef-b64 round-trip mismatch");
  }
  const hashBin = path.join(distDir, "bchef-hash");
  if (fs.existsSync(hashBin)) {
    const h = run(hashBin, ["--alg", "sha256"], probeText);
    assert.equal(h.status, 0);
    assert.equal(h.stdout.toString(), crypto.createHash("sha256").update(probeText).digest("hex"));
  }
  const gzBin = path.join(distDir, "bchef-gz");
  if (fs.existsSync(gzBin)) {
    const c = run(gzBin, ["-6"], probeText);
    assert.equal(c.status, 0);
    const d = run(gzBin, ["-d"], c.stdout);
    assert.equal(d.status, 0);
    assert.ok(d.stdout.equals(probeText), "bchef-gz round-trip mismatch");
  }
  const jsonBin = path.join(distDir, "bchef-json");
  if (fs.existsSync(jsonBin)) {
    const jm = run(jsonBin, [], rawJson);
    assert.equal(jm.status, 0);
    assert.equal(jm.stdout.toString(), cliJq.stdout.toString());
    const jp = run(jsonBin, ["--pretty", "--indent", "4"], jm.stdout);
    assert.equal(jp.status, 0);
    assert.deepEqual(JSON.parse(jp.stdout.toString()), JSON.parse(rawJson.toString()));
  }

  // 6. Magic subcommand
  const gzBuf = run("gzip", ["-c"], Buffer.from("hello magic")).stdout;
  const mGz = bchef(["magic"], gzBuf);
  assert.equal(mGz.status, 0);
  assert.ok(mGz.stdout.toString().includes("gunzip"));

  const mJson = bchef(["magic"], rawJson);
  assert.equal(mJson.status, 0);
  assert.ok(mJson.stdout.toString().includes("json_pretty"));

  const mB64 = bchef(["magic"], Buffer.from("SGVsbG8sIFdvcmxkIQ=="));
  assert.equal(mB64.status, 0);
  assert.ok(mB64.stdout.toString().includes("from_base64"));

  const mPlain = bchef(["magic"], Buffer.from("Just plain English text."));
  assert.equal(mPlain.status, 0);
  assert.ok(mPlain.stdout.toString().includes("No strong format detected"));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log(`PASS: ${bin} CLI parity, chained bake, magic, and error-path tests`);
