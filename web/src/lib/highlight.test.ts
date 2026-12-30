import { describe, expect, test } from "bun:test";
import { highlightForMime, tokenizeJson, tokenizeMarkup } from "./highlight";

describe("syntax highlighter", () => {
  test("tokenizes JSON keys, strings, numbers, keywords, and punctuation", () => {
    const tokens = tokenizeJson('{"name": "Ada", "n": 42, "ok": true, "x": null}');
    expect(tokens.some((t) => t.kind === "key" && t.text === '"name"')).toBe(true);
    expect(tokens.some((t) => t.kind === "string" && t.text === '"Ada"')).toBe(true);
    expect(tokens.some((t) => t.kind === "number" && t.text === "42")).toBe(true);
    expect(tokens.some((t) => t.kind === "keyword" && t.text === "true")).toBe(true);
    expect(tokens.some((t) => t.kind === "keyword" && t.text === "null")).toBe(true);
    expect(tokens.map((t) => t.text).join("")).toBe('{"name": "Ada", "n": 42, "ok": true, "x": null}');
  });

  test("tokenizes HTML/SVG tags, attributes, values, and comments losslessly", () => {
    const src = '<!-- c --><svg viewBox="0 0 10 10"><text>hi</text></svg>';
    const tokens = tokenizeMarkup(src);
    expect(tokens.some((t) => t.kind === "comment")).toBe(true);
    expect(tokens.some((t) => t.kind === "tag" && t.text === "svg")).toBe(true);
    expect(tokens.some((t) => t.kind === "attr" && t.text === "viewBox")).toBe(true);
    expect(tokens.some((t) => t.kind === "string" && t.text === '"0 0 10 10"')).toBe(true);
    expect(tokens.map((t) => t.text).join("")).toBe(src);
  });

  test("skips highlighting for plain text or huge payloads", () => {
    expect(highlightForMime("hello", "text/plain")).toBeNull();
    expect(highlightForMime("{}".repeat(30_000), "application/json")).toBeNull();
  });

  test("handles escaped JSON strings, exponents, and MIME dispatch losslessly", () => {
    const src = '{"msg": "hi \\"world\\"", "num": -1.25e+4}';
    const tokens = highlightForMime(src, "application/json");
    expect(tokens).not.toBeNull();
    expect(tokens!.some((t) => t.kind === "number" && t.text === "-1.25e+4")).toBe(true);
    expect(tokens!.map((t) => t.text).join("")).toBe(src);

    const svg = '<svg><rect width="10" height="10" /></svg>';
    const svgTokens = highlightForMime(svg, "image/svg+xml");
    expect(svgTokens).not.toBeNull();
    expect(svgTokens!.map((t) => t.text).join("")).toBe(svg);

    const html = "<p>ok</p>";
    const htmlTokens = highlightForMime(html, "text/html");
    expect(htmlTokens).not.toBeNull();
    expect(htmlTokens!.map((t) => t.text).join("")).toBe(html);

    const unterm = '{"broken';
    expect(tokenizeJson(unterm).map((t) => t.text).join("")).toBe(unterm);
  });
});
