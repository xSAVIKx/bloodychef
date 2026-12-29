import { useState } from "preact/hooks";
import { CodeBlock } from "../components/CodeBlock";
import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";
import { CYBERCHEF_BARS, RUST_LINUX_BARS, type BarComparison } from "../lib/benchData";
import { GITHUB_URL, pageUrl } from "../lib/paths";
import { encodeRecipeHash, nextStepUid } from "../lib/storage";

interface ShowcaseRecipe {
  title: string;
  ops: string;
  description: string;
  steps: Array<{ op: string; args?: Array<{ key: string; value: string }> }>;
}

const SHOWCASE_RECIPES: ShowcaseRecipe[] = [
  {
    title: "JWT Inspector",
    ops: "jwt_decode",
    description: "Decode header, payload, and signature hex cleanly without leaving the browser.",
    steps: [{ op: "jwt_decode" }],
  },
  {
    title: "Base64 → Gunzip → JSON",
    ops: "from_base64 | gunzip | json_pretty",
    description: "Classic multi-step CyberChef chain running in one zero-copy WASM pipeline.",
    steps: [{ op: "from_base64" }, { op: "gunzip" }, { op: "json_pretty" }],
  },
  {
    title: "SHA-256 & BLAKE3",
    ops: "blake3",
    description: "Compute fast digests with pure Blood std.hash (pre-alpha, unaudited).",
    steps: [{ op: "blake3" }],
  },
  {
    title: "Mermaid → SVG Preview",
    ops: "mermaid_to_svg",
    description: "Render Mermaid diagrams to standalone SVG inside a sandboxed preview iframe.",
    steps: [{ op: "mermaid_to_svg", args: [{ key: "theme", value: "dark" }] }],
  },
  {
    title: "YAML → JSON → Minify",
    ops: "yaml_to_json | json_minify",
    description: "Convert YAML 1.2.2 configs and minify output in a single fast pass.",
    steps: [{ op: "yaml_to_json" }, { op: "json_minify" }],
  },
  {
    title: "Entropy & Byte Stats",
    ops: "count_stats",
    description: "Inspect byte count, printable ratio, and Shannon entropy for triage.",
    steps: [{ op: "count_stats" }],
  },
];

function recipeHref(steps: ShowcaseRecipe["steps"]): string {
  const hash = encodeRecipeHash(
    steps.map((s) => ({
      uid: nextStepUid(),
      op: s.op,
      enabled: true,
      breakpoint: false,
      args: s.args ?? [],
    })),
  );
  return `${pageUrl("app/")}${hash}`;
}

const INSTALL_SNIPPETS: Record<"unix" | "win" | "web", { label: string; code: string }> = {
  unix: {
    label: "Linux / macOS",
    code: `curl -fsSL https://blood-lang.org/install.sh | sh
git clone https://github.com/xSAVIKx/bloodychef.git
cd bloodychef
./scripts/build-tools.sh
echo -n '{"a":1,"b":[2,3]}' | ./dist/bchef bake "gzip | to_base64"`,
  },
  win: {
    label: "Windows (PowerShell)",
    code: `irm https://blood-lang.org/install.ps1 | iex
git clone https://github.com/xSAVIKx/bloodychef.git
cd bloodychef
blood build bloodychef.cli.main --release -o dist/bchef.exe
"Hello, Blood!" | .\\dist\\bchef.exe blake3`,
  },
  web: {
    label: "Local Web / PWA (Bun)",
    code: `git clone https://github.com/xSAVIKx/bloodychef.git
cd bloodychef
./scripts/build-wasm.sh
cd web && bun install && bun run dev`,
  },
};

