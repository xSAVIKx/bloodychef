import { useMemo, useState } from "preact/hooks";
import { CodeBlock } from "../components/CodeBlock";
import { SiteFooter } from "../components/SiteFooter";
import { SiteHeader } from "../components/SiteHeader";
import { OP_CATEGORIES, OPS_CATALOG } from "../lib/opsCatalog";
import { pageUrl } from "../lib/paths";

function tryOpHref(opId: string): string {
  return `${pageUrl("app/")}#demo=${encodeURIComponent(opId)}`;
}

export function DocsPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [copiedOp, setCopiedOp] = useState<string | null>(null);

  async function copyCli(opId: string) {
    try {
      await navigator.clipboard.writeText(`bchef ${opId}`);
      setCopiedOp(opId);
      setTimeout(() => setCopiedOp((prev) => (prev === opId ? null : prev)), 1500);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return OPS_CATALOG.filter((op) => {
      if (category !== "All" && op.category !== category) return false;
      if (!q) return true;
      return (
        op.id.toLowerCase().includes(q) ||
        op.name.toLowerCase().includes(q) ||
        op.description.toLowerCase().includes(q) ||
        op.category.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <>
      <SiteHeader active="docs" />
      <main id="main-content" tabIndex={-1} class="page-main container">
        <section class="hero">
          <span class="hero-eyebrow">
            <span class="eyebrow-dot" aria-hidden="true" />
            <span>CLI · Standalone Binaries · Architecture · 102 Operations</span>
          </span>
          <h1 class="hero-title">Documentation</h1>
          <p class="hero-lead">
            Everything you need to run BloodyChef as a native CLI, build standalone single-op binaries,
            import/export CyberChef recipes, or browse all 102 pure Blood operations.
          </p>
        </section>

        <div class="docs-grid">
          <nav class="docs-toc" aria-label="On this page">
            <p class="docs-toc-label">On this page</p>
            <ul>
              <li><a href="#quickstart">Quick Start</a></li>
              <li><a href="#cli">CLI &amp; Standalone Tools</a></li>
              <li><a href="#architecture">Architecture</a></li>
              <li><a href="#interop">CyberChef Interop</a></li>
              <li><a href="#operations">102 Operations Catalog</a></li>
            </ul>
          </nav>

          <div class="docs-content">
            <section class="section-block" id="quickstart">
              <h2 class="section-title">Quick Start</h2>
              <p class="section-sub">
                Install precompiled binaries with SHA-256 verification (<code>bchef</code> + standalone tools), or build from source with Blood <code>v0.0.26+</code>.
              </p>
              <CodeBlock
                label="Install — Linux x86_64 / macOS arm64 (shell)"
                code={`curl -fsSL https://xsavikx.github.io/bloodychef/install.sh | sh`}
              />
              <CodeBlock
                label="Install — Windows x86_64 (PowerShell)"
                code={`irm https://xsavikx.github.io/bloodychef/install.ps1 | iex`}
              />
              <CodeBlock
                label="Build from source & run all tests (Blood + fuzz + WASM + CLI parity + Web)"
                code={`./scripts/test-all.sh`}
              />
              <CodeBlock
                label="Build WASM & launch the local PWA dev server"
                code={`./scripts/build-wasm.sh --dev   # or release: ./scripts/build-wasm.sh
cd web
bun install
bun run dev`}
              />
            </section>

            <section class="section-block" id="cli">
              <h2 class="section-title">CLI &amp; Standalone Tools</h2>
              <p class="section-sub">
                Use the unified <code>bchef</code> binary or compile ultra-compact standalone single-op tools (183–436 KiB) for minimal startup overhead.
              </p>
              <CodeBlock
                label="bchef pipeline examples"
                code={`./scripts/build-tools.sh        # dist/bchef + bchef-{b64,hash,gz,json}
./dist/bchef --version
./dist/bchef list --category Hashing
./dist/bchef help from_base64
echo -n "Hello, World!" | ./dist/bchef to-base64
echo -n "Hello, World!" | ./dist/bchef blake3
echo -n '{"a":1,"b":[2,3]}' | ./dist/bchef bake --trace "gzip | to_base64"
printf "a\\nb\\nc" | ./dist/bchef bake "fork | to_base64"
echo -n '{"a":1,"b":[2,3]}' | ./dist/bchef magic`}
              />
              <div class="table-wrapper" tabindex={0} role="region" aria-label="Release artifact sizes">
                <table class="data-table">
                  <caption class="sr-only">Release artifact sizes</caption>
                  <thead>
                    <tr>
                      <th scope="col">Artifact</th>
                      <th scope="col" class="num-col">Raw Size</th>
                      <th scope="col" class="num-col">Gzipped</th>
                      <th scope="col">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr><th scope="row">bloodychef.wasm</th><td class="num-col">4,908,244 B (4.68 MiB)</td><td class="num-col">1,768,788 B (1.69 MiB)</td><td>0 host imports, 102 ops</td></tr>
                    <tr><th scope="row">bchef</th><td class="num-col">5.1 MiB</td><td class="num-col">—</td><td>Full Linux x86_64 CLI</td></tr>
                    <tr><th scope="row">bchef-b64</th><td class="num-col">183 KiB</td><td class="num-col">—</td><td>Standalone Base64 encode/decode</td></tr>
                    <tr><th scope="row">bchef-json</th><td class="num-col">205 KiB</td><td class="num-col">—</td><td>Standalone JSON minify/pretty</td></tr>
                    <tr><th scope="row">bchef-hash</th><td class="num-col">331 KiB</td><td class="num-col">—</td><td>Standalone streaming hashes</td></tr>
                    <tr><th scope="row">bchef-gz</th><td class="num-col">436 KiB</td><td class="num-col">—</td><td>Standalone Gzip compress/decompress</td></tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section class="section-block" id="architecture">
              <h2 class="section-title">Architecture</h2>
              <div class="cards-grid">
                <div class="feature-card">
                  <span class="card-meta">0 unsafe · 0 FFI</span>
                  <h3>Pure Blood Core</h3>
                  <p>21 pure packages compiled directly to freestanding WASM and native binaries with zero Libc FFI and zero lint findings.</p>
                </div>
                <div class="feature-card">
                  <span class="card-meta">Split ABI</span>
                  <h3>Zero-Envelope WASM Bridge</h3>
                  <p>The worker transfers input bytes once per edit and reads raw output bytes directly through <code>chef_bake_split</code>.</p>
                </div>
                <div class="feature-card">
                  <span class="card-meta">Streaming I/O</span>
                  <h3>O(1) Peak RSS</h3>
                  <p>10 hashes, <code>checksum</code> (<code>fnv1a64</code>/<code>xxh64</code>), Base64/Base32/Hex/Binary encode &amp; decode, Hex Dump, XOR, ROT13, Change Case, Bit Shift, Count Stats, Gunzip, and Zstd stream in fixed chunks (~11 MiB RSS, up to 13.8× lower peak memory).</p>
                </div>
                <div class="feature-card">
                  <span class="card-meta">Offline PWA</span>
                  <h3>Mobile-First Workbench</h3>
                  <p>44×44px touch targets, bottom-sheet dialogs, Service Worker caching, and an empty-<code>sandbox=""</code> preview iframe.</p>
                </div>
              </div>
            </section>

            <section class="section-block" id="interop">
              <h2 class="section-title">CyberChef Interop</h2>
              <p class="section-sub">
                Import and export BloodyChef JSON, CyberChef JSON arrays (full <strong>102/102</strong> op mapping with shared arg normalization; unknown third-party ops are flagged clearly),
                CyberChef <code>#recipe=</code> URL fragments (auto-imported on load), and <code>bchef bake "..."</code> CLI strings.
                Existing links using <code>/#recipe=...</code> automatically redirect to <code>/app/#recipe=...</code>.
                In the Workbench you can duplicate any step, view live bake timings, and deep-link directly to any operation below via <code>#op-&lt;id&gt;</code> anchors or its <strong>Copy CLI</strong> button.
              </p>
            </section>

            <section class="section-block" id="operations">
              <div class="section-head">
                <div>
                  <h2 class="section-title">Operations Catalog ({OPS_CATALOG.length})</h2>
                  <p class="section-sub">
                    Search all operations and jump directly into the Workbench with that op loaded.
                  </p>
                </div>
              </div>

              <div class="catalog-controls">
                <label class="sr-only" for="op-search">Search operations</label>
                <input
                  id="op-search"
                  type="search"
                  class="catalog-search"
                  placeholder="Search by name, id, or description..."
                  value={query}
                  onInput={(e) => setQuery((e.target as HTMLInputElement).value)}
                />
                <div class="chip-row-site" role="group" aria-label="Filter by category">
                  <button
                    type="button"
                    class="chip-site"
                    aria-pressed={category === "All"}
                    onClick={() => setCategory("All")}
                  >
                    All ({OPS_CATALOG.length})
                  </button>
                  {OP_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      class="chip-site"
                      aria-pressed={category === cat}
                      onClick={() => setCategory(cat)}
                    >
                      {cat} ({OPS_CATALOG.filter((o) => o.category === cat).length})
                    </button>
                  ))}
                </div>
              </div>

              <p class="section-sub" style="font-size:0.84rem" role="status" aria-live="polite">
                Showing {filtered.length} of {OPS_CATALOG.length} operations
              </p>

              <div class="ops-grid">
                {filtered.map((op) => (
                  <article class="op-card" key={op.id} id={`op-${op.id}`}>
                    <div class="op-card-head">
                      <strong>{op.name}</strong>
                      <span class="op-card-cat">{op.category}</span>
                    </div>
                    <code class="op-card-id">{op.id}</code>
                    <p class="op-card-desc">{op.description}</p>
                    <div class="op-card-footer">
                      <a class="text-link op-card-link" href={tryOpHref(op.id)}>
                        Try in Workbench →
                      </a>
                      <button
                        type="button"
                        class="op-copy-btn"
                        data-copied={copiedOp === op.id ? "true" : undefined}
                        aria-label={`Copy CLI command bchef ${op.id}`}
                        onClick={() => void copyCli(op.id)}
                      >
                        {copiedOp === op.id ? "Copied ✓" : "Copy CLI"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              <span class="sr-only" role="status" aria-live="polite">
                {copiedOp ? `Copied bchef ${copiedOp} to clipboard` : ""}
              </span>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
