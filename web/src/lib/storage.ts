import type { RecipeStep, ThemePref, UserPrefs, WireRecipe } from "../types";

const PREFS_KEY = "bloodychef:prefs:v1";
const THEME_KEY = "color-scheme";

export const DEFAULT_PREFS: UserPrefs = {
  theme: "system",
  density: "comfortable",
  layout: "auto",
  fontSize: "md",
  wordWrap: true,
  autoBake: true,
  favorites: ["to_base64", "from_base64", "sha256", "json_pretty"],
};

export function readStoredTheme(): ThemePref {
  try {
    const raw = localStorage.getItem(THEME_KEY);
    if (raw === "light" || raw === "dark") return raw;
  } catch {
    // ignore storage failures
  }
  return "system";
}

export function applyThemeMeta(theme: ThemePref): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  const content = theme === "system" ? "light dark" : theme;
  if (meta) {
    meta.content = content;
  }
  try {
    if (theme === "system") {
      localStorage.removeItem(THEME_KEY);
    } else {
      localStorage.setItem(THEME_KEY, theme);
    }
  } catch {
    // ignore storage failures
  }
}

export function loadPrefs(): UserPrefs {
  const theme = readStoredTheme();
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS, theme };
    const parsed = JSON.parse(raw) as Partial<UserPrefs>;
    return {
      theme,
      density: parsed.density === "compact" ? "compact" : "comfortable",
      layout: parsed.layout === "tabs" || parsed.layout === "split" ? parsed.layout : "auto",
      fontSize: parsed.fontSize === "sm" || parsed.fontSize === "lg" ? parsed.fontSize : "md",
      wordWrap: typeof parsed.wordWrap === "boolean" ? parsed.wordWrap : DEFAULT_PREFS.wordWrap,
      autoBake: typeof parsed.autoBake === "boolean" ? parsed.autoBake : DEFAULT_PREFS.autoBake,
      favorites: Array.isArray(parsed.favorites)
        ? parsed.favorites.filter((x): x is string => typeof x === "string")
        : DEFAULT_PREFS.favorites,
    };
  } catch {
    return { ...DEFAULT_PREFS, theme };
  }
}

export function savePrefs(prefs: UserPrefs): void {
  applyThemeMeta(prefs.theme);
  try {
    const { theme: _theme, ...rest } = prefs;
    localStorage.setItem(PREFS_KEY, JSON.stringify(rest));
  } catch {
    // ignore storage failures
  }
}

export function clearPrefs(): UserPrefs {
  try {
    localStorage.removeItem(PREFS_KEY);
    localStorage.removeItem(THEME_KEY);
  } catch {
    // ignore storage failures
  }
  applyThemeMeta("system");
  return { ...DEFAULT_PREFS };
}

let uidCounter = 1;
export function nextStepUid(): string {
  uidCounter += 1;
  return `s_${Date.now().toString(36)}_${uidCounter.toString(36)}`;
}

export function toWireRecipe(steps: RecipeStep[], inspectStep = -1): WireRecipe {
  return {
    steps: steps.map((s) => ({
      op: s.op,
      enabled: s.enabled,
      breakpoint: Boolean(s.breakpoint),
      args: s.args.map((a) => ({ key: a.key, value: a.value })),
    })),
    inspect_step: inspectStep,
  };
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 1) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(b64u: string): Uint8Array {
  const padded = b64u.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (padded.length % 4)) % 4;
  const bin = atob(padded + "=".repeat(padLen));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export function encodeRecipeHash(steps: RecipeStep[]): string {
  const json = JSON.stringify(toWireRecipe(steps));
  const encoded = bytesToBase64Url(new TextEncoder().encode(json));
  return `#recipe=${encoded}`;
}

export function decodeDemoHash(hash: string): string | null {
  if (!hash || !hash.includes("demo=")) return null;
  try {
    const raw = hash.startsWith("#") ? hash.slice(1) : hash;
    const params = new URLSearchParams(raw);
    const key = params.get("demo")?.trim();
    return key ? key : null;
  } catch {
    return null;
  }
}

export function decodeRecipeHash(hash: string): RecipeStep[] | null {
  if (!hash || !hash.includes("recipe=")) return null;
  try {
    const raw = hash.startsWith("#") ? hash.slice(1) : hash;
    const params = new URLSearchParams(raw);
    const payload = params.get("recipe");
    if (!payload) return null;
    const json = new TextDecoder().decode(base64UrlToBytes(payload));
    const parsed = JSON.parse(json) as WireRecipe;
    if (!parsed || !Array.isArray(parsed.steps)) return null;
    return parsed.steps
      .filter((s) => s && typeof s.op === "string")
      .map((s) => ({
        uid: nextStepUid(),
        op: s.op,
        enabled: s.enabled !== false,
        breakpoint: Boolean(s.breakpoint),
        args: Array.isArray(s.args)
          ? s.args.filter((a) => a && typeof a.key === "string" && typeof a.value === "string")
          : [],
      }));
  } catch {
    return null;
  }
}
