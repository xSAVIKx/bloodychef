import { useState } from "preact/hooks";

interface CodeBlockProps {
  label: string;
  code: string;
}

export function CodeBlock({ label, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  }

  return (
    <div class="code-box">
      <div class="code-box-head">
        <span class="code-box-label">{label}</span>
        <button
          type="button"
          class="code-copy-btn"
          data-copied={copied ? "true" : undefined}
          onClick={() => void copy()}
        >
          {copied ? "Copied ✓" : "Copy"}
        </button>
        <span class="sr-only" role="status" aria-live="polite">
          {copied ? `Copied ${label} snippet to clipboard` : ""}
        </span>
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  );
}
