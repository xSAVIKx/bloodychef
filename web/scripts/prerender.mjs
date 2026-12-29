import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { h } from "preact";
import { renderToString } from "preact-render-to-string";
import { setSiteRoot } from "../src/lib/paths";
import { OPS_CATALOG } from "../src/lib/opsCatalog";
import { HomePage } from "../src/pages/HomePage";
import { BenchmarksPage } from "../src/pages/BenchmarksPage";
import { DocsPage } from "../src/pages/DocsPage";

const distDir = resolve(import.meta.dir, "../dist");

const routes = [
  { file: "index.html", root: "./", Comp: HomePage, checks: ["<main", "<h1", "Frequently Asked Questions"] },
  { file: "benchmarks/index.html", root: "../", Comp: BenchmarksPage, checks: ["<main", "<h1", "To Hex (1 MiB)"] },
  { file: "docs/index.html", root: "../", Comp: DocsPage, checks: ["<main", "<h1", "Operations Catalog"] },
];

for (const route of routes) {
  const fullPath = resolve(distDir, route.file);
  const template = readFileSync(fullPath, "utf8");
  const marker = '<div id="app"></div>';
  if (!template.includes(marker)) {
    throw new Error(`Missing ${marker} in ${route.file}`);
  }
  setSiteRoot(route.root);
  const html = renderToString(h(route.Comp, {}));
  setSiteRoot(null);

  for (const needle of route.checks) {
    if (!html.includes(needle)) {
      throw new Error(`Pre-render check failed for ${route.file}: missing ${needle}`);
    }
  }
  if (route.file === "docs/index.html") {
    for (const op of OPS_CATALOG) {
      if (!html.includes(op.id)) {
        throw new Error(`Pre-render check failed for docs/index.html: missing op ${op.id}`);
      }
    }
  }
  const updated = template.replace(marker, `<div id="app">${html}</div>`);
  writeFileSync(fullPath, updated, "utf8");
  console.log(`Pre-rendered ${route.file} (${html.length} bytes)`);
}

// Validate JSON-LD across all 4 built HTML files
for (const file of ["index.html", "app/index.html", "benchmarks/index.html", "docs/index.html"]) {
  const fullPath = resolve(distDir, file);
  const content = readFileSync(fullPath, "utf8");
  const match = content.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!match) throw new Error(`Missing JSON-LD in ${file}`);
  const parsed = JSON.parse(match[1]);
  if (parsed["@context"] !== "https://schema.org") {
    throw new Error(`Invalid @context in ${file}`);
  }
  console.log(`Validated JSON-LD in ${file} (${(parsed["@graph"] ?? [parsed]).length} nodes)`);
}
