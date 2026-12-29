import { useCallback, useEffect, useMemo, useRef, useState } from "preact/hooks";
import { BenchDialog } from "./components/BenchDialog";
import { Header } from "./components/Header";
import { ImportExportDialog } from "./components/ImportExportDialog";
import { InputPane } from "./components/InputPane";
import { OpPickerDialog } from "./components/OpPickerDialog";
import { OutputPane } from "./components/OutputPane";
import { RecipePane } from "./components/RecipePane";
import { SettingsDialog } from "./components/SettingsDialog";
import { importCyberChefUrl } from "./lib/cyberchef";
import { formatDurationUs } from "./lib/format";
import {
  clearPrefs,
  decodeRecipeHash,
  encodeRecipeHash,
  loadPrefs,
  nextStepUid,
  readStoredTheme,
  savePrefs,
  toWireRecipe,
} from "./lib/storage";
import type {
  BakeResult,
  MagicSuggestion,
  MobileTab,
  OpMeta,
  OutputMode,
  RecipeStep,
  UserPrefs,
} from "./types";
import { ChefClient } from "./worker/client";

const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: false });

const SAMPLE_INPUT = JSON.stringify(
  {
    app: "BloodyChef",
    engine: "Blood WASM",
    mobile_first: true,
    items: ["base64", "hex", "sha256", "gzip", "zstd", "brotli", "regex", "csv", "md"],
  },
  null,
  2,
);

const MIME_EXT: Record<string, string> = {
  "application/json": "json",
  "application/gzip": "gz",
  "application/zstd": "zst",
  "text/html": "html",
  "image/svg+xml": "svg",
  "image/png": "png",
  "image/jpeg": "jpg",
  "application/pdf": "pdf",
  "application/zip": "zip",
  "application/xml": "xml",
  "application/x-elf": "elf",
  "text/plain": "txt",
  "application/octet-stream": "bin",
};

function buildDefaultStep(op: OpMeta): RecipeStep {
  return {
    uid: nextStepUid(),
    op: op.id,
    enabled: true,
    breakpoint: false,
    args: op.args.map((a) => ({ key: a.name, value: a.default_val })),
  };
}

