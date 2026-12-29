import { formatBytes, formatDurationUs } from "../lib/format";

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
    <header class="topbar">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true">BC</span>
        <div class="brand-text">
          <h1 class="brand-title">BloodyChef</h1>
          <span class="brand-meta">
            {props.ready && props.wasmSize
              ? `Blood WASM · ${formatBytes(props.wasmSize)}`
              : "Loading WASM..."}
            {props.lastDurationUs !== null && (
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
  );
}
