import { formatBytes, formatDurationUs } from "../lib/format";
import { GITHUB_URL, pageUrl } from "../lib/paths";
import { BrandMark } from "./BrandMark";

interface HeaderProps {
  wasmSize: number | null;
  ready: boolean;
  baking: boolean;
  autoBake: boolean;
  lastDurationUs: number | null;
  lastOk: boolean | null;
  onAddOp: () => void;
  onBake: () => void;
  onStop: () => void;
  onToggleAutoBake: () => void;
  onOpenBench: () => void;
  onShare: () => void;
  onOpenSettings: () => void;
}

export function Header(props: HeaderProps) {
  return (
    <>
      <a href="#main-content" class="skip-link">
        Skip to main content
      </a>
      <header class="topbar">
      <div class="brand">
        <a href={pageUrl("")} class="brand-link" title="Back to BloodyChef overview">
          <BrandMark className="brand-mark" />
        </a>
        <div class="brand-text">
          <div class="brand-title-row">
            <h1 class="brand-title">BloodyChef</h1>
            <nav class="workbench-links" aria-label="Site sections">
              <a href={pageUrl("benchmarks/")}>Benchmarks</a>
              <a href={pageUrl("docs/")}>Docs</a>
            </nav>
          </div>
          <span class="brand-meta">
            {props.ready && props.wasmSize
              ? `Blood WASM · ${formatBytes(props.wasmSize)}`
              : "Loading WASM..."}
            {props.lastDurationUs !== null && props.lastDurationUs > 0 && (
              <>
                {" · "}
                <span class={props.lastOk === false ? "text-danger" : "text-ok"}>
                  {formatDurationUs(props.lastDurationUs)}
                </span>
              </>
            )}
          </span>
        </div>
      </div>

      <div class="toolbar">
        <button
          type="button"
          class="btn btn-primary"
          onClick={props.onAddOp}
          aria-keyshortcuts="Control+K Meta+K"
        >
          <span aria-hidden="true">+</span> Add Op
        </button>

        {props.baking ? (
          <button type="button" class="btn btn-danger" onClick={props.onStop}>
            Stop
          </button>
        ) : (
          <button
            type="button"
            class="btn"
            onClick={props.onBake}
            disabled={!props.ready}
            title="Run recipe (Ctrl/Cmd+Enter)"
          >
            Bake
          </button>
        )}

        <label class="toggle-chip" title="Automatically run recipe on edits">
          <input
            type="checkbox"
            checked={props.autoBake}
            onChange={props.onToggleAutoBake}
          />
          <span>Auto</span>
        </label>

        <button
          type="button"
          class="btn btn-icon"
          onClick={props.onOpenBench}
          aria-label="Run in-browser WASM benchmark"
          title="Benchmark WASM"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M12 14l4-4" />
            <path d="M3.34 19a10 10 0 1 1 17.32 0" />
          </svg>
        </button>

        <button
          type="button"
          class="btn btn-icon"
          onClick={props.onShare}
          aria-label="Copy shareable recipe link"
          title="Share recipe link"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
          </svg>
        </button>

        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          class="btn btn-icon"
          aria-label="GitHub repository"
          title="GitHub repository"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
          </svg>
        </a>

        <button
          type="button"
          class="btn btn-icon"
          onClick={props.onOpenSettings}
          aria-label="Open settings and customization"
          title="Settings"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
        </button>
      </div>
    </header>
    </>
  );
}