export function App() {
  const clientRef = useRef<ChefClient | null>(null);
  const bakeSeqRef = useRef(0);
  const magicSeqRef = useRef(0);

  const [prefs, setPrefs] = useState<UserPrefs>(() => loadPrefs());
  const [catalog, setCatalog] = useState<OpMeta[]>([]);
  const [wasmSize, setWasmSize] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  const [inputText, setInputText] = useState("Hello, BloodyChef!");
  const [rawFile, setRawFile] = useState<{ name: string; bytes: Uint8Array } | null>(null);
  const [steps, setSteps] = useState<RecipeStep[]>(() => {
    const fromHash = decodeRecipeHash(window.location.hash);
    if (fromHash && fromHash.length > 0) return fromHash;
    return [
      {
        uid: nextStepUid(),
        op: "to_base64",
        enabled: true,
        breakpoint: false,
        args: [{ key: "alphabet", value: "standard" }],
      },
    ];
  });
  const [inspectStep, setInspectStep] = useState(-1);

  const [result, setResult] = useState<BakeResult | null>(null);
  const [magic, setMagic] = useState<MagicSuggestion[]>([]);
  const [baking, setBaking] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [mobileTab, setMobileTab] = useState<MobileTab>("input");
  const [outputMode, setOutputMode] = useState<OutputMode>("text");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [ioOpen, setIoOpen] = useState(false);
  const [benchOpen, setBenchOpen] = useState(false);

  const showToast = useCallback((msg: string) => setToast(msg), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === "color-scheme") {
        setPrefs((prev) => ({ ...prev, theme: readStoredTheme() }));
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    const client = new ChefClient();
    clientRef.current = client;
    client
      .init()
      .then(({ catalog: ops, wasmSize: sz }) => {
        setCatalog(ops);
        setWasmSize(sz);
        setReady(true);
        if (window.location.hash.includes("recipe=") && !decodeRecipeHash(window.location.hash)) {
          try {
            const cc = importCyberChefUrl(window.location.hash, ops);
            if (cc.steps.length > 0) setSteps(cc.steps);
            if (cc.input !== undefined) {
              setRawFile(null);
              setInputText(cc.input);
            }
          } catch {
            // ignore non-CyberChef hashes
          }
        }
      })
      .catch((err) => {
        setInitError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      client.dispose();
      clientRef.current = null;
    };
  }, []);

  const inputBytes = useMemo(() => {
    if (rawFile) return rawFile.bytes;
    return encoder.encode(inputText);
  }, [rawFile, inputText]);

  const runBake = useCallback(async () => {
    const client = clientRef.current;
    if (!client || !ready) return;
    const seq = ++bakeSeqRef.current;
    setBaking(true);
    try {
      const res = await client.bake(toWireRecipe(steps, inspectStep), inputBytes);
      if (seq === bakeSeqRef.current) setResult(res);
    } catch (err) {
      if (seq === bakeSeqRef.current) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg !== "Cancelled") showToast(msg);
      }
    } finally {
      if (seq === bakeSeqRef.current) setBaking(false);
    }
  }, [ready, steps, inspectStep, inputBytes, showToast]);

  const handleStop = useCallback(() => {
    bakeSeqRef.current += 1;
    clientRef.current?.cancel();
    setBaking(false);
    showToast("Stopped worker");
    clientRef.current
      ?.init()
      .then(({ catalog: ops, wasmSize: sz }) => {
        setCatalog(ops);
        setWasmSize(sz);
        setReady(true);
      })
      .catch(() => {});
  }, [showToast]);

  useEffect(() => {
    if (!ready || !prefs.autoBake) return;
    const delay = inputBytes.length > 65536 ? 200 : 60;
    const timer = setTimeout(() => {
      void runBake();
    }, delay);
    return () => clearTimeout(timer);
  }, [ready, prefs.autoBake, inputBytes.length, runBake]);

  useEffect(() => {
    const client = clientRef.current;
    if (!client || !ready || inputBytes.length === 0) {
      setMagic([]);
      return;
    }
    const seq = ++magicSeqRef.current;
    const timer = setTimeout(() => {
      client
        .magic(inputBytes)
        .then((suggs) => {
          if (seq === magicSeqRef.current) setMagic(suggs);
        })
        .catch(() => {
          if (seq === magicSeqRef.current) setMagic([]);
        });
    }, 150);
    return () => clearTimeout(timer);
  }, [ready, inputBytes]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const mod = ev.metaKey || ev.ctrlKey;
      if (mod && ev.key.toLowerCase() === "k") {
        ev.preventDefault();
        setPickerOpen(true);
      } else if (mod && ev.key === "Enter") {
        ev.preventDefault();
        void runBake();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [runBake]);

  const updatePrefs = useCallback((patch: Partial<UserPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePrefs(next);
      return next;
    });
  }, []);

  const handleAddOp = useCallback(
    (op: OpMeta) => {
      setSteps((prev) => [...prev, buildDefaultStep(op)]);
      setMobileTab("recipe");
      showToast(`Added ${op.name}`);
    },
    [showToast],
  );

  const handleToggleFavorite = useCallback((opId: string) => {
    setPrefs((prev) => {
      const has = prev.favorites.includes(opId);
      const favorites = has ? prev.favorites.filter((x) => x !== opId) : [...prev.favorites, opId];
      const next = { ...prev, favorites };
      savePrefs(next);
      return next;
    });
  }, []);

  const handleApplyMagic = useCallback(
    (opId: string) => {
      const meta = catalog.find((o) => o.id === opId);
      if (!meta) return;
      setSteps((prev) => [...prev, buildDefaultStep(meta)]);
      setMobileTab("output");
      showToast(`Applied ${meta.name}`);
    },
    [catalog, showToast],
  );

  const handleToggleStep = useCallback((uid: string) => {
    setSteps((prev) => prev.map((s) => (s.uid === uid ? { ...s, enabled: !s.enabled } : s)));
  }, []);

  const handleToggleBreakpoint = useCallback((uid: string) => {
    setSteps((prev) => prev.map((s) => (s.uid === uid ? { ...s, breakpoint: !s.breakpoint } : s)));
  }, []);

  const handleRemoveStep = useCallback((uid: string) => {
    setSteps((prev) => prev.filter((s) => s.uid !== uid));
    setInspectStep(-1);
  }, []);

  const handleMoveStep = useCallback((index: number, delta: -1 | 1) => {
    setSteps((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = prev.slice();
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
    setInspectStep(-1);
  }, []);

  const handleUpdateArg = useCallback((uid: string, key: string, value: string) => {
    setSteps((prev) =>
      prev.map((s) => {
        if (s.uid !== uid) return s;
        const exists = s.args.some((a) => a.key === key);
        const args = exists
          ? s.args.map((a) => (a.key === key ? { key, value } : a))
          : [...s.args, { key, value }];
        return { ...s, args };
      }),
    );
  }, []);

  const handleLoadPreset = useCallback((preset: "encode_gz_b64" | "decode_b64_gz_json" | "sha256") => {
    setInspectStep(-1);
    if (preset === "encode_gz_b64") {
      setSteps([
        { uid: nextStepUid(), op: "gzip", enabled: true, breakpoint: false, args: [{ key: "level", value: "6" }] },
        { uid: nextStepUid(), op: "to_base64", enabled: true, breakpoint: false, args: [{ key: "alphabet", value: "standard" }] },
      ]);
    } else if (preset === "decode_b64_gz_json") {
      setSteps([
        { uid: nextStepUid(), op: "from_base64", enabled: true, breakpoint: false, args: [{ key: "alphabet", value: "standard" }, { key: "lenient", value: "true" }] },
        { uid: nextStepUid(), op: "gunzip", enabled: true, breakpoint: false, args: [{ key: "max_mb", value: "64" }] },
        { uid: nextStepUid(), op: "json_pretty", enabled: true, breakpoint: false, args: [{ key: "indent", value: "2" }] },
      ]);
    } else {
      setSteps([
        { uid: nextStepUid(), op: "sha256", enabled: true, breakpoint: false, args: [{ key: "case", value: "lower" }] },
      ]);
    }
  }, []);

  const handleShare = useCallback(async () => {
    const hash = encodeRecipeHash(steps);
    window.history.replaceState(null, "", hash);
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Share link copied");
    } catch {
      showToast("URL updated with recipe");
    }
  }, [steps, showToast]);

  const handleCopyOutput = useCallback(async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(decoder.decode(result.output));
      showToast("Output copied");
    } catch {
      showToast("Clipboard unavailable");
    }
  }, [result, showToast]);

  const handleDownloadOutput = useCallback(() => {
    if (!result) return;
    const mime = result.meta.detected_mime || (result.meta.output_is_utf8 ? "text/plain" : "application/octet-stream");
    const ext = MIME_EXT[mime] ?? (result.meta.output_is_utf8 ? "txt" : "bin");
    const blob = new Blob([result.output as BlobPart], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bloodychef-output.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }, [result]);

  const handleUseOutputAsInput = useCallback(() => {
    if (!result) return;
    if (result.meta.output_is_utf8) {
      setRawFile(null);
      setInputText(decoder.decode(result.output));
    } else {
      setRawFile({ name: "previous-output.bin", bytes: result.output.slice() });
    }
    setMobileTab("input");
    showToast("Output moved to Input");
  }, [result, showToast]);

  const lastDurationUs = result?.meta.total_duration_us ?? null;
  const lastOk = result?.meta.ok ?? null;

  return (
    <div
      class="app-shell"
      data-density={prefs.density}
      data-layout={prefs.layout}
      data-font-size={prefs.fontSize}
    >
      <Header
        wasmSize={wasmSize}
        ready={ready}
        baking={baking}
        autoBake={prefs.autoBake}
        lastDurationUs={lastDurationUs}
        lastOk={lastOk}
        onAddOp={() => setPickerOpen(true)}
        onBake={() => void runBake()}
        onStop={handleStop}
        onToggleAutoBake={() => updatePrefs({ autoBake: !prefs.autoBake })}
        onOpenBench={() => setBenchOpen(true)}
        onShare={() => void handleShare()}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {initError && (
        <div class="error-banner" role="alert">
          Failed to initialize Blood WASM: {initError}
        </div>
      )}

      <main class="workspace" data-active-tab={mobileTab}>
        <div class="pane-slot slot-recipe">
          <RecipePane
            steps={steps}
            catalog={catalog}
            traces={result?.meta.steps ?? []}
            errorStep={result?.meta.error_step ?? -1}
            inspectStep={inspectStep}
            onAddOp={() => setPickerOpen(true)}
            onOpenIO={() => setIoOpen(true)}
            onClear={() => {
              setSteps([]);
              setInspectStep(-1);
            }}
            onToggleStep={handleToggleStep}
            onToggleBreakpoint={handleToggleBreakpoint}
            onInspectStep={setInspectStep}
            onRemoveStep={handleRemoveStep}
            onMoveStep={handleMoveStep}
            onUpdateArg={handleUpdateArg}
            onLoadPreset={handleLoadPreset}
          />
        </div>

        <div class="pane-slot slot-input">
          <InputPane
            text={inputText}
            rawFile={rawFile}
            byteLen={inputBytes.length}
            wordWrap={prefs.wordWrap}
            magic={magic}
            onChangeText={(next) => {
              setRawFile(null);
              setInputText(next);
            }}
            onUploadFile={(name, bytes) => setRawFile({ name, bytes })}
            onClear={() => {
              setRawFile(null);
              setInputText("");
            }}
            onLoadSample={() => {
              setRawFile(null);
              setInputText(SAMPLE_INPUT);
            }}
            onApplyMagic={handleApplyMagic}
          />
        </div>

        <div class="pane-slot slot-output">
          <OutputPane
            result={result}
            mode={outputMode}
            wordWrap={prefs.wordWrap}
            inspectStep={inspectStep}
            onChangeMode={setOutputMode}
            onInspectStep={setInspectStep}
            onCopy={() => void handleCopyOutput()}
            onDownload={handleDownloadOutput}
            onUseAsInput={handleUseOutputAsInput}
          />
        </div>
      </main>

      <nav class="bottom-tabs" aria-label="Workspace panes">
        <button type="button" class={`tab-btn ${mobileTab === "input" ? "active" : ""}`} aria-pressed={mobileTab === "input"} onClick={() => setMobileTab("input")}>
          <span>Input</span>
        </button>
        <button type="button" class={`tab-btn ${mobileTab === "recipe" ? "active" : ""}`} aria-pressed={mobileTab === "recipe"} onClick={() => setMobileTab("recipe")}>
          <span>Recipe ({steps.length})</span>
        </button>
        <button type="button" class={`tab-btn ${mobileTab === "output" ? "active" : ""}`} aria-pressed={mobileTab === "output"} onClick={() => setMobileTab("output")}>
          <span>
            Output
            {lastDurationUs !== null ? ` · ${formatDurationUs(lastDurationUs)}` : ""}
          </span>
        </button>
      </nav>

      {toast && (
        <div class="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      <OpPickerDialog
        open={pickerOpen}
        catalog={catalog}
        favorites={prefs.favorites}
        onClose={() => setPickerOpen(false)}
        onSelect={handleAddOp}
        onToggleFavorite={handleToggleFavorite}
      />

      <ImportExportDialog
        open={ioOpen}
        steps={steps}
        catalog={catalog}
        onClose={() => setIoOpen(false)}
        onImport={(imported, unmapped, importedInput) => {
          setSteps(imported);
          setInspectStep(-1);
          if (importedInput !== undefined) {
            setRawFile(null);
            setInputText(importedInput);
          }
          showToast(
            unmapped.length > 0
              ? `Imported ${imported.length} ops (${unmapped.length} unsupported skipped)`
              : `Imported ${imported.length} ops`,
          );
        }}
      />

      <BenchDialog
        open={benchOpen}
        client={clientRef.current}
        onClose={() => setBenchOpen(false)}
      />

      <SettingsDialog
        open={settingsOpen}
        prefs={prefs}
        onClose={() => setSettingsOpen(false)}
        onUpdate={updatePrefs}
        onReset={() => {
          setPrefs(clearPrefs());
          showToast("Preferences reset");
        }}
      />
    </div>
  );
}
