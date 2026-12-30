import { afterEach, describe, expect, test } from "bun:test";
import {
  clearPrefs,
  decodeDemoHash,
  decodeRecipeHash,
  DEFAULT_PREFS,
  encodeRecipeHash,
  loadPrefs,
  savePrefs,
  toWireRecipe,
} from "./storage";
import type { RecipeStep } from "../types";

const origLocalStorage = globalThis.localStorage;
const origDocument = globalThis.document;

function installMockDom(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  const meta = { content: "light dark" };
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    },
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      querySelector: (sel: string) => (sel === 'meta[name="color-scheme"]' ? meta : null),
    },
  });
  return { store, meta };
}

afterEach(() => {
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: origLocalStorage,
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: origDocument,
  });
});

describe("recipe hash serialization", () => {
  test("round-trips multi-step recipe with args, disabled flag, and UTF-8 values", () => {
    const steps: RecipeStep[] = [
      {
        uid: "local_1",
        op: "gzip",
        enabled: false,
        args: [{ key: "level", value: "9" }],
      },
      {
        uid: "local_2",
        op: "to_base64",
        enabled: true,
        args: [{ key: "note", value: "🔥BloodyChef日本語" }],
      },
    ];
    const hash = encodeRecipeHash(steps);
    expect(hash.startsWith("#recipe=")).toBe(true);

    const decoded = decodeRecipeHash(hash);
    expect(decoded).not.toBeNull();
    expect(decoded!.length).toBe(2);
    expect(decoded![0].op).toBe("gzip");
    expect(decoded![0].enabled).toBe(false);
    expect(decoded![0].args).toEqual([{ key: "level", value: "9" }]);
    expect(decoded![1].op).toBe("to_base64");
    expect(decoded![1].args).toEqual([{ key: "note", value: "🔥BloodyChef日本語" }]);
  });

  test("returns null for empty or malformed hashes", () => {
    expect(decodeRecipeHash("")).toBeNull();
    expect(decodeRecipeHash("#other=123")).toBeNull();
    expect(decodeRecipeHash("#recipe=!!!not_base64!!!")).toBeNull();
  });

  test("decodeRecipeHash handles breakpoint and skips malformed step entries", () => {
    const raw = JSON.stringify({
      steps: [
        { op: "rot13", enabled: false, breakpoint: true, args: [{ key: "shift", value: "5" }, { key: 123, value: "x" }] },
        { op: 42 },
        null,
      ],
    });
    const b64u = btoa(raw).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
    const decoded = decodeRecipeHash(`#recipe=${b64u}`);
    expect(decoded).not.toBeNull();
    expect(decoded!.length).toBe(1);
    expect(decoded![0].op).toBe("rot13");
    expect(decoded![0].enabled).toBe(false);
    expect(decoded![0].breakpoint).toBe(true);
    expect(decoded![0].args).toEqual([{ key: "shift", value: "5" }]);
  });

  test("decodeDemoHash extracts trimmed demo key and rejects empty values", () => {
    expect(decodeDemoHash("")).toBeNull();
    expect(decodeDemoHash("#recipe=abc")).toBeNull();
    expect(decodeDemoHash("#demo=   ")).toBeNull();
    expect(decodeDemoHash("#demo=sha256")).toBe("sha256");
    expect(decodeDemoHash("#foo=1&demo=jwt-inspect")).toBe("jwt-inspect");
  });

  test("toWireRecipe strips UI-only uid field", () => {
    const wire = toWireRecipe([
      { uid: "abc", op: "sha256", enabled: true, args: [{ key: "case", value: "upper" }] },
    ]);
    expect(wire).toEqual({
      steps: [{ op: "sha256", enabled: true, breakpoint: false, args: [{ key: "case", value: "upper" }] }],
      inspect_step: -1,
    });
    expect("uid" in wire.steps[0]).toBe(false);
  });
});

describe("preferences storage resilience", () => {
  test("falls back to defaults on corrupted JSON and invalid fields", () => {
    installMockDom({ "bloodychef:prefs:v1": "{not json", "color-scheme": "sepia" });
    expect(loadPrefs()).toEqual(DEFAULT_PREFS);

    installMockDom({
      "bloodychef:prefs:v1": JSON.stringify({
        density: "huge",
        layout: "grid",
        fontSize: "xl",
        wordWrap: "yes",
        autoBake: 0,
        favorites: ["sha256", 99, null, "to_hex"],
      }),
      "color-scheme": "dark",
    });
    expect(loadPrefs()).toEqual({
      theme: "dark",
      density: "comfortable",
      layout: "auto",
      fontSize: "md",
      wordWrap: true,
      autoBake: true,
      favorites: ["sha256", "to_hex"],
    });
  });

  test("savePrefs updates theme meta and clearPrefs resets storage", () => {
    const { store, meta } = installMockDom();
    savePrefs({
      theme: "light",
      density: "compact",
      layout: "split",
      fontSize: "lg",
      wordWrap: false,
      autoBake: false,
      favorites: ["blake3"],
    });
    expect(meta.content).toBe("light");
    expect(store.get("color-scheme")).toBe("light");
    expect(loadPrefs()).toEqual({
      theme: "light",
      density: "compact",
      layout: "split",
      fontSize: "lg",
      wordWrap: false,
      autoBake: false,
      favorites: ["blake3"],
    });

    const reset = clearPrefs();
    expect(reset).toEqual(DEFAULT_PREFS);
    expect(meta.content).toBe("light dark");
    expect(store.size).toBe(0);
  });
});
