import { useEffect, useRef } from "preact/hooks";
import { pageUrl } from "../lib/paths";
import type { ChefClient } from "../worker/client";
import { LiveBenchRunner } from "./LiveBenchRunner";

interface BenchDialogProps {
  open: boolean;
  client: ChefClient | null;
  onClose: () => void;
}

export function BenchDialog(props: BenchDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (props.open && !el.open) el.showModal();
    else if (!props.open && el.open) el.close();
  }, [props.open]);

  return (
    <dialog
      ref={dialogRef}
      class="sheet-dialog bench-dialog"
      closedby="any"
      aria-labelledby="bench-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
        props.onClose();
      }}
    >
      <div class="dialog-header">
        <h2 id="bench-title" class="dialog-title">
          WASM vs Browser JS Benchmark
        </h2>
        <form method="dialog">
          <button type="submit" class="btn btn-icon btn-sm" aria-label="Close benchmark dialog">
            ×
          </button>
        </form>
      </div>
      <div class="settings-body">
        <p class="muted small-note">
          Compares Blood WASM (including Web Worker transfer) against native Browser JS/Web APIs on your device.{" "}
          <a href={pageUrl("benchmarks/")} class="bench-link">
            Open full cross-platform Benchmarks →
          </a>
        </p>
        <LiveBenchRunner client={props.client} />
      </div>
    </dialog>
  );
}
