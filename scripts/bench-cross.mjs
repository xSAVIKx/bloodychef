import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";

const isWin = process.platform === "win32";
const exeExt = isWin ? ".exe" : "";
const nullSink = isWin ? "NUL" : "/dev/null";
const ROOT = path.resolve(import.meta.dirname ?? path.dirname(new URL(import.meta.url).pathname), "..");

// Parse --out <file>
let outFile = null;
for (let i = 2; i < process.argv.length; i += 1) {
  if (process.argv[i] === "--out" && i + 1 < process.argv.length) {
    outFile = path.resolve(process.argv[i + 1]);
    i += 1;
  }
}

function quoteArg(arg) {
  if (isWin) {
    if (/^[A-Za-z0-9_~./:\\=-]+$/.test(arg)) return arg;
    return `"${arg.replace(/"/g, '\\"')}"`;
  }
  if (/^[A-Za-z0-9_./:=+-]+$/.test(arg)) return arg;
  return `'${arg.replace(/'/g, `'\\''`)}'`;
}

function cmdStr(bin, args) {
  const inner = `${[bin, ...args].map(quoteArg).join(" ")} > ${nullSink}`;
  // cmd.exe /C strips outer quotes when a command starts with '"' and has >2 quotes.
  if (isWin && inner.startsWith('"')) {
    return `"${inner}"`;
  }
  return inner;
}

function hasExe(binPath) {
  if (binPath.includes(path.sep) || (isWin && binPath.includes("/"))) {
    return fs.existsSync(binPath);
  }
  const r = spawnSync(binPath, ["--version"], { stdio: "ignore" });
  return !r.error;
}

function probe(bin, args, input = undefined) {
  const r = spawnSync(bin, args, {
    input,
    stdio: input === undefined ? "ignore" : ["pipe", "ignore", "ignore"],
    timeout: 10000,
  });
  return !r.error && r.status === 0;
}

// Detect uutils/coreutils (supports multicall binary OR directory like brew .../libexec/uubin)
function detectUutils() {
  const envVal = process.env.UU_COREUTILS;
  if (envVal && fs.existsSync(envVal)) {
    if (fs.statSync(envVal).isDirectory()) {
      return { kind: "dir", path: envVal };
    }
    return { kind: "multicall", path: envVal };
  }
  const mc = spawnSync("coreutils", ["--version"], { encoding: "utf8" });
  if (!mc.error && mc.status === 0 && /uutils|coreutils/i.test(`${mc.stdout}${mc.stderr}`)) {
    return { kind: "multicall", path: "coreutils" };
  }
  if (!isWin) {
    const brew = spawnSync("brew", ["--prefix", "uutils-coreutils"], { encoding: "utf8" });
    if (!brew.error && brew.status === 0) {
      const dir = path.join(brew.stdout.trim(), "libexec", "uubin");
      if (fs.existsSync(dir)) return { kind: "dir", path: dir };
    }
  }
  return null;
}

const uu = detectUutils();
function uuCmd(tool, args) {
  if (!uu) return null;
  if (uu.kind === "dir") {
    const p = path.join(uu.path, `${tool}${exeExt}`);
    if (!fs.existsSync(p)) return null;
    return { bin: p, args };
  }
  return { bin: uu.path, args: [tool, ...args] };
}

function getVersion(bin, args = ["--version"]) {
  const r = spawnSync(bin, args, { encoding: "utf8", timeout: 5000 });
  if (r.error || r.status !== 0) return null;
  return `${r.stdout}${r.stderr}`.trim().split(/\r?\n/)[0]?.slice(0, 80) ?? null;
}

const bchefBin = path.join(ROOT, "dist", `bchef${exeExt}`);
const bchefB64 = path.join(ROOT, "dist", `bchef-b64${exeExt}`);
const bchefGz = path.join(ROOT, "dist", `bchef-gz${exeExt}`);
const bchefHash = path.join(ROOT, "dist", `bchef-hash${exeExt}`);
const bchefJson = path.join(ROOT, "dist", `bchef-json${exeExt}`);

if (!fs.existsSync(bchefBin)) {
  console.error(`Missing ${bchefBin}`);
  process.exit(1);
}
if (!hasExe("hyperfine")) {
  console.error("hyperfine not found in PATH");
  process.exit(1);
}

// Generate deterministic fixtures
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bchef-bench-cross-"));
try {
  const line = Buffer.from("BloodyChef fast native vs Rust vs C benchmark 0123456789abcdef\n");
  const reps4m = Math.floor((4 * 1024 * 1024) / line.length) + 1;
  const buf4m = Buffer.concat(Array.from({ length: reps4m }, () => line)).subarray(0, 4 * 1024 * 1024);
  const f4m = path.join(tmp, "data_4m.txt");
  fs.writeFileSync(f4m, buf4m);

  const f1m = path.join(tmp, "data_1m.txt");
  fs.writeFileSync(f1m, buf4m.subarray(0, 1024 * 1024));

  const fB64 = path.join(tmp, "data_4m.b64");
  fs.writeFileSync(fB64, buf4m.toString("base64"));

  const gz4m = zlib.gzipSync(buf4m, { level: 6 });
  const fGz = path.join(tmp, "data_4m.gz");
  fs.writeFileSync(fGz, gz4m);

  const f32m = path.join(tmp, "data_32m.txt");
  fs.writeFileSync(f32m, Buffer.concat(Array.from({ length: 8 }, () => buf4m)));
  const f32mGz = path.join(tmp, "data_32m.gz");
  fs.writeFileSync(f32mGz, zlib.gzipSync(fs.readFileSync(f32m), { level: 6 }));

  // Deterministic ~2 MiB JSON
  const rows = [];
  for (let i = 0; i < 18000; i += 1) {
    rows.push({
      id: i,
      name: `item_${i}`,
      ok: i % 2 === 0,
      score: ((i * 73) % 1000) / 10,
      tags: ["a", "b", "c"],
    });
  }
  const fJson = path.join(tmp, "data_2m.json");
  fs.writeFileSync(fJson, JSON.stringify(rows, null, 2));

  // Optional zstd fixture
  const fZst = path.join(tmp, "data_4m.zst");
  const hasZstd = !isWin && probe("zstd", ["-q", "-f", "-o", fZst, f4m]);

  // Detect OS GNU/BSD tools (skip GNU-specific probes on Windows unless present)
  const hasGnuBase64 = !isWin && probe("base64", ["-w0", f1m]);
  const hasGnuBase32 = !isWin && probe("base32", ["-w0", f1m]);
  const hasSha256sum = !isWin && probe("sha256sum", [f1m]);
  const hasShasum = !isWin && !hasSha256sum && probe("shasum", ["-a", "256", f1m]);
  const hasSha1sum = !isWin && probe("sha1sum", [f1m]);
  const hasSha512sum = !isWin && probe("sha512sum", [f1m]);
  const hasMd5sum = !isWin && probe("md5sum", [f1m]);
  const hasB2sum = !isWin && probe("b2sum", [f1m]);
  const hasGnuOd = !isWin && probe("od", ["-Ax", "-tx1", "-v", path.join(tmp, "data_1m.txt")]);
  const hasGzip = !isWin && probe("gzip", ["-dc", fGz]);
  const hasJq = probe("jq", ["-c", ".", fJson]);
  const hasJaq = probe("jaq", ["-c", ".", fJson]);
  const hasB3sum = probe("b3sum", [f1m]);
  const hasB3sum1t = hasB3sum && probe("b3sum", ["--num-threads", "1", f1m]);
  const hasRg = probe("rg", ["-o", "0123[0-9a-f]+", f1m]);

  // Build matchup definitions
  function makeTool(label, group, bin, args) {
    if (!bin) return null;
    const r = spawnSync(bin, args, { stdio: ["ignore", "ignore", "pipe"], timeout: 10000, encoding: "utf8" });
    if (r.error || r.status !== 0) {
      if (process.env.BENCH_DEBUG || group === "rust") {
        console.error(`SKIP ${label}: status=${r.status} err=${r.error?.message ?? ""} stderr=${(r.stderr ?? "").trim().slice(0, 120)}`);
      }
      return null;
    }
    return { label, group, cmd: cmdStr(bin, args) };
  }
  function makeUuTool(label, tool, args) {
    const spec = uuCmd(tool, args);
    if (!spec) return null;
    return makeTool(label, "rust", spec.bin, spec.args);
  }

  const matchups = [
    {
      name: "Base64 Encode (4 MiB)",
      warmup: 3,
      runs: 10,
      tools: [
        makeTool("bchef", "blood", bchefBin, ["to-base64", "-i", f4m]),
        fs.existsSync(bchefB64) ? makeTool("bchef-b64", "blood-tool", bchefB64, ["-i", f4m]) : null,
        makeUuTool("uutils base64", "base64", ["-w0", f4m]),
        hasGnuBase64 ? makeTool("GNU base64", "c", "base64", ["-w0", f4m]) : null,
      ],
    },
    {
      name: "Base64 Decode (4 MiB)",
      warmup: 3,
      runs: 10,
      tools: [
        makeTool("bchef", "blood", bchefBin, ["from-base64", "-i", fB64]),
        makeUuTool("uutils base64 -d", "base64", ["-d", fB64]),
        hasGnuBase64 ? makeTool("GNU base64 -d", "c", "base64", ["-d", fB64]) : null,
      ],
    },
    {
      name: "Base32 Encode (4 MiB)",
      warmup: 3,
      runs: 10,
      tools: [
        makeTool("bchef", "blood", bchefBin, ["to-base32", "-i", f4m]),
        makeUuTool("uutils base32", "base32", ["-w0", f4m]),
        hasGnuBase32 ? makeTool("GNU base32", "c", "base32", ["-w0", f4m]) : null,
      ],
    },
    {
      name: "SHA-256 (4 MiB)",
      warmup: 3,
      runs: 10,
      tools: [
        makeTool("bchef", "blood", bchefBin, ["sha256", "-i", f4m]),
        fs.existsSync(bchefHash) ? makeTool("bchef-hash", "blood-tool", bchefHash, ["--alg", "sha256", "-i", f4m]) : null,
        makeUuTool("uutils sha256sum", "sha256sum", [f4m]),
        hasSha256sum ? makeTool("GNU sha256sum", "c", "sha256sum", [f4m]) : null,
        hasShasum ? makeTool("shasum -a 256", "c", "shasum", ["-a", "256", f4m]) : null,
      ],
    },
    {
      name: "SHA-1 (4 MiB)",
      warmup: 3,
      runs: 10,
      tools: [
        makeTool("bchef", "blood", bchefBin, ["sha1", "-i", f4m]),
        makeUuTool("uutils sha1sum", "sha1sum", [f4m]),
        hasSha1sum ? makeTool("GNU sha1sum", "c", "sha1sum", [f4m]) : null,
      ],
    },
    {
      name: "SHA-512 (4 MiB)",
      warmup: 3,
      runs: 10,
      tools: [
        makeTool("bchef", "blood", bchefBin, ["sha512", "-i", f4m]),
        makeUuTool("uutils sha512sum", "sha512sum", [f4m]),
        hasSha512sum ? makeTool("GNU sha512sum", "c", "sha512sum", [f4m]) : null,
      ],
    },
    {
      name: "MD5 (4 MiB)",
      warmup: 3,
      runs: 10,
      tools: [
        makeTool("bchef", "blood", bchefBin, ["md5", "-i", f4m]),
        makeUuTool("uutils md5sum", "md5sum", [f4m]),
        hasMd5sum ? makeTool("GNU md5sum", "c", "md5sum", [f4m]) : null,
      ],
    },
    {
      name: "BLAKE2b (4 MiB)",
      warmup: 3,
      runs: 10,
      tools: [
        makeTool("bchef", "blood", bchefBin, ["blake2b", "-i", f4m]),
        makeUuTool("uutils b2sum", "b2sum", [f4m]),
        hasB2sum ? makeTool("GNU b2sum", "c", "b2sum", [f4m]) : null,
      ],
    },
    {
      name: "BLAKE3 (4 MiB)",
      warmup: 3,
      runs: 10,
      tools: [
        makeTool("bchef", "blood", bchefBin, ["blake3", "-i", f4m]),
        fs.existsSync(bchefHash) ? makeTool("bchef-hash", "blood-tool", bchefHash, ["--alg", "blake3", "-i", f4m]) : null,
        hasB3sum1t ? makeTool("b3sum (1T)", "rust", "b3sum", ["--num-threads", "1", f4m]) : null,
        hasB3sum ? makeTool("b3sum (MT)", "rust-mt", "b3sum", [f4m]) : null,
      ],
    },
    {
      name: "JSON Minify (~2 MiB)",
      warmup: 3,
      runs: 10,
      tools: [
        makeTool("bchef", "blood", bchefBin, ["json-minify", "-i", fJson]),
        fs.existsSync(bchefJson) ? makeTool("bchef-json", "blood-tool", bchefJson, ["-i", fJson]) : null,
        hasJaq ? makeTool("jaq -c .", "rust", "jaq", ["-c", ".", fJson]) : null,
        hasJq ? makeTool("jq -c .", "c", "jq", ["-c", ".", fJson]) : null,
      ],
    },
    {
      name: "Regex Match (4 MiB)",
      warmup: 3,
      runs: 10,
      tools: [
        makeTool("bchef", "blood", bchefBin, ["regex-match", "pattern=0123[0-9a-f]+", "-i", f4m]),
        hasRg ? makeTool("rg -o", "rust", "rg", ["-o", "0123[0-9a-f]+", f4m]) : null,
      ],
    },
    {
      name: "Hex Dump (1 MiB)",
      warmup: 2,
      runs: 7,
      tools: [
        makeTool("bchef", "blood", bchefBin, ["hex-dump", "-i", f1m]),
        makeUuTool("uutils od", "od", ["-Ax", "-tx1", "-v", f1m]),
        hasGnuOd ? makeTool("GNU od", "c", "od", ["-Ax", "-tx1", "-v", f1m]) : null,
      ],
    },
    {
      name: "Gzip -6 Compress (4 MiB)",
      warmup: 3,
      runs: 10,
      tools: [
        makeTool("bchef", "blood", bchefBin, ["gzip", "level=6", "-i", f4m]),
        fs.existsSync(bchefGz) ? makeTool("bchef-gz -6", "blood-tool", bchefGz, ["-6", "-i", f4m]) : null,
        hasGzip ? makeTool("gzip -6", "c", "gzip", ["-6", "-c", f4m]) : null,
      ],
    },
    {
      name: "Gunzip Decompress (4 MiB)",
      warmup: 3,
      runs: 10,
      tools: [
        makeTool("bchef", "blood", bchefBin, ["gunzip", "-i", fGz]),
        fs.existsSync(bchefGz) ? makeTool("bchef-gz -d", "blood-tool", bchefGz, ["-d", "-i", fGz]) : null,
        hasGzip ? makeTool("gzip -dc", "c", "gzip", ["-dc", fGz]) : null,
      ],
    },
    {
      name: "Zstd Compress (4 MiB)",
      warmup: 3,
      runs: 10,
      tools: [
        makeTool("bchef", "blood", bchefBin, ["zstd", "-i", f4m]),
        hasZstd ? makeTool("zstd -c", "c", "zstd", ["-c", f4m]) : null,
      ],
    },
    {
      name: "Zstd Decompress (4 MiB)",
      warmup: 3,
      runs: 10,
      tools: [
        hasZstd ? makeTool("bchef", "blood", bchefBin, ["unzstd", "-i", fZst]) : null,
        hasZstd ? makeTool("zstd -dc", "c", "zstd", ["-dc", fZst]) : null,
      ],
    },
    {
      name: "Base64 Encode (32 MiB)",
      warmup: 2,
      runs: 5,
      tools: [
        makeTool("bchef", "blood", bchefBin, ["to-base64", "-i", f32m]),
        makeUuTool("uutils base64", "base64", ["-w0", f32m]),
        hasGnuBase64 ? makeTool("GNU base64", "c", "base64", ["-w0", f32m]) : null,
      ],
    },
    {
      name: "Gunzip Decompress (32 MiB)",
      warmup: 2,
      runs: 5,
      tools: [
        makeTool("bchef", "blood", bchefBin, ["gunzip", "-i", f32mGz]),
        hasGzip ? makeTool("gzip -dc", "c", "gzip", ["-dc", f32mGz]) : null,
      ],
    },
  ];

  const lines = [];
  const cpuModel = os.cpus()[0]?.model?.trim() || "unknown CPU";
  lines.push(`# BloodyChef Cross-Platform Benchmarks — \`${process.platform}/${process.arch}\``);
  lines.push("");
  lines.push(`- **CPU:** ${cpuModel} (${os.cpus().length} logical cores)`);
  lines.push(`- **Blood:** ${getVersion("blood") ?? "unknown"}`);
  lines.push(`- **hyperfine:** ${getVersion("hyperfine") ?? "unknown"}`);
  if (uu) {
    const uv = uu.kind === "dir" ? getVersion(path.join(uu.path, `base64${exeExt}`)) : getVersion(uu.path);
    lines.push(`- **uutils/coreutils (Rust):** ${uv ?? uu.path}`);
  }
  if (hasJaq) lines.push(`- **jaq (Rust):** ${getVersion("jaq") ?? "installed"}`);
  if (hasB3sum) lines.push(`- **b3sum (Rust):** ${getVersion("b3sum") ?? "installed"}`);
  if (hasRg) lines.push(`- **ripgrep (Rust):** ${getVersion("rg") ?? "installed"}`);
  lines.push("");
  lines.push("| Workload | `bchef` (Blood) | Rust Alternative | C / OS Alternative | vs Rust | vs C / OS |");
  lines.push("|---|---:|---:|---:|---:|---:|");

  const fmtMs = (s) => `${(s * 1000).toFixed(2)} ms`;
  const fmtRatio = (bSec, otherSec) => {
    if (bSec == null || otherSec == null) return "—";
    if (bSec <= otherSec) return `**${(otherSec / bSec).toFixed(2)}× faster**`;
    return `${(bSec / otherSec).toFixed(2)}× slower`;
  };

  let ranCount = 0;
  for (const m of matchups) {
    const active = m.tools.filter(Boolean);
    if (active.length < 2) continue;
    const jsonPath = path.join(tmp, `res-${m.name.replace(/[^a-z0-9]+/gi, "_")}.json`);
    const hfArgs = [
      "--shell=default",
      "--warmup",
      String(m.warmup),
      "--runs",
      String(m.runs),
      "--export-json",
      jsonPath,
    ];
    for (const t of active) {
      hfArgs.push("-n", t.label, t.cmd);
    }
    const r = spawnSync("hyperfine", hfArgs, { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
    if (r.status !== 0 || !fs.existsSync(jsonPath)) {
      console.error(`WARN: hyperfine failed for ${m.name}: ${r.stderr}`);
      continue;
    }
    const data = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
    const byLabel = new Map();
    for (const res of data.results) {
      const key = res.name ?? res.command;
      const mean = res.summary?.time_wall_clock?.mean ?? res.mean;
      if (key && typeof mean === "number") {
        byLabel.set(key, mean);
      }
    }
    const bloodTool = active.find((t) => t.group === "blood");
    const bloodAlt = active.find((t) => t.group === "blood-tool");
    const rustTool = active.find((t) => t.group === "rust");
    const rustMt = active.find((t) => t.group === "rust-mt");
    const cTool = active.find((t) => t.group === "c");

    const bSec = bloodTool ? byLabel.get(bloodTool.label) : null;
    const bAltSec = bloodAlt ? byLabel.get(bloodAlt.label) : null;
    const rSec = rustTool ? byLabel.get(rustTool.label) : null;
    const rMtSec = rustMt ? byLabel.get(rustMt.label) : null;
    const cSec = cTool ? byLabel.get(cTool.label) : null;

    const bloodCell = [
      bSec != null ? `\`${fmtMs(bSec)}\`` : "",
      bAltSec != null ? `(${bloodAlt.label}: \`${fmtMs(bAltSec)}\`)` : "",
    ]
      .filter(Boolean)
      .join(" ");

    const rustCell = [
      rSec != null ? `${rustTool.label}: \`${fmtMs(rSec)}\`` : "",
      rMtSec != null ? `${rustMt.label}: \`${fmtMs(rMtSec)}\`` : "",
    ]
      .filter(Boolean)
      .join(" / ") || "—";

    const cCell = cSec != null ? `${cTool.label}: \`${fmtMs(cSec)}\`` : "—";

    lines.push(
      `| ${m.name} | ${bloodCell} | ${rustCell} | ${cCell} | ${fmtRatio(bSec, rSec)} | ${fmtRatio(bSec, cSec)} |`,
    );
    ranCount += 1;
  }

  if (ranCount === 0) {
    console.error("ERROR: no benchmark matchups succeeded!");
    process.exit(1);
  }
  const hasAnyTiming = lines.some((l) => l.includes(" ms`"));
  if (!hasAnyTiming) {
    console.error("ERROR: hyperfine ran but parsed 0 timing entries (check JSON schema)!");
    process.exit(1);
  }

  const md = lines.join("\n") + "\n";
  process.stdout.write(md);
  if (outFile) {
    fs.writeFileSync(outFile, md);
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + "\n");
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
