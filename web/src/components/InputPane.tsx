import { useRef } from "preact/hooks";
import { formatBytes } from "../lib/format";
import type { MagicSuggestion } from "../types";

interface InputPaneProps {
  text: string;
  rawFile: { name: string; bytes: Uint8Array } | null;
  byteLen: number;
  wordWrap: boolean;
  magic: MagicSuggestion[];
  onChangeText: (next: string) => void;
  onUploadFile: (name: string, bytes: Uint8Array) => void;
  onClear: () => void;
  onLoadSample: () => void;
  onApplyMagic: (opId: string) => void;
}

export function InputPane(props: InputPaneProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  async function handlePaste() {
    try {
      const clip = await navigator.clipboard.readText();
      props.onChangeText(clip);
    } catch {
      // Clipboard API can be denied without focus/permission
    }
  }

  function handleFileChange(ev: Event) {
    const input = ev.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    file.arrayBuffer().then((ab) => {
      props.onUploadFile(file.name, new Uint8Array(ab));
    });
    input.value = "";
  }

  return (
    <section class="pane" aria-label="Input">
      <div class="pane-header">
        <div class="pane-title-group">
          <h2 class="pane-title">Input</h2>
          <span class="pane-badge">{formatBytes(props.byteLen)}</span>
        </div>
        <div class="pane-actions">
          <button type="button" class="btn btn-sm" onClick={handlePaste}>
            Paste
          </button>
          <button type="button" class="btn btn-sm" onClick={() => fileRef.current?.click()}>
            File
          </button>
          <input
            ref={fileRef}
            type="file"
            class="sr-only"
            onChange={handleFileChange}
            aria-label="Upload input file"
          />
          <button
            type="button"
            class="btn btn-sm"
            onClick={props.onLoadSample}
            title="Load sample input for the current recipe"
          >
            Sample
          </button>
          <button type="button" class="btn btn-sm" onClick={props.onClear}>
            Clear
          </button>
        </div>
      </div>

      {props.magic.length > 0 && (
        <div class="magic-bar" role="status" aria-live="polite">
          <span class="magic-label">Magic</span>
          <div class="magic-chips">
            {props.magic.slice(0, 3).map((m) => (
              <button
                key={`${m.op}-${m.label}`}
                type="button"
                class="magic-chip"
                onClick={() => props.onApplyMagic(m.op)}
                title={`${m.reason} — ${m.preview}`}
              >
                <span>{m.label}</span>
                <span class="magic-conf">{m.confidence}%</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {props.rawFile ? (
        <div class="binary-input-card">
          <p class="binary-title">Binary file loaded: <strong>{props.rawFile.name}</strong></p>
          <p class="muted">{formatBytes(props.rawFile.bytes.length)} — ready to bake in Blood WASM.</p>
          <button type="button" class="btn" onClick={props.onClear}>
            Remove file &amp; switch to text
          </button>
        </div>
      ) : (
        <textarea
          class={`editor-area ${props.wordWrap ? "wrap-on" : "wrap-off"}`}
          value={props.text}
          onInput={(ev) => props.onChangeText((ev.currentTarget as HTMLTextAreaElement).value)}
          placeholder="Type, paste, or upload input bytes..."
          spellcheck={false}
          autocapitalize="off"
          autocomplete="off"
          aria-label="Input text"
        />
      )}
    </section>
  );
}
