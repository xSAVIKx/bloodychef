import { useEffect, useRef, useState } from "preact/hooks";
import type { DensityPref, FontSizePref, LayoutPref, ThemePref, UserPrefs } from "../types";

interface SettingsDialogProps {
  open: boolean;
  prefs: UserPrefs;
  onClose: () => void;
  onUpdate: (patch: Partial<UserPrefs>) => void;
  onReset: () => void;
}

export function SettingsDialog(props: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [sysScheme, setSysScheme] = useState<"light" | "dark">("dark");

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSysScheme(mq.matches ? "dark" : "light");
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (props.open && !el.open) {
      el.showModal();
    } else if (!props.open && el.open) {
      el.close();
    }
  }, [props.open]);

  // Safari fallback for <dialog closedby="any">
  useEffect(() => {
    const el = dialogRef.current;
    if (!el || "closedBy" in HTMLDialogElement.prototype) return;
    let pressedOutside = false;
    const outside = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) el.close();
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      class="sheet-dialog"
      closedby="any"
      aria-labelledby="settings-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
        props.onClose();
      }}
    >
      <div class="dialog-header">
        <h2 id="settings-title" class="dialog-title">
          Settings &amp; Layout
        </h2>
        <form method="dialog">
          <button type="submit" autofocus class="btn btn-icon btn-sm" aria-label="Close settings">
            ×
          </button>
        </form>
      </div>

      <div class="settings-body">
        <fieldset class="setting-group">
          <legend>Theme</legend>
          <div class="seg-row">
            {(["system", "light", "dark"] as ThemePref[]).map((opt) => (
              <button
                key={opt}
                type="button"
                class={`seg-btn ${props.prefs.theme === opt ? "active" : ""}`}
                onClick={() => props.onUpdate({ theme: opt })}
                aria-pressed={props.prefs.theme === opt}
              >
                {opt === "system" ? `System (${sysScheme})` : opt === "light" ? "Light" : "Dark"}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset class="setting-group">
          <legend>Layout mode</legend>
          <div class="seg-row">
            {(
              [
                ["auto", "Auto"],
                ["tabs", "Tabs"],
                ["split", "Split"],
              ] as Array<[LayoutPref, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                class={`seg-btn ${props.prefs.layout === val ? "active" : ""}`}
                onClick={() => props.onUpdate({ layout: val })}
                aria-pressed={props.prefs.layout === val}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset class="setting-group">
          <legend>Density</legend>
          <div class="seg-row">
            {(["comfortable", "compact"] as DensityPref[]).map((opt) => (
              <button
                key={opt}
                type="button"
                class={`seg-btn ${props.prefs.density === opt ? "active" : ""}`}
                onClick={() => props.onUpdate({ density: opt })}
                aria-pressed={props.prefs.density === opt}
              >
                {opt === "comfortable" ? "Comfortable" : "Compact"}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset class="setting-group">
          <legend>Editor font size</legend>
          <div class="seg-row">
            {(
              [
                ["sm", "Small"],
                ["md", "Medium"],
                ["lg", "Large"],
              ] as Array<[FontSizePref, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                class={`seg-btn ${props.prefs.fontSize === val ? "active" : ""}`}
                onClick={() => props.onUpdate({ fontSize: val })}
                aria-pressed={props.prefs.fontSize === val}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        <div class="setting-checks">
          <label class="arg-check">
            <input
              type="checkbox"
              checked={props.prefs.wordWrap}
              onChange={(ev) =>
                props.onUpdate({ wordWrap: (ev.currentTarget as HTMLInputElement).checked })
              }
            />
            <span>Word wrap in Input &amp; Output</span>
          </label>
          <label class="arg-check">
            <input
              type="checkbox"
              checked={props.prefs.autoBake}
              onChange={(ev) =>
                props.onUpdate({ autoBake: (ev.currentTarget as HTMLInputElement).checked })
              }
            />
            <span>Auto-bake as you type</span>
          </label>
        </div>

        <div class="settings-footer">
          <button type="button" class="btn" onClick={props.onReset}>
            Reset defaults
          </button>
          <p class="muted small-note">
            All processing runs locally in Blood WebAssembly. Pre-alpha Blood crypto is unaudited.
          </p>
        </div>
      </div>
    </dialog>
  );
}
