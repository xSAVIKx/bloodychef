import { useEffect, useRef, useState } from "preact/hooks";
import { exportCyberChefJson, importCyberChefUrl, importRecipeJson, toCliPipeline } from "../lib/cyberchef";
import { toWireRecipe } from "../lib/storage";
import type { OpMeta, RecipeStep } from "../types";

interface ImportExportDialogProps {
  open: boolean;
  steps: RecipeStep[];
  catalog: OpMeta[];
  onClose: () => void;
  onImport: (steps: RecipeStep[], unmapped: string[], input?: string) => void;
}

export function ImportExportDialog(props: ImportExportDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"blood" | "cyberchef" | "url" | "cli">("blood");

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (props.open && !el.open) {
      setError(null);
      setText(JSON.stringify(toWireRecipe(props.steps), null, 2));
      setTab("blood");
      el.showModal();
    } else if (!props.open && el.open) {
      el.close();
    }
  }, [props.open]);

  function switchTab(next: "blood" | "cyberchef" | "url" | "cli") {
    setTab(next);
    setError(null);
    if (next === "blood") {
      setText(JSON.stringify(toWireRecipe(props.steps), null, 2));
    } else if (next === "cyberchef") {
      setText(exportCyberChefJson(props.steps));
    } else if (next === "url") {
      setText("");
    } else {
      setText(`bchef bake "${toCliPipeline(props.steps)}"`);
    }
  }

  function handleImport() {
    try {
      const trimmed = text.trim();
      if (tab === "url" || trimmed.includes("#recipe=") || trimmed.startsWith("http")) {
        const { steps, unmapped, input } = importCyberChefUrl(trimmed, props.catalog);
        props.onImport(steps, unmapped, input);
      } else {
        const { steps, unmapped } = importRecipeJson(trimmed, props.catalog);
        props.onImport(steps, unmapped);
      }
      dialogRef.current?.close();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <dialog
      ref={dialogRef}
      class="sheet-dialog"
      closedby="any"
      aria-labelledby="io-dialog-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
        props.onClose();
      }}
    >
      <div class="dialog-header">
        <h2 id="io-dialog-title" class="dialog-title">
          Recipe Import / Export
        </h2>
        <form method="dialog">
          <button type="submit" class="btn btn-icon btn-sm" aria-label="Close import export dialog">
            ×
          </button>
        </form>
      </div>

      <div class="chip-row" role="group" aria-label="Recipe format">
        <button type="button" class={`chip ${tab === "blood" ? "chip-active" : ""}`} onClick={() => switchTab("blood")}>
          BloodyChef JSON
        </button>
        <button type="button" class={`chip ${tab === "cyberchef" ? "chip-active" : ""}`} onClick={() => switchTab("cyberchef")}>
          CyberChef JSON
        </button>
        <button type="button" class={`chip ${tab === "url" ? "chip-active" : ""}`} onClick={() => switchTab("url")}>
          CyberChef URL
        </button>
        <button type="button" class={`chip ${tab === "cli" ? "chip-active" : ""}`} onClick={() => switchTab("cli")}>
          bchef CLI
        </button>
      </div>

      <div class="settings-body">
        <textarea
          class="editor-area io-textarea"
          value={text}
          placeholder={tab === "url" ? "Paste a CyberChef URL containing #recipe=..." : ""}
          onInput={(ev) => setText((ev.currentTarget as HTMLTextAreaElement).value)}
          spellcheck={false}
          aria-label="Recipe JSON, CyberChef URL, or CLI command"
        />
        {error && (
          <p class="step-error-msg" role="alert">
            {error}
          </p>
        )}
        <div class="pane-actions">
          <button
            type="button"
            class="btn"
            onClick={() => void navigator.clipboard.writeText(text).catch(() => {})}
          >
            Copy
          </button>
          {tab !== "cli" && (
            <button type="button" class="btn btn-primary" onClick={handleImport}>
              Import Recipe
            </button>
          )}
        </div>
      </div>
    </dialog>
  );
}
