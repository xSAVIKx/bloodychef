import { GITHUB_URL, pageUrl } from "../lib/paths";

export function SiteFooter() {
  return (
    <footer class="site-footer">
      <div class="footer-inner">
        <div>
          <strong>BloodyChef</strong> · Pure Blood <code>v0.0.26</code> (pre-alpha, unaudited crypto — do not use for production secrets) · MIT License
        </div>
        <nav class="footer-links" aria-label="Footer">
          <a href={pageUrl("")}>Overview</a>
          <a href={pageUrl("app/")}>Workbench</a>
          <a href={pageUrl("benchmarks/")}>Benchmarks</a>
          <a href={pageUrl("docs/")}>Docs</a>
          <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">GitHub</a>
        </nav>
      </div>
    </footer>
  );
}
