import { describe, expect, test } from "bun:test";
import { decodeRecipeHash, encodeRecipeHash, toWireRecipe } from "./storage";
import type { RecipeStep } from "../types";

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
