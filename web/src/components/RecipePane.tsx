import { useMemo } from "preact/hooks";
import { formatBytes, formatDurationUs } from "../lib/format";
import type { OpMeta, RecipeStep, StepTrace } from "../types";

interface RecipePaneProps {
  steps: RecipeStep[];
  catalog: OpMeta[];
  traces: StepTrace[];
  errorStep: number;
  inspectStep: number;
  onAddOp: () => void;
  onOpenIO: () => void;
  onClear: () => void;
  onToggleStep: (uid: string) => void;
  onToggleBreakpoint: (uid: string) => void;
  onInspectStep: (index: number) => void;
  onRemoveStep: (uid: string) => void;
  onMoveStep: (index: number, delta: -1 | 1) => void;
  onUpdateArg: (uid: string, key: string, value: string) => void;
  onLoadPreset: (preset: "encode_gz_b64" | "decode_b64_gz_json" | "sha256") => void;
}

function getArgValue(step: RecipeStep, key: string, fallback: string): string {
  return step.args.find((a) => a.key === key)?.value ?? fallback;
}

export function RecipePane(props: RecipePaneProps) {
  const opMap = useMemo(() => new Map(props.catalog.map((o) => [o.id, o])), [props.catalog]);

  return (
    <section class="pane" aria-label="Recipe">
      <div class="pane-header">
        <div class="pane-title-group">
          <h2 class="pane-title">Recipe</h2>
          <span class="pane-badge">{props.steps.length}</span>
        </div>
        <div class="pane-actions">
          <button type="button" class="btn btn-sm btn-primary" onClick={props.onAddOp}>
            + Add
          </button>
          <button type="button" class="btn btn-sm" onClick={props.onOpenIO}>
            JSON
          </button>
          {props.steps.length > 0 && (
            <button type="button" class="btn btn-sm" onClick={props.onClear}>
              Clear
            </button>
          )}
        </div>
      </div>

      <div class="recipe-body">
        {props.steps.length === 0 ? (
          <div class="empty-state">
            <p class="empty-title">No operations yet</p>
            <p class="muted">Tap <strong>+ Add</strong> to search {props.catalog.length} ops, or start from a preset:</p>
            <div class="preset-list">
              <button type="button" class="btn" onClick={() => props.onLoadPreset("encode_gz_b64")}>
                Gzip → To Base64
              </button>
              <button type="button" class="btn" onClick={() => props.onLoadPreset("decode_b64_gz_json")}>
                From Base64 → Gunzip → JSON
              </button>
              <button type="button" class="btn" onClick={() => props.onLoadPreset("sha256")}>
                SHA-256 Digest
              </button>
            </div>
          </div>
        ) : (
          <ol class="step-list">
            {props.steps.map((step, index) => {
              const meta = opMap.get(step.op);
              const trace = props.traces[index];
              const isErr = props.errorStep === index;
              const isInsp = props.inspectStep === index;
              return (
                <li
                  key={step.uid}
                  class={`step-card ${!step.enabled ? "step-disabled" : ""} ${isErr ? "step-error" : ""} ${isInsp ? "step-inspected" : ""}`}
                >
                  <div class="step-head">
                    <button
                      type="button"
                      class="step-title-btn"
                      onClick={() => props.onInspectStep(isInsp ? -1 : index)}
                      title={isInsp ? "Return to final output" : "Inspect output at this step"}
                    >
                      <span class="step-index">{index + 1}</span>
                      <span class="step-name">{meta?.name ?? step.op}</span>
                      {trace && step.enabled && !isErr && (
                        <span class="step-metric">
                          {formatDurationUs(trace.duration_us)} · {formatBytes(trace.output_len)}
                        </span>
                      )}
                    </button>

                    <div class="step-controls">
                      <button
                        type="button"
                        class={`btn btn-icon btn-sm bp-btn ${step.breakpoint ? "bp-active" : ""}`}
                        onClick={() => props.onToggleBreakpoint(step.uid)}
                        aria-label={`${step.breakpoint ? "Remove" : "Set"} breakpoint on ${meta?.name ?? step.op}`}
                        aria-pressed={Boolean(step.breakpoint)}
                        title="Toggle breakpoint"
                      >
                        ●
                      </button>

                      <label class="step-switch" title={step.enabled ? "Disable step" : "Enable step"}>
                        <input
                          type="checkbox"
                          checked={step.enabled}
                          onChange={() => props.onToggleStep(step.uid)}
                          aria-label={`Enable ${meta?.name ?? step.op}`}
                        />
                        <span class="sr-only">Enable</span>
                      </label>

                      <button
                        type="button"
                        class="btn btn-icon btn-sm"
                        disabled={index === 0}
                        onClick={() => props.onMoveStep(index, -1)}
                        aria-label={`Move ${meta?.name ?? step.op} up`}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        class="btn btn-icon btn-sm"
                        disabled={index === props.steps.length - 1}
                        onClick={() => props.onMoveStep(index, 1)}
                        aria-label={`Move ${meta?.name ?? step.op} down`}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        class="btn btn-icon btn-sm"
                        onClick={() => props.onRemoveStep(step.uid)}
                        aria-label={`Remove ${meta?.name ?? step.op}`}
                      >
                        ×
                      </button>
                    </div>
                  </div>

                  {meta && meta.args.length > 0 && (
                    <div class="step-args">
                      {meta.args.map((arg) => {
                        const val = getArgValue(step, arg.name, arg.default_val);
                        const fieldId = `${step.uid}_${arg.name}`;
                        if (arg.kind === "select") {
                          return (
                            <label key={arg.name} class="arg-field" for={fieldId}>
                              <span class="arg-label">{arg.label}</span>
                              <select
                                id={fieldId}
                                value={val}
                                onChange={(ev) =>
                                  props.onUpdateArg(
                                    step.uid,
                                    arg.name,
                                    (ev.currentTarget as HTMLSelectElement).value,
                                  )
                                }
                              >
                                {arg.options.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            </label>
                          );
                        }
                        if (arg.kind === "bool") {
                          const checked = val === "true" || val === "1";
                          return (
                            <label key={arg.name} class="arg-check">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(ev) =>
                                  props.onUpdateArg(
                                    step.uid,
                                    arg.name,
                                    (ev.currentTarget as HTMLInputElement).checked ? "true" : "false",
                                  )
                                }
                              />
                              <span>{arg.label}</span>
                            </label>
                          );
                        }
                        return (
                          <label key={arg.name} class="arg-field" for={fieldId}>
                            <span class="arg-label">{arg.label}</span>
                            <input
                              id={fieldId}
                              type={arg.kind === "number" ? "number" : "text"}
                              value={val}
                              onInput={(ev) =>
                                props.onUpdateArg(
                                  step.uid,
                                  arg.name,
                                  (ev.currentTarget as HTMLInputElement).value,
                                )
                              }
                            />
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {isErr && trace?.error && (
                    <p class="step-error-msg" role="alert">
                      {trace.error}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
