export interface ArgSpec {
  name: string;
  label: string;
  kind: "select" | "bool" | "number" | "text" | string;
  default_val: string;
  options: string[];
}

export interface OpMeta {
  id: string;
  name: string;
  category: string;
  description: string;
  aliases: string[];
  args: ArgSpec[];
}

export interface ArgKV {
  key: string;
  value: string;
}

export interface RecipeStep {
  uid: string;
  op: string;
  enabled: boolean;
  breakpoint?: boolean;
  args: ArgKV[];
}

export interface WireRecipe {
  steps: Array<{ op: string; enabled: boolean; breakpoint: boolean; args: ArgKV[] }>;
  inspect_step: number;
}

export interface StepTrace {
  op: string;
  enabled: boolean;
  duration_us: number;
  output_len: number;
  preview: string;
  error: string;
}

export interface BakeMeta {
  ok: boolean;
  error: string;
  error_step: number;
  stopped_at_step?: number;
  inspected_step?: number;
  detected_mime?: string;
  output_is_utf8: boolean;
  output_len: number;
  total_duration_us: number;
  steps: StepTrace[];
}

export interface BakeResult {
  meta: BakeMeta;
  output: Uint8Array;
}

export interface MagicSuggestion {
  op: string;
  label: string;
  confidence: number;
  reason: string;
  preview: string;
}

export type ThemePref = "system" | "light" | "dark";
export type DensityPref = "comfortable" | "compact";
export type LayoutPref = "auto" | "tabs" | "split";
export type FontSizePref = "sm" | "md" | "lg";
export type MobileTab = "input" | "recipe" | "output";
export type OutputMode = "text" | "hex" | "preview" | "trace";

export interface UserPrefs {
  theme: ThemePref;
  density: DensityPref;
  layout: LayoutPref;
  fontSize: FontSizePref;
  wordWrap: boolean;
  autoBake: boolean;
  favorites: string[];
}
