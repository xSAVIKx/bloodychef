import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";

const isWin = process.platform === "win32";
const exeExt = isWin ? ".exe" : "";

const bin = path.resolve(process.argv[2] ?? `dist/bchef${exeExt}`);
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
const missingPath = path.join(os.tmpdir(), "bloodychef-definitely-missing.bin");
for (const badArgs of [
  [],
  ["unknown-op"],
  ["bake"],
  ["bake", "bad_op"],
  ["to-base64", "missing_equals"],
  ["to-base64", "-i"],
  ["to-base64", "-o"],
  ["to-base64", "-i", missingPath],
  ["from-hex", "extra=ignored"],
]) {
  const r = bchef(badArgs, badArgs[0] === "from-hex" ? Buffer.from("abc") : undefined);
  assert.equal(r.status, 1, `Expected exit 1 for ${JSON.stringify(badArgs)}, got ${r.status}`);
}

// 3. Stdin/stdout parity vs Node/Bun built-ins (plus opportunistic OS CLI cross-checks)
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

    const wantB64 = Buffer.from(fx.buf.toString("base64"));

    // base64 encode (stdin + -i/-o)
    const cliB64 = bchef(["to-base64"], fx.buf);
    assert.equal(cliB64.status, 0);
    assert.ok(cliB64.stdout.equals(wantB64), `base64 encode mismatch on ${fx.name}`);

    const cliB64File = bchef(["to-base64", "-i", file, "-o", outFile]);
    assert.equal(cliB64File.status, 0);
    assert.ok(fs.readFileSync(outFile).equals(wantB64), `base64 -i/-o mismatch on ${fx.name}`);

    if (!isWin) {
      const sysB64 = run("base64", ["-w0", file]);
      if (sysB64.status === 0 && !sysB64.error) {
        assert.ok(cliB64.stdout.equals(sysB64.stdout), `base64 mismatch vs OS base64 on ${fx.name}`);
      }
    }

    // base64 decode
    const cliB64d = bchef(["b64d"], wantB64);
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
    const wantSha = crypto.createHash("sha256").update(fx.buf).digest("hex");
    const cliSha = bchef(["sha256"], fx.buf);
    assert.equal(cliSha.status, 0);
    assert.equal(cliSha.stdout.toString(), wantSha, `sha256 mismatch on ${fx.name}`);

    if (!isWin) {
      const sysSha = run("sha256sum", [file]);
      if (sysSha.status === 0 && !sysSha.error) {
        const gotSys = sysSha.stdout.toString().trim().split(/\s+/)[0];
        assert.equal(cliSha.stdout.toString(), gotSys, `sha256 mismatch vs sha256sum on ${fx.name}`);
      }
    }

    // gzip / gunzip interoperability with zlib (and OS gzip when available)
    const cliGz = bchef(["gz", "level=6"], fx.buf);
    assert.equal(cliGz.status, 0);
    assert.ok(zlib.gunzipSync(cliGz.stdout).equals(fx.buf), `zlib gunzip failed on bchef output (${fx.name})`);

    const nodeGz = zlib.gzipSync(fx.buf, { level: 6 });
    const cliUngz = bchef(["ungz"], nodeGz);
    assert.equal(cliUngz.status, 0);
    assert.ok(cliUngz.stdout.equals(fx.buf), `bchef ungz failed on zlib gzip output (${fx.name})`);

    if (!isWin) {
      const sysUngz = run("gzip", ["-dc"], cliGz.stdout);
      if (sysUngz.status === 0 && !sysUngz.error) {
        assert.ok(sysUngz.stdout.equals(fx.buf), `OS gzip -dc failed on bchef output (${fx.name})`);
      }
    }
  }

  // 4. JSON parity vs JSON.stringify/parse (and jq when available)
  const rawJson = Buffer.from('{  "a": 1, "b": [true, false, null, "hi  there"], "utf8": "🔥日本語"  }\n');
  const wantJson = JSON.stringify(JSON.parse(rawJson.toString()));
  const cliJq = bchef(["jq"], rawJson);
  assert.equal(cliJq.status, 0);
  assert.equal(cliJq.stdout.toString(), wantJson);

  if (!isWin) {
    const sysJq = run("jq", ["-c", "."], rawJson);
    if (sysJq.status === 0 && !sysJq.error) {
      assert.equal(cliJq.stdout.toString(), sysJq.stdout.toString().trim());
    }
  }

  const cliPretty = bchef(["jq-pretty", "indent=4"], cliJq.stdout);
  assert.equal(cliPretty.status, 0);
  assert.deepEqual(JSON.parse(cliPretty.stdout.toString()), JSON.parse(rawJson.toString()));

  // 5. Chained bake round-trip + --trace + category filter + fork + extra hash parity
  const packed = bchef(["bake", "gzip level=6 | to_base64"], rawJson);
  assert.equal(packed.status, 0);
  const unpacked = bchef(["bake", "--trace", "from_base64 | gunzip | json_minify"], packed.stdout);
  assert.equal(unpacked.status, 0);
  assert.equal(unpacked.stdout.toString(), wantJson);
  assert.ok(unpacked.stderr.toString().includes("[total]"));

  const listHash = bchef(["list", "--category", "Hashing"]);
  assert.equal(listHash.status, 0);
  assert.ok(listHash.stdout.toString().includes("blake3"));
  assert.ok(!listHash.stdout.toString().includes("to_base64"));

  const forked = bchef(["bake", "fork | to_base64"], Buffer.from("a\nb\nc"));
  assert.equal(forked.status, 0);
  assert.equal(forked.stdout.toString(), "YQ==\nYg==\nYw==");

  // Extra parity checks against crypto built-ins
  const probeText = Buffer.from("BloodyChef cross-tool check!\n");
  for (const [op, nodeAlg] of [
    ["md5", "md5"],
    ["sha1", "sha1"],
    ["sha512", "sha512"],
  ]) {
    const got = bchef([op], probeText);
    assert.equal(got.status, 0);
    assert.equal(got.stdout.toString(), crypto.createHash(nodeAlg).update(probeText).digest("hex"), `${op} mismatch`);
  }

  // Opportunistic OS CLI checks
  if (!isWin) {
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

    const cliZst = bchef(["zstd"], probeText);
    assert.equal(cliZst.status, 0);
    const sysUnzst = run("zstd", ["-dc"], cliZst.stdout);
    if (sysUnzst.status === 0 && !sysUnzst.error) {
      assert.ok(sysUnzst.stdout.equals(probeText), "OS zstd -dc failed on bchef zstd output");
    }
  }

  // Standalone single-op binaries (when built)
  const distDir = path.dirname(bin);
  const b64Bin = path.join(distDir, `bchef-b64${exeExt}`);
  if (fs.existsSync(b64Bin)) {
    const enc = run(b64Bin, [], probeText);
    assert.equal(enc.status, 0);
    const dec = run(b64Bin, ["-d"], enc.stdout);
    assert.equal(dec.status, 0);
    assert.ok(dec.stdout.equals(probeText), "bchef-b64 round-trip mismatch");
  }
  const hashBin = path.join(distDir, `bchef-hash${exeExt}`);
  if (fs.existsSync(hashBin)) {
    const h = run(hashBin, ["--alg", "sha256"], probeText);
    assert.equal(h.status, 0);
    assert.equal(h.stdout.toString(), crypto.createHash("sha256").update(probeText).digest("hex"));
  }
  const gzBin = path.join(distDir, `bchef-gz${exeExt}`);
  if (fs.existsSync(gzBin)) {
    const c = run(gzBin, ["-6"], probeText);
    assert.equal(c.status, 0);
    const d = run(gzBin, ["-d"], c.stdout);
    assert.equal(d.status, 0);
    assert.ok(d.stdout.equals(probeText), "bchef-gz round-trip mismatch");
  }
  const jsonBin = path.join(distDir, `bchef-json${exeExt}`);
  if (fs.existsSync(jsonBin)) {
    const jm = run(jsonBin, [], rawJson);
    assert.equal(jm.status, 0);
    assert.equal(jm.stdout.toString(), wantJson);
    const jp = run(jsonBin, ["--pretty", "--indent", "4"], jm.stdout);
    assert.equal(jp.status, 0);
    assert.deepEqual(JSON.parse(jp.stdout.toString()), JSON.parse(rawJson.toString()));
  }

  // 6. Magic subcommand
  const gzBuf = zlib.gzipSync(Buffer.from("hello magic"));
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

  // 7. --version and help <op>
  const ver = bchef(["--version"]);
  assert.equal(ver.status, 0);
  assert.match(ver.stdout.toString(), /^bchef \d+\.\d+\.\d+ \(102 ops, pure Blood\)/);

  const helpChk = bchef(["help", "checksum"]);
  assert.equal(helpChk.status, 0);
  assert.ok(helpChk.stdout.toString().includes("Checksum (checksum)"));
  assert.ok(helpChk.stdout.toString().includes("crc32|crc32c|adler32|fnv1a64|xxh64"));

  const helpAlias = bchef(["help", "b64"]);
  assert.equal(helpAlias.status, 0);
  assert.ok(helpAlias.stdout.toString().includes("To Base64 (to_base64)"));

  const helpBad = bchef(["help", "definitely_not_an_op"]);
  assert.notEqual(helpBad.status, 0);

  // 8. Streamed CLI ops parity (multi-chunk > 256 KiB vs core bake)
  const chunkLine = Buffer.from("Hello BloodyChef 0123456789! Quick brown fox\t\r\njumps.\n");
  const repeats = Math.ceil((300 * 1024) / chunkLine.length);
  const bigText = Buffer.concat(Array.from({ length: repeats }, () => chunkLine)).subarray(0, 300 * 1024);
  const bigFile = path.join(tmp, "stream_300k.bin");
  fs.writeFileSync(bigFile, bigText);

  const streamOps = [
    ["checksum", "alg=fnv1a64"],
    ["checksum", "alg=xxh64"],
    ["rot13"],
    ["change_case", "mode=upper"],
    ["change_case", "mode=swap"],
    ["bit_shift", "mode=rol", "amount=3"],
    ["count_stats"],
    ["to_binary", "delimiter=space"],
    ["to_binary", "delimiter=none"],
    ["hex_dump", "width=16"],
    ["hex_dump", "width=32"],
  ];
  for (const args of streamOps) {
    const streamed = bchef([...args, "-i", bigFile]);
    assert.equal(streamed.status, 0, `streamed ${args.join(" ")} failed`);
    const baked = bchef(["bake", args.join(" "), "-i", bigFile]);
    assert.equal(baked.status, 0, `bake ${args.join(" ")} failed`);
    assert.ok(streamed.stdout.equals(baked.stdout), `stream==bake mismatch for ${args.join(" ")}`);
  }

  // from_binary round-trip across >256 KiB (from 36 KiB raw -> ~324 KiB spaced binary)
  const binRaw = crypto.randomBytes(36 * 1024);
  const binSpaced = bchef(["to_binary", "delimiter=space"], binRaw);
  assert.equal(binSpaced.status, 0);
  const binSpFile = path.join(tmp, "stream_bin.txt");
  fs.writeFileSync(binSpFile, binSpaced.stdout);
  const fbStream = bchef(["from_binary", "-i", binSpFile]);
  assert.equal(fbStream.status, 0);
  assert.ok(fbStream.stdout.equals(binRaw), "from_binary >256 KiB mismatch");

  // from_hex with 0x split across exact offset 262143/262144
  const hexPrefix = Buffer.from("0xDE:0Xad, be-ef\t\r\n");
  const hexPadLen = 262143 - hexPrefix.length;
  const hexMixed = Buffer.concat([
    hexPrefix,
    Buffer.from("ab".repeat(hexPadLen / 2)),
    Buffer.from("0xCA:0XFE-01,02\n0x00"),
  ]);
  assert.equal(hexMixed.subarray(262143, 262145).toString(), "0x");
  const hexFile = path.join(tmp, "stream_hex_bnd.txt");
  fs.writeFileSync(hexFile, hexMixed);
  const fhStream = bchef(["from_hex", "-i", hexFile]);
  const fhBake = bchef(["bake", "from_hex", "-i", hexFile]);
  assert.equal(fhStream.status, 0);
  assert.equal(fhBake.status, 0);
  assert.ok(fhStream.stdout.equals(fhBake.stdout), "from_hex boundary 0x split mismatch");

  // from_base64 & from_base32 MIME-wrapped (76-char lines) > 256 KiB
  const b64Raw = crypto.randomBytes(210 * 1024);
  const b64Mime = b64Raw.toString("base64").replace(/.{76}/g, "$&\n") + "\n";
  const b64File = path.join(tmp, "stream_b64_mime.txt");
  fs.writeFileSync(b64File, b64Mime);
  const fb64Stream = bchef(["from_base64", "-i", b64File]);
  assert.equal(fb64Stream.status, 0);
  assert.ok(fb64Stream.stdout.equals(b64Raw), "from_base64 MIME >256 KiB mismatch");

  const b32RawFile = path.join(tmp, "stream_b32_raw.bin");
  fs.writeFileSync(b32RawFile, crypto.randomBytes(170 * 1024));
  const b32Got = bchef(["to_base32", "-i", b32RawFile]);
  assert.equal(b32Got.status, 0);
  const b32Mime = b32Got.stdout.toString().replace(/.{76}/g, "$&\n") + "\n";
  const b32File = path.join(tmp, "stream_b32_mime.txt");
  fs.writeFileSync(b32File, b32Mime);
  const fb32Stream = bchef(["from_base32", "-i", b32File]);
  assert.equal(fb32Stream.status, 0);
  assert.ok(fb32Stream.stdout.equals(fs.readFileSync(b32RawFile)), "from_base32 MIME >256 KiB mismatch");
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log(`PASS: ${bin} (${process.platform}/${process.arch}) CLI parity, chained bake, magic, and error-path tests`);
