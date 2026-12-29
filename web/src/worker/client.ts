import type { BakeResult, MagicSuggestion, OpMeta, WireRecipe } from "../types";

interface PendingCall {
  resolve: (value: any) => void;
  reject: (err: Error) => void;
}

export class ChefClient {
  private worker: Worker | null = null;
  private nextId = 1;
  private pending = new Map<number, PendingCall>();

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL("./chef.worker.ts", import.meta.url), { type: "module" });
      this.worker.onmessage = (ev: MessageEvent) => {
        const data = ev.data as { id: number; ok: boolean; error?: string };
        const entry = this.pending.get(data.id);
        if (!entry) return;
        this.pending.delete(data.id);
        if (data.ok) {
          entry.resolve(data);
        } else {
          entry.reject(new Error(data.error ?? "Worker error"));
        }
      };
      this.worker.onerror = (ev) => {
        const err = new Error(ev.message || "Web Worker crashed");
        for (const p of this.pending.values()) p.reject(err);
        this.pending.clear();
        this.worker?.terminate();
        this.worker = null;
      };
    }
    return this.worker;
  }

  private call<T>(payload: Record<string, unknown>, transfer: Transferable[] = []): Promise<T> {
    const id = this.nextId;
    this.nextId += 1;
    const worker = this.ensureWorker();
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      worker.postMessage({ ...payload, id }, transfer);
    });
  }

  async init(): Promise<{ catalog: OpMeta[]; wasmSize: number }> {
    const wasmUrl = new URL("./bloodychef.wasm", document.baseURI).href;
    return this.call<{ catalog: OpMeta[]; wasmSize: number }>({ type: "init", wasmUrl });
  }

  async bake(recipe: WireRecipe, input: Uint8Array): Promise<BakeResult> {
    const copy = input.slice();
    return this.call<BakeResult>({ type: "bake", recipe, input: copy }, [copy.buffer]);
  }

  async magic(input: Uint8Array): Promise<MagicSuggestion[]> {
    const copy = input.slice();
    const res = await this.call<{ suggestions: MagicSuggestion[] }>(
      { type: "magic", input: copy },
      [copy.buffer],
    );
    return res.suggestions;
  }

  cancel(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    const err = new Error("Cancelled");
    for (const p of this.pending.values()) p.reject(err);
    this.pending.clear();
  }

  dispose(): void {
    this.cancel();
  }
}
