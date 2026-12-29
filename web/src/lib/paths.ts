export function siteRoot(): string {
  if (typeof document === "undefined") return "./";
  return document.documentElement.dataset.root || "./";
}

export function pageUrl(rel: string): string {
  const root = siteRoot();
  if (!rel) return root;
  return `${root}${rel.replace(/^\/+/, "")}`;
}

export function wasmUrl(): string {
  return new URL(`${siteRoot()}bloodychef.wasm`, document.baseURI).href;
}

export function swUrl(): string {
  return `${siteRoot()}sw.js`;
}

export function swScope(): string {
  return new URL(siteRoot(), document.baseURI).href;
}

export const GITHUB_URL = "https://github.com/xSAVIKx/bloodychef";
