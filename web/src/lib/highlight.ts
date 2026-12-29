export type TokenKind =
  | "plain"
  | "key"
  | "string"
  | "number"
  | "keyword"
  | "punct"
  | "tag"
  | "attr"
  | "comment";

export interface HighlightToken {
  kind: TokenKind;
  text: string;
}

export function tokenizeJson(src: string): HighlightToken[] {
  const out: HighlightToken[] = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    if (ch === " " || ch === "\t" || ch === "\n" || ch === "\r") {
      let j = i + 1;
      while (j < n && (src[j] === " " || src[j] === "\t" || src[j] === "\n" || src[j] === "\r")) {
        j += 1;
      }
      out.push({ kind: "plain", text: src.slice(i, j) });
      i = j;
      continue;
    }
    if (ch === '"') {
      let j = i + 1;
      while (j < n) {
        if (src[j] === "\\") {
          j += 2;
          continue;
        }
        if (src[j] === '"') {
          j += 1;
          break;
        }
        j += 1;
      }
      let k = j;
      while (k < n && (src[k] === " " || src[k] === "\t")) k += 1;
      const isKey = src[k] === ":";
      out.push({ kind: isKey ? "key" : "string", text: src.slice(i, j) });
      i = j;
      continue;
    }
    if (ch === "-" || (ch >= "0" && ch <= "9")) {
      let j = i + 1;
      while (j < n && /[0-9eE.+\-]/.test(src[j])) j += 1;
      out.push({ kind: "number", text: src.slice(i, j) });
      i = j;
      continue;
    }
    if (src.startsWith("true", i) || src.startsWith("null", i)) {
      out.push({ kind: "keyword", text: src.slice(i, i + 4) });
      i += 4;
      continue;
    }
    if (src.startsWith("false", i)) {
      out.push({ kind: "keyword", text: "false" });
      i += 5;
      continue;
    }
    if ("{}[]:,".includes(ch)) {
      out.push({ kind: "punct", text: ch });
      i += 1;
      continue;
    }
    out.push({ kind: "plain", text: ch });
    i += 1;
  }
  return out;
}

export function tokenizeMarkup(src: string): HighlightToken[] {
  const out: HighlightToken[] = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    if (src.startsWith("<!--", i)) {
      const end = src.indexOf("-->", i + 4);
      const stop = end === -1 ? n : end + 3;
      out.push({ kind: "comment", text: src.slice(i, stop) });
      i = stop;
      continue;
    }
    if (src[i] === "<") {
      const end = src.indexOf(">", i + 1);
      if (end === -1) {
        out.push({ kind: "plain", text: src.slice(i) });
        break;
      }
      const tagBody = src.slice(i + 1, end);
      out.push({ kind: "punct", text: "<" });
      const m = /^(\/?[A-Za-z0-9:_-]+)([\s\S]*?)(\/?)$/.exec(tagBody);
      if (!m) {
        out.push({ kind: "tag", text: tagBody });
      } else {
        out.push({ kind: "tag", text: m[1] });
        const attrs = m[2];
        if (attrs) {
          let p = 0;
          const attrRe = /([A-Za-z0-9:_-]+)(\s*=\s*)("[^"]*"|'[^']*'|[^\s>]+)/g;
          let am: RegExpExecArray | null;
          while ((am = attrRe.exec(attrs)) !== null) {
            if (am.index > p) out.push({ kind: "plain", text: attrs.slice(p, am.index) });
            out.push({ kind: "attr", text: am[1] });
            out.push({ kind: "punct", text: am[2] });
            out.push({ kind: "string", text: am[3] });
            p = am.index + am[0].length;
          }
          if (p < attrs.length) out.push({ kind: "plain", text: attrs.slice(p) });
        }
        if (m[3]) out.push({ kind: "punct", text: m[3] });
      }
      out.push({ kind: "punct", text: ">" });
      i = end + 1;
      continue;
    }
    const nextLt = src.indexOf("<", i);
    const stop = nextLt === -1 ? n : nextLt;
    out.push({ kind: "plain", text: src.slice(i, stop) });
    i = stop;
  }
  return out;
}

export function highlightForMime(src: string, mime?: string): HighlightToken[] | null {
  if (!mime || src.length === 0 || src.length > 200_000) return null;
  if (mime === "application/json") return tokenizeJson(src);
  if (mime === "text/html" || mime === "image/svg+xml" || mime === "application/xml") {
    return tokenizeMarkup(src);
  }
  return null;
}
