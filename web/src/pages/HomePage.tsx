import { useState } from "preact/hooks";
import { CodeBlock } from "../components/CodeBlock";
import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";
import { CYBERCHEF_BARS, RUST_LINUX_BARS, type BarComparison } from "../lib/benchData";
import { SHOWCASE_RECIPES } from "../lib/examples";
import { GITHUB_URL, pageUrl } from "../lib/paths";

function recipeHref(slug: string): string {
  return `${pageUrl("app/")}#demo=recipe:${encodeURIComponent(slug)}`;
}

const INSTALL_SNIPPETS: Record<"unix" | "win" | "web", { label: string; code: string }> = {
  unix: {
    label: "Linux / macOS",
    code: `# Shell installer (SHA-256 verified)
curl -fsSL https://xsavikx.github.io/bloodychef/install.sh | sh

# Or Homebrew (macOS arm64 / Linux x86_64)
brew install xsavikx/tap/bloodychef

echo -n '{"a":1,"b":[2,3]}' | bchef bake "gzip | to_base64"`,
  },
  win: {
    label: "Windows (PowerShell)",
    code: `# PowerShell installer (SHA-256 verified)
irm https://xsavikx.github.io/bloodychef/install.ps1 | iex

"Hello, BloodyChef!" | bchef blake3`,
  },
  web: {
    label: "Build from Source / PWA",
    code: `curl -fsSL https://blood-lang.org/install.sh | sh
git clone https://github.com/xSAVIKx/bloodychef.git
cd bloodychef
./scripts/build-tools.sh && ./scripts/build-wasm.sh
cd web && bun install && bun run dev`,
  },
};

const FAQ_ITEMS: Array<{ q: string; a: string }> = [
  {
    q: "What is BloodyChef and how does it compare to CyberChef?",
    a: "BloodyChef is a fast, mobile-first data transformation workbench inspired by GCHQ CyberChef. Instead of running pure JavaScript bundles, BloodyChef compiles 102 operations from a single pure Blood codebase into freestanding WebAssembly (~1.69 MiB gzipped) and native CLI binaries for Linux, macOS, and Windows, while supporting CyberChef JSON and #recipe= URL import and export.",
  },
  {
    q: "How fast is BloodyChef compared to CyberChef JS, Rust, and GNU tools?",
    a: "In verified 1 MiB benchmarks, Blood WASM runs up to 97.4× faster than CyberChef JS v11.7.0 (To Hex), 84.6× faster (XOR), and 44.7× faster (To Base64). As a native CLI measured with hyperfine 2.0.0 on Linux x64, bchef runs 47.04× faster than Rust uutils od, 5.34× faster than jaq, and 3.12× faster than ripgrep, while keeping O(1) peak RSS at 11.73 MiB on 32 MiB files.",
  },
  {
    q: "Does BloodyChef work offline and keep my data private?",
    a: 'Yes. Every transformation executes 100% locally inside your browser using a freestanding WebAssembly module with zero host imports and zero network calls. A Service Worker caches the app shell and WASM binary for full offline PWA use, and HTML/SVG output previews run inside an empty sandbox="" iframe.',
  },
  {
    q: "How do I install and run BloodyChef as a native CLI?",
    a: "On Linux x86_64 or macOS arm64, run curl -fsSL https://xsavikx.github.io/bloodychef/install.sh | sh or brew install xsavikx/tap/bloodychef. On Windows x86_64 PowerShell, run irm https://xsavikx.github.io/bloodychef/install.ps1 | iex. Each installs the unified bchef CLI plus compact standalone single-op binaries (bchef-b64, bchef-hash, bchef-gz, bchef-json) with SHA-256 verification. You can also build from source with Blood v0.0.26+ and ./scripts/build-tools.sh.",
  },
  {
    q: "Are BloodyChef's cryptographic operations audited for production secrets?",
    a: "No. BloodyChef is built with pre-alpha Blood v0.0.26, and its cryptographic and hashing operations from Blood std.crypto and std.hash are unaudited. Use them for inspection, learning, CTFs, and prototyping — not for protecting production secrets.",
  },
];

