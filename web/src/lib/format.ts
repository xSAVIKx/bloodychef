export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

export function formatDurationUs(us: number): string {
  if (us < 1000) return `${us} µs`;
  if (us < 1_000_000) return `${(us / 1000).toFixed(2)} ms`;
  return `${(us / 1_000_000).toFixed(2)} s`;
}

export function formatHexDump(bytes: Uint8Array, maxBytes = 16384): string {
  if (bytes.length === 0) return "(empty)";
  const limit = Math.min(bytes.length, maxBytes);
  const lines: string[] = [];
  for (let offset = 0; offset < limit; offset += 16) {
    const addr = offset.toString(16).padStart(8, "0");
    let hexLeft = "";
    let hexRight = "";
    let ascii = "";
    for (let i = 0; i < 16; i += 1) {
      if (offset + i < limit) {
        const b = bytes[offset + i];
        const hh = b.toString(16).padStart(2, "0");
        if (i < 8) hexLeft += `${hh} `;
        else hexRight += `${hh} `;
        ascii += b >= 0x20 && b <= 0x7e ? String.fromCharCode(b) : ".";
      } else {
        if (i < 8) hexLeft += "   ";
        else hexRight += "   ";
        ascii += " ";
      }
    }
    lines.push(`${addr}  ${hexLeft} ${hexRight} |${ascii}|`);
  }
  if (bytes.length > limit) {
    lines.push(`... (${formatBytes(bytes.length - limit)} more truncated in hex preview; download for full output)`);
  }
  return lines.join("\n");
}
