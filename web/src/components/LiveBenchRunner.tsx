import { useEffect, useRef, useState } from "preact/hooks";
import { ChefClient } from "../worker/client";

export interface LiveBenchRow {
  name: string;
  wasmMs: number;
  pureWasmMs: number;
  jsMs: number | null;
  throughput: string;
}

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const SIZE = 1024 * 1024;

function jsBase64Encode(bytes: Uint8Array): string {
  let out = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    out += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(out);
}

async function jsGzip(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof CompressionStream === "undefined") throw new Error("no CompressionStream");
  const cs = new CompressionStream("gzip");
  const w = cs.writable.getWriter();
  void w.write(bytes.slice());
  void w.close();
  const ab = await new Response(cs.readable).arrayBuffer();
  return new Uint8Array(ab);
}

async function jsGunzip(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") throw new Error("no DecompressionStream");
  const ds = new DecompressionStream("gzip");
  const w = ds.writable.getWriter();
  void w.write(bytes.slice());
  void w.close();
  const ab = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(ab);
}

interface LiveBenchRunnerProps {
  client?: ChefClient | null;
}

export function LiveBenchRunner({ client: externalClient }: LiveBenchRunnerProps) {
  const ownClientRef = useRef<ChefClient | null>(null);
  const [initializing, setInitializing] = useState(false);
  const [running, setRunning] = useState(false);
  const [rows, setRows] = useState<LiveBenchRow[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (ownClientRef.current) {
        ownClientRef.current.dispose();
        ownClientRef.current = null;
      }
    };
  }, []);

  async function ensureClient(): Promise<ChefClient> {
    if (externalClient) return externalClient;
    if (!ownClientRef.current) {
      setInitializing(true);
      try {
        const c = new ChefClient();
        await c.init();
        ownClientRef.current = c;
      } finally {
        setInitializing(false);
      }
    }
    return ownClientRef.current;
  }

  async function runBench() {
    setRunning(true);
    setRows([]);
    setErr(null);
    try {
      const client = await ensureClient();
      const chunk = new TextEncoder().encode("BloodyChef WASM benchmark line 0123456789abcdef\n");
      const data = new Uint8Array(SIZE);
      for (let i = 0; i < SIZE; i += 1) data[i] = chunk[i % chunk.length];
      const jsonRows = Array.from({ length: 8000 }, (_, i) => ({
        id: i,
        name: `item_${i}`,
        ok: i % 2 === 0,
      }));
      const jsonText = JSON.stringify(jsonRows, null, 2);
      const jsonBytes = new TextEncoder().encode(jsonText);

      const gzRes = await client.bake(
        { steps: [{ op: "gzip", enabled: true, breakpoint: false, args: [] }], inspect_step: -1 },
        data,
      );
      const b64GzRes = await client.bake(
        { steps: [{ op: "to_base64", enabled: true, breakpoint: false, args: [] }], inspect_step: -1 },
        gzRes.output,
      );

      const cases: Array<{
        name: string;
        size: number;
        input: Uint8Array;
        steps: Array<{ op: string; enabled: boolean; breakpoint: boolean; args: Array<{ key: string; value: string }> }>;
        jsFn?: () => Promise<unknown> | unknown;
      }> = [
        {
          name: "To Base64 (1 MiB)",
          size: SIZE,
          input: data,
          steps: [{ op: "to_base64", enabled: true, breakpoint: false, args: [] }],
          jsFn: () => jsBase64Encode(data),
        },
        {
          name: "SHA-256 (1 MiB)",
          size: SIZE,
          input: data,
          steps: [{ op: "sha256", enabled: true, breakpoint: false, args: [] }],
          jsFn: typeof crypto?.subtle !== "undefined" ? () => crypto.subtle.digest("SHA-256", data) : undefined,
        },
        {
          name: "Gzip -6 (1 MiB)",
          size: SIZE,
          input: data,
          steps: [{ op: "gzip", enabled: true, breakpoint: false, args: [] }],
          jsFn: typeof CompressionStream !== "undefined" ? () => jsGzip(data) : undefined,
        },
        {
          name: "Gunzip (1 MiB)",
          size: SIZE,
          input: gzRes.output,
          steps: [{ op: "gunzip", enabled: true, breakpoint: false, args: [] }],
          jsFn: typeof DecompressionStream !== "undefined" ? () => jsGunzip(gzRes.output) : undefined,
        },
        {
          name: "JSON Minify",
          size: jsonBytes.length,
          input: jsonBytes,
          steps: [{ op: "json_minify", enabled: true, breakpoint: false, args: [] }],
          jsFn: () => JSON.stringify(JSON.parse(jsonText)),
        },
        {
          name: "BLAKE3 (1 MiB)",
          size: SIZE,
          input: data,
          steps: [{ op: "blake3", enabled: true, breakpoint: false, args: [] }],
        },
        {
          name: "Zstd Compress (1 MiB)",
          size: SIZE,
          input: data,
          steps: [{ op: "zstd_compress", enabled: true, breakpoint: false, args: [] }],
        },
        {
          name: "LZ4 Compress (1 MiB)",
          size: SIZE,
          input: data,
          steps: [{ op: "lz4_compress", enabled: true, breakpoint: false, args: [] }],
        },
        {
          name: "Chain: B64d → Gunzip",
          size: SIZE,
          input: b64GzRes.output,
          steps: [
            { op: "from_base64", enabled: true, breakpoint: false, args: [] },
            { op: "gunzip", enabled: true, breakpoint: false, args: [] },
          ],
        },
      ];

      const next: LiveBenchRow[] = [];
      for (const c of cases) {
        const recipe = { steps: c.steps, inspect_step: -1 };
        const wr = await client.bake(recipe, c.input);
        if (!wr.meta.ok) throw new Error(`${c.name}: ${wr.meta.error}`);

        const totalTimes: number[] = [];
        const pureTimes: number[] = [];
        for (let iter = 0; iter < 5; iter += 1) {
          const t0 = performance.now();
          const r = await client.bake(recipe, c.input);
          totalTimes.push(performance.now() - t0);
          pureTimes.push(r.meta.total_duration_us / 1000);
          if (!r.meta.ok) throw new Error(`${c.name}: ${r.meta.error}`);
        }
        const wasmMs = median(totalTimes);
        const pureWasmMs = median(pureTimes);

        let jsMs: number | null = null;
        if (c.jsFn) {
          try {
            await c.jsFn();
            const jt: number[] = [];
            for (let iter = 0; iter < 5; iter += 1) {
              const j0 = performance.now();
              await c.jsFn();
              jt.push(performance.now() - j0);
            }
            jsMs = median(jt);
          } catch {
            jsMs = null;
          }
        }
        const mib = c.size / (1024 * 1024);
        next.push({
          name: c.name,
          wasmMs,
          pureWasmMs,
          jsMs,
          throughput: `${(mib / (wasmMs / 1000)).toFixed(1)} MiB/s`,
        });
        setRows([...next]);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setRunning(false);
    }
  }

  return (
    <div style="display:flex;flex-direction:column;gap:0.85rem">
      <div style="display:flex;flex-wrap:wrap;align-items:center;gap:0.75rem">
        <button
          type="button"
          class={externalClient ? "btn btn-primary" : "site-btn site-btn-primary"}
          disabled={running || initializing || (externalClient === null)}
          onClick={() => void runBench()}
        >
          {initializing ? "Loading WASM..." : running ? "Running 1 MiB Suite..." : "Run Live Benchmark"}
        </button>
        <span style="font-size:0.82rem;color:var(--muted)">
          1 warmup + median of 5 runs per workload (includes Web Worker transfer).
        </span>
      </div>
      {err && (
        <p class="step-error-msg" role="alert" style="color:var(--danger);margin:0">
          {err}
        </p>
      )}
      {rows.length > 0 && (
        <div
          class={externalClient ? "trace-scroll" : "table-wrapper"}
          tabindex={0}
          role="region"
          aria-label="Live WASM vs Browser JS benchmark results"
        >
          <table class={externalClient ? "trace-table" : "data-table"}>
            <caption class="sr-only">Live in-browser Blood WASM vs Browser JavaScript benchmark results</caption>
            <thead>
              <tr>
                <th scope="col">Workload</th>
                <th scope="col">WASM</th>
                <th scope="col">Browser JS</th>
                <th scope="col">Speed / Rate</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const faster = r.jsMs !== null && r.wasmMs <= r.jsMs;
                const ratio =
                  r.jsMs !== null
                    ? faster
                      ? `${(r.jsMs / r.wasmMs).toFixed(2)}× faster`
                      : `${(r.wasmMs / r.jsMs).toFixed(2)}× slower`
                    : r.throughput;
                return (
                  <tr key={r.name}>
                    <th scope="row">{r.name}</th>
                    <td>
                      {r.wasmMs.toFixed(2)} ms
                      {r.pureWasmMs > 0 && <span class="muted"> ({r.pureWasmMs.toFixed(2)} WASM)</span>}
                    </td>
                    <td>{r.jsMs !== null ? `${r.jsMs.toFixed(2)} ms` : "—"}</td>
                    <td class={r.jsMs !== null ? (faster ? "win-fast" : "win-slow") : undefined}>{ratio}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
