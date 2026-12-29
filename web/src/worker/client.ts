import type { BakeResult, MagicSuggestion, OpMeta, WireRecipe } from "../types";

interface PendingCall {
  resolve: (value: any) => void;
  reject: (err: Error) => void;
}

export class ChefClient {
  private worker: Worker | null = null;
  private nextId = 1;
  private pending = new Map<number, PendingCall>();
  private lastSentInput: Uint8Array | null = null;
  private inputRev = 0;

  private ensureWorker(): Worker {
    if (!this.worker) {
      this.lastSentInput = null;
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
        this.lastSentInput = null;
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

  private prepareInput(input: Uint8Array): { payload: Record<string, unknown>; transfer: Transferable[] } {
    this.ensureWorker();
    if (this.lastSentInput === input && this.inputRev > 0) {
      return { payload: { inputRev: this.inputRev }, transfer: [] };
    }
    this.inputRev += 1;
    this.lastSentInput = input;
    const copy = input.slice();
    return { payload: { inputRev: this.inputRev, input: copy }, transfer: [copy.buffer] };
  }

  async init(): Promise<{ catalog: OpMeta[]; wasmSize: number }> {
    const wasmUrl = new URL("./bloodychef.wasm", document.baseURI).href;
    return this.call<{ catalog: OpMeta[]; wasmSize: number }>({ type: "init", wasmUrl });
  }

  async bake(recipe: WireRecipe, input: Uint8Array): Promise<BakeResult> {
    const { payload, transfer } = this.prepareInput(input);
    return this.call<BakeResult>({ type: "bake", recipe, ...payload }, transfer);
  }

  async magic(input: Uint8Array): Promise<MagicSuggestion[]> {
    const { payload, transfer } = this.prepareInput(input);
    const res = await this.call<{ suggestions: MagicSuggestion[] }>(
      { type: "magic", ...payload },
      transfer,
    );
    return res.suggestions;
  }

  cancel(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }
    this.lastSentInput = null;
    const err = new Error("Cancelled");
    for (const p of this.pending.values()) p.reject(err);
    this.pending.clear();
  }

  dispose(): void {
    this.cancel();
  }
}