function handleTabKeys<T extends string>(
  ev: KeyboardEvent,
  keys: readonly T[],
  current: T,
  select: (next: T) => void,
  idPrefix: string,
) {
  const idx = keys.indexOf(current);
  let targetIdx = -1;
  if (ev.key === "ArrowRight") targetIdx = (idx + 1) % keys.length;
  else if (ev.key === "ArrowLeft") targetIdx = (idx - 1 + keys.length) % keys.length;
  else if (ev.key === "Home") targetIdx = 0;
  else if (ev.key === "End") targetIdx = keys.length - 1;
  if (targetIdx >= 0) {
    ev.preventDefault();
    const next = keys[targetIdx];
    select(next);
    document.getElementById(`${idPrefix}-${next}`)?.focus();
  }
}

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

const SPEED_KEYS = ["cc", "rust"] as const;
const INSTALL_KEYS = ["unix", "win", "web"] as const;

export function HomePage() {
  const [speedTab, setSpeedTab] = useState<(typeof SPEED_KEYS)[number]>("cc");
  const [installTab, setInstallTab] = useState<(typeof INSTALL_KEYS)[number]>("unix");

  return (
    <>
      <SiteHeader active="home" />
      <main id="main-content" tabIndex={-1} class="page-main container">
        <section class="hero">
          <span class="hero-eyebrow">
            <span class="eyebrow-dot" aria-hidden="true" />
            Pure Blood v0.0.26 · 0 unsafe · 0 WASM host imports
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

          <div
            class="site-tablist"
            role="tablist"
            aria-label="Speed comparison dataset"
            onKeyDown={(ev) => handleTabKeys(ev, SPEED_KEYS, speedTab, setSpeedTab, "speed-tab")}
          >
            <button
              id="speed-tab-cc"
              type="button"
              role="tab"
              class="site-tab"
              aria-selected={speedTab === "cc"}
              aria-controls="speed-panel"
              tabIndex={speedTab === "cc" ? 0 : -1}
              onClick={() => setSpeedTab("cc")}
            >
              WASM vs CyberChef JS
            </button>
            <button
              id="speed-tab-rust"
              type="button"
              role="tab"
              class="site-tab"
              aria-selected={speedTab === "rust"}
              aria-controls="speed-panel"
              tabIndex={speedTab === "rust" ? 0 : -1}
              onClick={() => setSpeedTab("rust")}
            >
              Native vs Rust (Linux x64)
            </button>
          </div>

          <div
            id="speed-panel"
            class="site-tabpanel"
            role="tabpanel"
            aria-labelledby={`speed-tab-${speedTab}`}
          >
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
              <a class="feature-card" href={recipeHref(r.slug)} key={r.slug}>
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

          <div
            class="site-tablist"
            role="tablist"
            aria-label="Install platform"
            onKeyDown={(ev) => handleTabKeys(ev, INSTALL_KEYS, installTab, setInstallTab, "install-tab")}
          >
            {INSTALL_KEYS.map((k) => (
              <button
                key={k}
                id={`install-tab-${k}`}
                type="button"
                role="tab"
                class="site-tab"
                aria-selected={installTab === k}
                aria-controls="install-panel"
                tabIndex={installTab === k ? 0 : -1}
                onClick={() => setInstallTab(k)}
              >
                {INSTALL_SNIPPETS[k].label}
              </button>
            ))}
          </div>

          <div
            id="install-panel"
            class="site-tabpanel"
            role="tabpanel"
            aria-labelledby={`install-tab-${installTab}`}
          >
            <CodeBlock label={INSTALL_SNIPPETS[installTab].label} code={INSTALL_SNIPPETS[installTab].code} />
          </div>
        </section>

        <section class="section-block" id="faq">
          <div class="section-head">
            <div>
              <h2 class="section-title">Frequently Asked Questions</h2>
              <p class="section-sub">Direct answers about BloodyChef performance, privacy, CLI usage, and security.</p>
            </div>
          </div>

          <div class="faq-grid">
            {FAQ_ITEMS.map((item) => (
              <article class="faq-card" key={item.q}>
                <h3>{item.q}</h3>
                <p>{item.a}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
