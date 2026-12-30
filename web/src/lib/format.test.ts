import { describe, expect, test } from "bun:test";
import { formatBytes, formatDurationUs, formatHexDump } from "./format";

describe("formatBytes", () => {
  test("formats B, KiB, and MiB boundaries", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1023)).toBe("1023 B");
    expect(formatBytes(1024)).toBe("1.0 KiB");
    expect(formatBytes(1536)).toBe("1.5 KiB");
    expect(formatBytes(1024 * 1024 - 1)).toBe("1024.0 KiB");
    expect(formatBytes(1024 * 1024)).toBe("1.00 MiB");
    expect(formatBytes(2.5 * 1024 * 1024)).toBe("2.50 MiB");
  });
});

describe("formatDurationUs", () => {
  test("formats µs, ms, and s", () => {
    expect(formatDurationUs(0)).toBe("0 µs");
    expect(formatDurationUs(420)).toBe("420 µs");
    expect(formatDurationUs(999)).toBe("999 µs");
    expect(formatDurationUs(1000)).toBe("1.00 ms");
    expect(formatDurationUs(1500)).toBe("1.50 ms");
    expect(formatDurationUs(999_999)).toBe("1000.00 ms");
    expect(formatDurationUs(1_000_000)).toBe("1.00 s");
    expect(formatDurationUs(2_500_000)).toBe("2.50 s");
  });
});

describe("formatHexDump", () => {
  test("handles empty input", () => {
    expect(formatHexDump(new Uint8Array())).toBe("(empty)");
  });

  test("formats partial row with printable ASCII edge bytes", () => {
    const out = formatHexDump(new Uint8Array([0x48, 0x69, 0x1f, 0x20, 0x7e, 0x7f, 0x21]));
    expect(out).toContain("00000000  48 69 1f 20 7e 7f 21");
    expect(out).toContain("|Hi. ~.!         |");
  });

  test("formats exact 16-byte rows and truncates over maxBytes", () => {
    const data = new Uint8Array(32).fill(0x41);
    const full = formatHexDump(data, 64);
    expect(full.split("\n").length).toBe(2);
    expect(full).toContain("00000010");

    const trunc = formatHexDump(data, 16);
    expect(trunc).toContain("truncated in hex preview");
  });
});
