import { useMemo } from "preact/hooks";
import { formatBytes, formatDurationUs, formatHexDump } from "../lib/format";
import { highlightForMime } from "../lib/highlight";
import type { BakeResult, OutputMode } from "../types";

interface OutputPaneProps {
  result: BakeResult | null;
  mode: OutputMode;
  wordWrap: boolean;
  inspectStep: number;
  onChangeMode: (mode: OutputMode) => void;
  onInspectStep: (index: number) => void;
  onCopy: () => void;
  onDownload: () => void;
  onUseAsInput: () => void;
}

const decoder = new TextDecoder("utf-8", { fatal: false });
const EMPTY_BYTES = new Uint8Array(0);
const MAX_TEXT_PREVIEW_BYTES = 512 * 1024;

export function OutputPane(props: OutputPaneProps) {
  const bytes = props.result?.output ?? EMPTY_BYTES;
  const meta = props.result?.meta ?? null;

  const isTruncatedText =
    Boolean(meta?.output_is_utf8) && props.mode === "text" && bytes.length > MAX_TEXT_PREVIEW_BYTES;

  const textOutput = useMemo(() => {
    if (!props.result || bytes.length === 0) return "";
    if (!meta?.output_is_utf8 && props.mode === "text") {
      return formatHexDump(bytes);
    }
    if (bytes.length > MAX_TEXT_PREVIEW_BYTES) {
      return (
        decoder.decode(bytes.subarray(0, MAX_TEXT_PREVIEW_BYTES)) +
        `\n\n… (Showing first 512 KiB of ${formatBytes(bytes.length)} — Copy or Save for full output)`
      );
    }
    return decoder.decode(bytes);
  }, [props.result, bytes, meta?.output_is_utf8, props.mode]);

  const previewDoc = useMemo(() => {
    if (props.mode !== "preview" || !bytes.length) return "";
    return decoder.decode(bytes);
  }, [props.mode, bytes]);

  const hexOutput = useMemo(() => {
    if (props.mode !== "hex") return "";
    return formatHexDump(bytes);
  }, [bytes, props.mode]);

  const highlighted = useMemo(() => {
    if (props.mode !== "text" || !meta?.output_is_utf8 || isTruncatedText) return null;
    return highlightForMime(textOutput, meta?.detected_mime);
  }, [props.mode, meta?.output_is_utf8, meta?.detected_mime, textOutput, isTruncatedText]);

  const isHtmlLike =
    meta?.detected_mime === "text/html" || meta?.detected_mime === "image/svg+xml";

  return (
    <section class="pane" aria-label="Output">
      <div class="pane-header">
        <div class="pane-title-group">
          <h2 class="pane-title">Output</h2>
          {meta && (
            <span class="pane-badge">
              {formatBytes(meta.output_len)}
              {meta.detected_mime ? ` · ${meta.detected_mime}` : !meta.output_is_utf8 ? " · binary" : ""}
            </span>
          )}
        </div>
        <div class="pane-actions">
          <button type="button" class="btn btn-sm" onClick={props.onCopy} disabled={bytes.length === 0}>
            Copy
          </button>
          <button type="button" class="btn btn-sm" onClick={props.onDownload} disabled={bytes.length === 0}>
            Save
          </button>
          <button type="button" class="btn btn-sm" onClick={props.onUseAsInput} disabled={bytes.length === 0}>
            ⇄ Input
          </button>
        </div>
      </div>

      <div class="mode-tabs" role="tablist" aria-label="Output view mode">
        <button
          type="button"
          role="tab"
          aria-selected={props.mode === "text"}
          class={`mode-tab ${props.mode === "text" ? "active" : ""}`}
          onClick={() => props.onChangeMode("text")}
        >
          {meta && !meta.output_is_utf8 ? "Auto (Hex)" : "Text"}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={props.mode === "hex"}
          class={`mode-tab ${props.mode === "hex" ? "active" : ""}`}
          onClick={() => props.onChangeMode("hex")}
        >
          Hex
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={props.mode === "preview"}
          class={`mode-tab ${props.mode === "preview" ? "active" : ""}`}
          onClick={() => props.onChangeMode("preview")}
        >
          Preview
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={props.mode === "trace"}
          class={`mode-tab ${props.mode === "trace" ? "active" : ""}`}
          onClick={() => props.onChangeMode("trace")}
        >
          Trace
        </button>
      </div>

      {props.inspectStep >= 0 && (
        <div class="inspect-banner" role="status">
          <span>Inspecting output after step {props.inspectStep + 1}.</span>
          <button type="button" class="btn btn-sm" onClick={() => props.onInspectStep(-1)}>
            Show final output
          </button>
        </div>
      )}

      {meta && meta.stopped_at_step !== undefined && meta.stopped_at_step >= 0 && (
        <div class="inspect-banner" role="status">
          <span>Paused at breakpoint (step {meta.stopped_at_step + 1}).</span>
        </div>
      )}

      {meta && !meta.ok && (
        <div class="error-banner" role="alert">
          <strong>Bake failed{meta.error_step >= 0 ? ` at step ${meta.error_step + 1}` : ""}:</strong>{" "}
          {meta.error}
        </div>
      )}

      {props.mode === "trace" ? (
        <div class="trace-body">
          {!meta || meta.steps.length === 0 ? (
            <p class="muted pad-md">Run a recipe to inspect per-step timings and previews.</p>
          ) : (
            <div class="trace-scroll" tabindex={0} role="region" aria-label="Recipe step trace table">
              <table class="trace-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Op</th>
                    <th>Time</th>
                    <th>Size</th>
                    <th>Preview / Error</th>
                  </tr>
                </thead>
                <tbody>
                  {meta.steps.map((s, idx) => (
                    <tr
                      key={`${s.op}-${idx}`}
                      class={`trace-row-click ${s.error ? "trace-row-err" : ""} ${props.inspectStep === idx ? "step-inspected" : ""}`}
                      onClick={() => props.onInspectStep(props.inspectStep === idx ? -1 : idx)}
                    >
                      <td>{idx + 1}</td>
                      <td>
                        <code>{s.op}</code>
                        {!s.enabled ? " (off)" : ""}
                      </td>
                      <td>{formatDurationUs(s.duration_us)}</td>
                      <td>{formatBytes(s.output_len)}</td>
                      <td class="trace-preview">{s.error || s.preview || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : props.mode === "preview" ? (
        isHtmlLike ? (
          <iframe
            class="preview-frame"
            sandbox=""
            title="Sandboxed HTML or SVG output preview"
            srcDoc={previewDoc}
          />
        ) : (
          <pre class="output-area wrap-on">
            {textOutput || "(No HTML/SVG output detected — showing text)"}
          </pre>
        )
      ) : (
        <pre class={`output-area ${props.mode === "hex" || (meta && !meta.output_is_utf8) ? "hex-mode" : props.wordWrap ? "wrap-on" : "wrap-off"}`}>
          {props.mode === "hex"
            ? hexOutput
            : highlighted
              ? highlighted.map((tok, i) =>
                  tok.kind === "plain" ? (
                    tok.text
                  ) : (
                    <span key={i} class={`tok-${tok.kind}`}>
                      {tok.text}
                    </span>
                  ),
                )
              : textOutput || " "}
        </pre>
      )}
    </section>
  );
}
