import { useState } from "preact/hooks";
import { LiveBenchRunner } from "../components/LiveBenchRunner";
import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";
import {
  CYBERCHEF_BARS,
  CYBERCHEF_ROWS,
  LINUX_META,
  LINUX_ROWS,
  MACOS_META,
  MACOS_ROWS,
  RUST_LINUX_BARS,
  SCALING_ROWS,
  WINDOWS_META,
  WINDOWS_ROWS,
  type BarComparison,
  type CrossBenchRow,
} from "../lib/benchData";
import { GITHUB_URL, pageUrl } from "../lib/paths";

type BenchTab = "cyberchef" | "linux" | "macos" | "windows" | "scaling";

function BarExplorer({ items }: { items: BarComparison[] }) {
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

const CHART_KEYS = ["cc", "rust"] as const;
const BENCH_TAB_KEYS = ["cyberchef", "linux", "macos", "windows", "scaling"] as const;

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

function CrossTable({ rows, label, meta, note }: { rows: CrossBenchRow[]; label: string; meta: string; note?: string }) {
  return (
    <div class="stack-gap">
      <p class="section-sub">{meta}</p>
      {note && <div class="callout">{note}</div>}
      <div class="table-wrapper" tabindex={0} role="region" aria-label={label}>
        <table class="data-table">
          <caption class="sr-only">{label}</caption>
          <thead>
            <tr>
              <th scope="col">Workload</th>
              <th scope="col" class="num-col">bchef (Blood)</th>
              <th scope="col" class="num-col">Rust Alternative</th>
              <th scope="col" class="num-col">C / OS Alternative</th>
              <th scope="col" class="num-col">vs Rust</th>
              <th scope="col" class="num-col">vs C / OS</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.workload}>
                <th scope="row">{r.workload}</th>
                <td class="num-col">{r.blood}</td>
                <td class="num-col">{r.rust}</td>
                <td class="num-col">{r.os}</td>
                <td class={`num-col${r.vsRustFaster === true ? " win-fast" : r.vsRustFaster === false ? " win-slow" : ""}`}>
                  {r.vsRust}
                </td>
                <td class={`num-col${r.vsOsFaster === true ? " win-fast" : r.vsOsFaster === false ? " win-slow" : ""}`}>
                  {r.vsOs}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function BenchmarksPage() {
  const [chartMode, setChartMode] = useState<"cc" | "rust">("cc");
  const [tab, setTab] = useState<BenchTab>("cyberchef");

  return (
    <>
      <SiteHeader active="benchmarks" />
      <main id="main-content" tabIndex={-1} class="page-main container">
        <section class="hero">
          <span class="hero-eyebrow">
            <span class="eyebrow-dot" aria-hidden="true" />
            <span>Verified CI &amp; Browser Runs · hyperfine 2.0.0 · Blood 0.0.26</span>
          </span>
          <h1 class="hero-title">Benchmarks</h1>
          <p class="hero-lead">
            Head-to-head comparisons of BloodyChef (freestanding WASM &amp; native binaries) against
            CyberChef JS v11.7.0, Rust alternatives (<code>uutils/coreutils</code>, <code>jaq</code>,{" "}
            <code>b3sum</code>, <code>ripgrep</code>), and GNU/C tools across Linux, macOS, and Windows.
          </p>
          <div class="hero-actions">
            <a class="site-btn site-btn-primary" href="#live-bench">
              Run Live on Your Device ↓
            </a>
            <a class="site-btn" href={pageUrl("app/")}>
              Open Workbench →
            </a>
          </div>
        </section>

        <section class="metrics-grid" aria-label="Headline benchmark numbers">
          <div class="metric-card">
            <span class="metric-value">97.4×</span>
            <span class="metric-label">To Hex vs CyberChef JS</span>
          </div>
          <div class="metric-card">
            <span class="metric-value">47.0×</span>
            <span class="metric-label">Hex Dump vs Rust uutils od</span>
          </div>
          <div class="metric-card">
            <span class="metric-value">5.34×</span>
            <span class="metric-label">JSON Minify vs Rust jaq</span>
          </div>
          <div class="metric-card">
            <span class="metric-value">3.12×</span>
            <span class="metric-label">Regex Match vs ripgrep</span>
          </div>
          <div class="metric-card">
            <span class="metric-value">11.7 MiB</span>
            <span class="metric-label">O(1) Peak RSS on 32 MiB</span>
          </div>
        </section>

        <section class="section-block">
          <div class="section-head">
            <div>
              <h2 class="section-title">Visual Speedup Explorer</h2>
              <p class="section-sub">Shorter bars are faster (wall-clock milliseconds).</p>
            </div>
          </div>
          <div
            class="site-tablist"
            role="tablist"
            aria-label="Visual chart comparison"
            onKeyDown={(ev) => handleTabKeys(ev, CHART_KEYS, chartMode, setChartMode, "chart-tab")}
          >
            <button
              id="chart-tab-cc"
              type="button"
              role="tab"
              class="site-tab"
              aria-selected={chartMode === "cc"}
              aria-controls="chart-panel"
              tabIndex={chartMode === "cc" ? 0 : -1}
              onClick={() => setChartMode("cc")}
            >
              WASM vs CyberChef JS
            </button>
            <button
              id="chart-tab-rust"
              type="button"
              role="tab"
              class="site-tab"
              aria-selected={chartMode === "rust"}
              aria-controls="chart-panel"
              tabIndex={chartMode === "rust" ? 0 : -1}
              onClick={() => setChartMode("rust")}
            >
              Linux x64 vs Rust
            </button>
          </div>
          <div id="chart-panel" class="site-tabpanel" role="tabpanel" aria-labelledby={`chart-tab-${chartMode}`}>
            <BarExplorer items={chartMode === "cc" ? CYBERCHEF_BARS : RUST_LINUX_BARS} />
          </div>
        </section>

        <section class="section-block">
          <div class="section-head">
            <div>
              <h2 class="section-title">Full Reference Tables</h2>
              <p class="section-sub">Switch platforms to inspect every measured workload and ratio.</p>
            </div>
          </div>

          <div
            class="site-tablist"
            role="tablist"
            aria-label="Benchmark platform tables"
            onKeyDown={(ev) => handleTabKeys(ev, BENCH_TAB_KEYS, tab, setTab, "bench-tab")}
          >
            <button id="bench-tab-cyberchef" type="button" role="tab" class="site-tab" aria-selected={tab === "cyberchef"} aria-controls="bench-panel" tabIndex={tab === "cyberchef" ? 0 : -1} onClick={() => setTab("cyberchef")}>
              vs CyberChef JS
            </button>
            <button id="bench-tab-linux" type="button" role="tab" class="site-tab" aria-selected={tab === "linux"} aria-controls="bench-panel" tabIndex={tab === "linux" ? 0 : -1} onClick={() => setTab("linux")}>
              Linux x64 (Rust &amp; GNU)
            </button>
            <button id="bench-tab-macos" type="button" role="tab" class="site-tab" aria-selected={tab === "macos"} aria-controls="bench-panel" tabIndex={tab === "macos" ? 0 : -1} onClick={() => setTab("macos")}>
              macOS arm64 (Rust &amp; GNU)
            </button>
            <button id="bench-tab-windows" type="button" role="tab" class="site-tab" aria-selected={tab === "windows"} aria-controls="bench-panel" tabIndex={tab === "windows" ? 0 : -1} onClick={() => setTab("windows")}>
              Windows x64 (Rust)
            </button>
            <button id="bench-tab-scaling" type="button" role="tab" class="site-tab" aria-selected={tab === "scaling"} aria-controls="bench-panel" tabIndex={tab === "scaling" ? 0 : -1} onClick={() => setTab("scaling")}>
              Startup, RSS &amp; Scaling
            </button>
          </div>

          <div id="bench-panel" class="site-tabpanel" role="tabpanel" aria-labelledby={`bench-tab-${tab}`}>
            {tab === "cyberchef" && (
              <div class="stack-gap">
                <p class="section-sub">
                  Measured with <code>scripts/bench-wasm-vs-cyberchef.mjs</code> (Bun 1.5.0, warmup=1, median of 5 runs, byte-for-byte parity verified).
                </p>
                <div class="table-wrapper" tabindex={0} role="region" aria-label="BloodyChef WASM vs CyberChef JS benchmark table">
                  <table class="data-table">
                    <caption class="sr-only">BloodyChef WASM vs CyberChef JS v11.7.0 benchmark table</caption>
                    <thead>
                      <tr>
                        <th scope="col">Workload</th>
                        <th scope="col" class="num-col">Native (bchef)</th>
                        <th scope="col" class="num-col">Blood WASM</th>
                        <th scope="col" class="num-col">CyberChef JS v11.7.0</th>
                        <th scope="col" class="num-col">WASM vs CC</th>
                      </tr>
                    </thead>
                    <tbody>
                      {CYBERCHEF_ROWS.map((r) => (
                        <tr key={r.workload}>
                          <th scope="row">{r.workload}</th>
                          <td class="num-col">{r.nativeMs.toFixed(2)} ms</td>
                          <td class="num-col">{r.wasmMs.toFixed(2)} ms</td>
                          <td class="num-col">{r.ccMs.toFixed(2)} ms</td>
                          <td class="num-col win-fast">{r.speedup.toFixed(2)}× faster</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === "linux" && (
              <CrossTable
                rows={LINUX_ROWS}
                label="Linux x64 cross-platform Rust and GNU benchmarks"
                meta={LINUX_META}
              />
            )}

            {tab === "macos" && (
              <CrossTable
                rows={MACOS_ROWS}
                label="macOS arm64 cross-platform Rust and GNU benchmarks"
                meta={MACOS_META}
                note="Virtual macOS arm64 runners show mild run-to-run variance on short (<10 ms) process runs; standalone binaries like bchef-b64 (1.10 ms) and bchef-hash BLAKE3 (4.65 ms) minimize Mach-O startup overhead."
              />
            )}

            {tab === "windows" && (
              <CrossTable
                rows={WINDOWS_ROWS}
                label="Windows x64 cross-platform Rust benchmarks"
                meta={WINDOWS_META}
              />
            )}

            {tab === "scaling" && (
              <div class="table-wrapper" tabindex={0} role="region" aria-label="Startup latency, peak RSS, and 32 MiB scaling">
                <table class="data-table">
                  <caption class="sr-only">Startup latency, peak RSS, and 32 MiB scaling</caption>
                  <thead>
                    <tr>
                      <th scope="col">Measurement</th>
                      <th scope="col">bchef / Standalone</th>
                      <th scope="col">Linux Alternative</th>
                      <th scope="col">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SCALING_ROWS.map((r) => (
                      <tr key={r.metric}>
                        <th scope="row">{r.metric}</th>
                        <td>{r.blood}</td>
                        <td>{r.alt}</td>
                        <td>{r.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        <section class="section-block" id="live-bench">
          <div class="section-head">
            <div>
              <h2 class="section-title">Run Live on Your Device</h2>
              <p class="section-sub">
                Loads the real <code>bloodychef.wasm</code> module in a Web Worker and benchmarks 9 1 MiB workloads against your browser's native APIs (<code>btoa</code>, <code>crypto.subtle</code>, <code>CompressionStream</code>, <code>JSON.parse</code>).
              </p>
            </div>
          </div>
          <div class="bar-list">
            <LiveBenchRunner />
          </div>
        </section>

        <section class="section-block">
          <div class="callout callout-warn">
            <strong>Pre-alpha &amp; Methodology Note:</strong> Native CLI benchmarks run on public GitHub Actions runners via{" "}
            <code>hyperfine 2.0.0</code> (see{" "}
            <a class="text-link" href={`${GITHUB_URL}/blob/main/scripts/bench-cross.mjs`} target="_blank" rel="noopener noreferrer">
              scripts/bench-cross.mjs
            </a>
            ). Blood <code>v0.0.26</code> is pre-alpha and its cryptographic primitives are unaudited. Do not use BloodyChef for production secrets.
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
