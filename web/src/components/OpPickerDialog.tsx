import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { OpMeta } from "../types";

interface OpPickerDialogProps {
  open: boolean;
  catalog: OpMeta[];
  favorites: string[];
  onClose: () => void;
  onSelect: (op: OpMeta) => void;
  onToggleFavorite: (opId: string) => void;
}

export function OpPickerDialog(props: OpPickerDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (props.open && !el.open) {
      setQuery("");
      el.showModal();
      searchRef.current?.focus();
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

  const categories = useMemo(() => {
    const seen = new Set<string>();
    for (const op of props.catalog) seen.add(op.category);
    return ["All", "Favorites", ...Array.from(seen)];
  }, [props.catalog]);

  const indexedCatalog = useMemo(
    () =>
      props.catalog.map((op) => ({
        op,
        searchText: `${op.name} ${op.id} ${op.description} ${op.category} ${op.aliases.join(" ")}`.toLowerCase(),
      })),
    [props.catalog],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out: OpMeta[] = [];
    for (const item of indexedCatalog) {
      const op = item.op;
      if (category === "Favorites" && !props.favorites.includes(op.id)) continue;
      if (category !== "All" && category !== "Favorites" && op.category !== category) continue;
      if (q && !item.searchText.includes(q)) continue;
      out.push(op);
    }
    return out;
  }, [indexedCatalog, props.favorites, query, category]);

  return (
    <dialog
      ref={dialogRef}
      class="sheet-dialog"
      closedby="any"
      aria-labelledby="op-picker-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
        props.onClose();
      }}
    >
      <div class="dialog-header">
        <h2 id="op-picker-title" class="dialog-title">
          Add Operation
        </h2>
        <form method="dialog">
          <button type="submit" class="btn btn-icon btn-sm" aria-label="Close operation picker">
            ×
          </button>
        </form>
      </div>

      <div class="dialog-search-wrap">
        <input
          ref={searchRef}
          type="search"
          class="dialog-search"
          value={query}
          autofocus
          onInput={(ev) => setQuery((ev.currentTarget as HTMLInputElement).value)}
          placeholder="Search ops (base64, hex, sha256, gzip, json)..."
          aria-label="Search operations"
        />
      </div>

      <div class="chip-row" role="group" aria-label="Filter by category">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            class={`chip ${category === cat ? "chip-active" : ""}`}
            aria-pressed={category === cat}
            onClick={() => setCategory(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div class="dialog-search-meta" style="display:flex;align-items:center;justify-content:space-between;padding:0.25rem 0.9rem;font-size:0.75rem;color:var(--muted);">
        <span role="status" aria-live="polite">
          Showing {filtered.length} of {props.catalog.length} ops
        </span>
        {(query.trim() !== "" || category !== "All") && (
          <button
            type="button"
            class="btn btn-sm"
            onClick={() => {
              setQuery("");
              setCategory("All");
              searchRef.current?.focus();
            }}
          >
            Reset filter
          </button>
        )}
      </div>

      <ul class="picker-list">
        {filtered.length === 0 ? (
          <li class="muted pad-md">No matching operations.</li>
        ) : (
          filtered.map((op) => {
            const isFav = props.favorites.includes(op.id);
            return (
              <li key={op.id} class="picker-row">
                <button
                  type="button"
                  class="picker-item"
                  onClick={() => {
                    props.onSelect(op);
                    dialogRef.current?.close();
                  }}
                >
                  <div class="picker-item-head">
                    <span class="picker-name">{op.name}</span>
                    <span class="pane-badge">{op.category}</span>
                  </div>
                  <p class="picker-desc">{op.description}</p>
                </button>
                <button
                  type="button"
                  class={`btn btn-icon btn-sm fav-btn ${isFav ? "fav-active" : ""}`}
                  onClick={() => props.onToggleFavorite(op.id)}
                  aria-label={isFav ? `Unfavorite ${op.name}` : `Favorite ${op.name}`}
                  aria-pressed={isFav}
                >
                  {isFav ? "★" : "☆"}
                </button>
              </li>
            );
          })
        )}
      </ul>
    </dialog>
  );
}