function SpeedBarChart({ items }: { items: BarComparison[] }) {
  return (
    <div class="bar-list">
      {items.map((item) => {
        const max = Math.max(item.bloodMs, item.altMs);
        const bloodPct = Math.max(2, (item.bloodMs / max) * 100);
        const altPct = Math.max(2, (item.altMs / max) * 100);
        return (
          <div class="bar-item" key={item.label}>
            <div class="bar-head">
              <strong>{item.label}</strong>
              <span class="bar-badge">{item.speedupLabel}</span>
            </div>
            <div class="bar-tracks">
              <div class="bar-row">
                <span class="bar-label">BloodyChef</span>
                <div class="bar-track" aria-hidden="true">
                  <div class="bar-fill bar-fill-blood" style={`inline-size:${bloodPct.toFixed(1)}%`} />
                </div>
                <span class="bar-val">{item.bloodMs.toFixed(2)} ms</span>
              </div>
              <div class="bar-row bar-row-alt">
                <span class="bar-label">{item.altName}</span>
                <div class="bar-track" aria-hidden="true">
                  <div class="bar-fill bar-fill-alt" style={`inline-size:${altPct.toFixed(1)}%`} />
                </div>
                <span class="bar-val">{item.altMs.toFixed(2)} ms</span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function HomePage() {
  const [speedTab, setSpeedTab] = useState<"cc" | "rust">("cc");
  const [installTab, setInstallTab] = useState<"unix" | "win" | "web">("unix");

  return (
    <>
      <SiteHeader active="home" />
      <main class="page-main container">
        <section class="hero">
          <span class="hero-eyebrow">
            <span class="eyebrow-dot" aria-hidden="true" />
            <span>Pure Blood v0.0.26 · 0 unsafe · 0 WASM host imports</span>
          </span>
          <h1 class="hero-title">
            Data transformation at <span class="hero-title-accent">native speed</span>, on every device.
          </h1>
          <p class="hero-lead">
            BloodyChef is a mobile-first CyberChef-inspired workbench compiled from a single pure Blood engine
            into freestanding WebAssembly and native CLI binaries for Linux, macOS, and Windows.
          </p>
          <div class="hero-actions">
            <a class="site-btn site-btn-primary" href={pageUrl("app/")}>
              Launch Workbench →
            </a>
            <a class="site-btn" href={pageUrl("benchmarks/")}>
              Explore Benchmarks
            </a>
            <a class="site-btn" href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
              View Source on GitHub
            </a>
          </div>
        </section>

        <section class="metrics-grid" aria-label="Key metrics">
          <div class="metric-card">
            <span class="metric-value">102</span>
            <span class="metric-label">Ops across 9 categories</span>
          </div>
          <div class="metric-card">
            <span class="metric-value">97.4×</span>
            <span class="metric-label">Peak speedup vs CyberChef JS</span>
          </div>
          <div class="metric-card">
            <span class="metric-value">47.0×</span>
            <span class="metric-label">Peak speedup vs Rust uutils od</span>
          </div>
          <div class="metric-card">
            <span class="metric-value">0</span>
            <span class="metric-label">WASM imports &amp; unsafe blocks</span>
          </div>
          <div class="metric-card">
            <span class="metric-value">1.69 MiB</span>
            <span class="metric-label">Gzipped WASM (offline PWA)</span>
          </div>
        </section>

        <section class="section-block">
          <div class="section-head">
            <div>
              <h2 class="section-title">Speed Snapshot</h2>
              <p class="section-sub">
                Measured head-to-head against CyberChef JS v11.7.0 and Rust CLI tools on GitHub runners.
              </p>
            </div>
            <a class="text-link" href={pageUrl("benchmarks/")}>
              Full Linux, macOS &amp; Windows tables →
            </a>
          </div>

          <div class="site-tablist" role="tablist" aria-label="Speed comparison dataset">
            <button
              type="button"
              role="tab"
              class="site-tab"
              aria-selected={speedTab === "cc"}
              onClick={() => setSpeedTab("cc")}
            >
              WASM vs CyberChef JS
            </button>
            <button
              type="button"
              role="tab"
              class="site-tab"
              aria-selected={speedTab === "rust"}
              onClick={() => setSpeedTab("rust")}
            >
              Native vs Rust (Linux x64)
            </button>
          </div>

          <div class="site-tabpanel">
            <SpeedBarChart items={speedTab === "cc" ? CYBERCHEF_BARS.slice(0, 5) : RUST_LINUX_BARS.slice(0, 5)} />
          </div>
        </section>

        <section class="section-block">
          <div class="section-head">
            <div>
              <h2 class="section-title">Try a Recipe in the Workbench</h2>
              <p class="section-sub">
                Jump straight into the live offline-capable WASM demo with a preloaded pipeline.
              </p>
            </div>
            <a class="text-link" href={pageUrl("docs/#operations")}>
              Browse all 102 operations →
            </a>
          </div>

          <div class="cards-grid">
            {SHOWCASE_RECIPES.map((r) => (
              <a class="feature-card" href={recipeHref(r.steps)} key={r.title}>
                <span class="card-meta">{r.ops}</span>
                <h3>{r.title}</h3>
                <p>{r.description}</p>
                <span class="card-cta">Open in Workbench →</span>
              </a>
            ))}
          </div>
        </section>

        <section class="section-block">
          <div class="section-head">
            <div>
              <h2 class="section-title">Quick Start</h2>
              <p class="section-sub">Run locally as native binaries, standalone single-op tools, or an offline PWA.</p>
            </div>
            <a class="text-link" href={pageUrl("docs/")}>
              Read full docs →
            </a>
          </div>

          <div class="site-tablist" role="tablist" aria-label="Install platform">
            {(["unix", "win", "web"] as const).map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                class="site-tab"
                aria-selected={installTab === k}
                onClick={() => setInstallTab(k)}
              >
                {INSTALL_SNIPPETS[k].label}
              </button>
            ))}
          </div>

          <div class="site-tabpanel">
            <CodeBlock label={INSTALL_SNIPPETS[installTab].label} code={INSTALL_SNIPPETS[installTab].code} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
