export interface CyberChefBenchRow {
  workload: string;
  nativeMs: number;
  wasmMs: number;
  ccMs: number;
  speedup: number;
}

export interface CrossBenchRow {
  workload: string;
  blood: string;
  rust: string;
  os: string;
  vsRust: string;
  vsOs: string;
  vsRustFaster: boolean | null;
  vsOsFaster: boolean | null;
}

export interface ScalingRow {
  metric: string;
  blood: string;
  alt: string;
  notes: string;
}

export interface BarComparison {
  label: string;
  bloodMs: number;
  altMs: number;
  altName: string;
  speedupLabel: string;
  faster: boolean;
}

export const CYBERCHEF_ROWS: CyberChefBenchRow[] = [
  { workload: "To Hex (1 MiB)", nativeMs: 3.77, wasmMs: 2.22, ccMs: 216.76, speedup: 97.42 },
  { workload: "XOR (1 MiB, key='42')", nativeMs: 2.61, wasmMs: 1.08, ccMs: 91.74, speedup: 84.57 },
  { workload: "To Base64 (1 MiB)", nativeMs: 3.09, wasmMs: 3.20, ccMs: 142.78, speedup: 44.68 },
  { workload: "MD5 (1 MiB)", nativeMs: 3.34, wasmMs: 2.28, ccMs: 89.35, speedup: 39.17 },
  { workload: "Gunzip (1 MiB)", nativeMs: 2.75, wasmMs: 1.73, ccMs: 33.76, speedup: 19.51 },
  { workload: "Gzip (1 MiB)", nativeMs: 4.02, wasmMs: 9.71, ccMs: 146.21, speedup: 15.06 },
  { workload: "From Base64 (1 MiB)", nativeMs: 4.09, wasmMs: 2.49, ccMs: 33.76, speedup: 13.55 },
  { workload: "SHA-256 (1 MiB)", nativeMs: 3.37, wasmMs: 7.35, ccMs: 91.04, speedup: 12.39 },
  { workload: "Chain: B64d → Gunzip → JSON", nativeMs: 8.09, wasmMs: 10.64, ccMs: 49.61, speedup: 4.66 },
  { workload: "JSON Minify (~1 MiB)", nativeMs: 7.37, wasmMs: 8.20, ccMs: 26.93, speedup: 3.28 },
];

export const CYBERCHEF_BARS: BarComparison[] = [
  { label: "To Hex (1 MiB)", bloodMs: 2.22, altMs: 216.76, altName: "CyberChef JS", speedupLabel: "97.4× faster", faster: true },
  { label: "XOR (1 MiB)", bloodMs: 1.08, altMs: 91.74, altName: "CyberChef JS", speedupLabel: "84.6× faster", faster: true },
  { label: "To Base64 (1 MiB)", bloodMs: 3.20, altMs: 142.78, altName: "CyberChef JS", speedupLabel: "44.7× faster", faster: true },
  { label: "MD5 (1 MiB)", bloodMs: 2.28, altMs: 89.35, altName: "CyberChef JS", speedupLabel: "39.2× faster", faster: true },
  { label: "Gunzip (1 MiB)", bloodMs: 1.73, altMs: 33.76, altName: "CyberChef JS", speedupLabel: "19.5× faster", faster: true },
  { label: "Gzip (1 MiB)", bloodMs: 9.71, altMs: 146.21, altName: "CyberChef JS", speedupLabel: "15.1× faster", faster: true },
  { label: "SHA-256 (1 MiB)", bloodMs: 7.35, altMs: 91.04, altName: "CyberChef JS", speedupLabel: "12.4× faster", faster: true },
];

export const RUST_LINUX_BARS: BarComparison[] = [
  { label: "Hex Dump (1 MiB)", bloodMs: 3.69, altMs: 170.48, altName: "uutils od", speedupLabel: "46.2× faster", faster: true },
  { label: "JSON Minify (~2 MiB)", bloodMs: 9.29, altMs: 50.39, altName: "jaq -c .", speedupLabel: "5.42× faster", faster: true },
  { label: "Base32 Encode (4 MiB)", bloodMs: 1.36, altMs: 4.79, altName: "uutils base32", speedupLabel: "3.52× faster", faster: true },
  { label: "Base64 Encode (32 MiB)", bloodMs: 5.21, altMs: 16.67, altName: "uutils base64", speedupLabel: "3.20× faster", faster: true },
  { label: "Regex Match (4 MiB)", bloodMs: 7.23, altMs: 22.76, altName: "rg -o", speedupLabel: "3.15× faster", faster: true },
  { label: "Base64 Decode (4 MiB)", bloodMs: 5.39, altMs: 15.07, altName: "uutils base64 -d", speedupLabel: "2.79× faster", faster: true },
  { label: "Base64 Encode (4 MiB)", bloodMs: 1.38, altMs: 2.99, altName: "uutils base64", speedupLabel: "2.16× faster", faster: true },
  { label: "SHA-512 (4 MiB)", bloodMs: 7.55, altMs: 9.35, altName: "uutils sha512sum", speedupLabel: "1.24× faster", faster: true },
];

export const LINUX_META =
  "ubuntu-latest · AMD EPYC 7763 (4 cores) · Blood 0.0.26 · hyperfine 2.0.0 · uutils/coreutils 0.13.0 · jaq 3.2.0 · b3sum 1.8.9 · ripgrep 15.1.0 · run 52697951090";

export const LINUX_ROWS: CrossBenchRow[] = [
  { workload: "Base64 Encode (4 MiB)", blood: "1.38 ms (bchef-b64: 1.27 ms)", rust: "uutils base64: 2.99 ms", os: "GNU base64: 4.46 ms", vsRust: "2.16× faster", vsOs: "3.23× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "Base64 Decode (4 MiB)", blood: "5.39 ms", rust: "uutils base64 -d: 15.07 ms", os: "GNU base64 -d: 26.51 ms", vsRust: "2.79× faster", vsOs: "4.92× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "Base32 Encode (4 MiB)", blood: "1.36 ms", rust: "uutils base32: 4.79 ms", os: "GNU base32: 43.60 ms", vsRust: "3.52× faster", vsOs: "32.08× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "SHA-256 (4 MiB)", blood: "3.68 ms (bchef-hash: 3.59 ms)", rust: "uutils sha256sum: 4.03 ms", os: "GNU sha256sum: 5.14 ms", vsRust: "1.09× faster", vsOs: "1.40× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "SHA-1 (4 MiB)", blood: "3.55 ms", rust: "uutils sha1sum: 3.84 ms", os: "GNU sha1sum: 4.97 ms", vsRust: "1.08× faster", vsOs: "1.40× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "SHA-512 (4 MiB)", blood: "7.55 ms", rust: "uutils sha512sum: 9.35 ms", os: "GNU sha512sum: 10.54 ms", vsRust: "1.24× faster", vsOs: "1.39× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "MD5 (4 MiB)", blood: "9.40 ms", rust: "uutils md5sum: 8.76 ms", os: "GNU md5sum: 10.14 ms", vsRust: "1.07× slower", vsOs: "1.08× faster", vsRustFaster: false, vsOsFaster: true },
  { workload: "BLAKE2b (4 MiB)", blood: "5.48 ms", rust: "uutils b2sum: 5.59 ms", os: "GNU b2sum: 6.69 ms", vsRust: "1.02× faster", vsOs: "1.22× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "BLAKE3 (4 MiB)", blood: "2.19 ms (bchef-hash: 2.12 ms)", rust: "b3sum (1T): 1.69 ms / (MT): 1.33 ms", os: "—", vsRust: "1.30× slower", vsOs: "—", vsRustFaster: false, vsOsFaster: null },
  { workload: "JSON Minify (~2 MiB)", blood: "9.29 ms (bchef-json: 9.22 ms)", rust: "jaq -c .: 50.39 ms", os: "jq -c .: 96.12 ms", vsRust: "5.42× faster", vsOs: "10.35× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "Regex Match (4 MiB)", blood: "7.23 ms", rust: "rg -o: 22.76 ms", os: "—", vsRust: "3.15× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Hex Dump (1 MiB)", blood: "3.69 ms", rust: "uutils od: 170.48 ms", os: "GNU od: 163.96 ms", vsRust: "46.22× faster", vsOs: "44.46× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "Gzip -6 Compress (4 MiB)", blood: "13.32 ms (bchef-gz: 13.28 ms)", rust: "—", os: "gzip -6: 9.67 ms", vsRust: "—", vsOs: "1.38× slower", vsRustFaster: null, vsOsFaster: false },
  { workload: "Gunzip Decompress (4 MiB)", blood: "2.39 ms (bchef-gz: 2.34 ms)", rust: "—", os: "gzip -dc: 2.93 ms", vsRust: "—", vsOs: "1.22× faster", vsRustFaster: null, vsOsFaster: true },
  { workload: "Zstd Compress (4 MiB)", blood: "2.11 ms", rust: "—", os: "zstd -c: 6.44 ms", vsRust: "—", vsOs: "3.06× faster", vsRustFaster: null, vsOsFaster: true },
  { workload: "Zstd Decompress (4 MiB)", blood: "2.43 ms", rust: "—", os: "zstd -dc: 3.61 ms", vsRust: "—", vsOs: "1.48× faster", vsRustFaster: null, vsOsFaster: true },
  { workload: "Base64 Encode (32 MiB)", blood: "5.21 ms", rust: "uutils base64: 16.67 ms", os: "GNU base64: 20.27 ms", vsRust: "3.20× faster", vsOs: "3.89× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "Gunzip Decompress (32 MiB)", blood: "12.76 ms", rust: "—", os: "gzip -dc: 18.69 ms", vsRust: "—", vsOs: "1.46× faster", vsRustFaster: null, vsOsFaster: true },
];

export const MACOS_META =
  "macos-latest · Apple M1 Virtual (arm64, 3 cores) · Blood 0.0.26 · hyperfine 2.0.0 · uutils/coreutils 0.13.0 · jaq 3.2.0 · b3sum 1.8.9 · ripgrep 16.0.0 · run 52697951090";

export const MACOS_ROWS: CrossBenchRow[] = [
  { workload: "Base64 Encode (4 MiB)", blood: "4.56 ms (bchef-b64: 7.37 ms)", rust: "uutils base64: 5.15 ms", os: "—", vsRust: "1.13× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Base64 Decode (4 MiB)", blood: "9.70 ms", rust: "uutils base64 -d: 26.64 ms", os: "—", vsRust: "2.75× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Base32 Encode (4 MiB)", blood: "1.60 ms", rust: "uutils base32: 7.30 ms", os: "—", vsRust: "4.57× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "SHA-256 (4 MiB)", blood: "5.03 ms (bchef-hash: 2.75 ms)", rust: "uutils sha256sum: 6.52 ms", os: "GNU sha256sum: 7.44 ms", vsRust: "1.30× faster", vsOs: "1.48× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "SHA-1 (4 MiB)", blood: "8.91 ms", rust: "uutils sha1sum: 7.42 ms", os: "GNU sha1sum: 4.99 ms", vsRust: "1.20× slower", vsOs: "1.79× slower", vsRustFaster: false, vsOsFaster: false },
  { workload: "SHA-512 (4 MiB)", blood: "5.98 ms", rust: "uutils sha512sum: 11.84 ms", os: "GNU sha512sum: 8.66 ms", vsRust: "1.98× faster", vsOs: "1.45× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "MD5 (4 MiB)", blood: "13.36 ms", rust: "uutils md5sum: 18.05 ms", os: "GNU md5sum: 14.26 ms", vsRust: "1.35× faster", vsOs: "1.07× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "BLAKE2b (4 MiB)", blood: "16.61 ms", rust: "uutils b2sum: 15.75 ms", os: "—", vsRust: "1.05× slower", vsOs: "—", vsRustFaster: false, vsOsFaster: null },
  { workload: "BLAKE3 (4 MiB)", blood: "8.49 ms (bchef-hash: 3.90 ms)", rust: "b3sum (1T): 3.67 ms / (MT): 5.87 ms", os: "—", vsRust: "2.32× slower", vsOs: "—", vsRustFaster: false, vsOsFaster: null },
  { workload: "JSON Minify (~2 MiB)", blood: "14.60 ms (bchef-json: 15.26 ms)", rust: "jaq -c .: 50.31 ms", os: "jq -c .: 168.58 ms", vsRust: "3.44× faster", vsOs: "11.54× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "Regex Match (4 MiB)", blood: "5.23 ms", rust: "rg -o: 17.29 ms", os: "—", vsRust: "3.31× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Hex Dump (1 MiB)", blood: "6.00 ms", rust: "uutils od: 190.87 ms", os: "GNU od: 126.07 ms", vsRust: "31.79× faster", vsOs: "20.99× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "Gzip -6 Compress (4 MiB)", blood: "17.73 ms (bchef-gz: 16.22 ms)", rust: "—", os: "gzip -6: 17.44 ms", vsRust: "—", vsOs: "1.02× slower", vsRustFaster: null, vsOsFaster: false },
  { workload: "Gunzip Decompress (4 MiB)", blood: "4.50 ms (bchef-gz: 3.73 ms)", rust: "—", os: "gzip -dc: 3.13 ms", vsRust: "—", vsOs: "1.44× slower", vsRustFaster: null, vsOsFaster: false },
  { workload: "Zstd Compress (4 MiB)", blood: "3.39 ms", rust: "—", os: "zstd -c: 5.91 ms", vsRust: "—", vsOs: "1.74× faster", vsRustFaster: null, vsOsFaster: true },
  { workload: "Zstd Decompress (4 MiB)", blood: "3.64 ms", rust: "—", os: "zstd -dc: 5.61 ms", vsRust: "—", vsOs: "1.54× faster", vsRustFaster: null, vsOsFaster: true },
  { workload: "Base64 Encode (32 MiB)", blood: "8.97 ms", rust: "uutils base64: 23.45 ms", os: "—", vsRust: "2.61× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Gunzip Decompress (32 MiB)", blood: "6.12 ms", rust: "—", os: "gzip -dc: 8.77 ms", vsRust: "—", vsOs: "1.43× faster", vsRustFaster: null, vsOsFaster: true },
];

export const WINDOWS_META =
  "windows-latest · AMD EPYC 9V45 (4 cores) · Blood 0.0.26 · hyperfine 2.0.0 · uutils/coreutils 0.13.0 · jaq 3.2.0 · b3sum 1.8.9 · ripgrep 16.0.0 · run 52697951090";

export const WINDOWS_ROWS: CrossBenchRow[] = [
  { workload: "Base64 Encode (4 MiB)", blood: "6.97 ms (bchef-b64: 7.87 ms)", rust: "uutils base64: 15.41 ms", os: "—", vsRust: "2.21× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Base64 Decode (4 MiB)", blood: "10.31 ms", rust: "uutils base64 -d: 23.99 ms", os: "—", vsRust: "2.33× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Base32 Encode (4 MiB)", blood: "7.36 ms", rust: "uutils base32: 15.09 ms", os: "—", vsRust: "2.05× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "SHA-256 (4 MiB)", blood: "10.55 ms (bchef-hash: 10.92 ms)", rust: "uutils sha256sum: 16.73 ms", os: "—", vsRust: "1.59× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "SHA-1 (4 MiB)", blood: "9.86 ms", rust: "uutils sha1sum: 15.62 ms", os: "—", vsRust: "1.58× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "SHA-512 (4 MiB)", blood: "10.92 ms", rust: "uutils sha512sum: 15.62 ms", os: "—", vsRust: "1.43× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "MD5 (4 MiB)", blood: "11.66 ms", rust: "uutils md5sum: 16.68 ms", os: "—", vsRust: "1.43× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "BLAKE2b (4 MiB)", blood: "11.35 ms", rust: "uutils b2sum: 18.74 ms", os: "—", vsRust: "1.65× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "BLAKE3 (4 MiB)", blood: "7.14 ms (bchef-hash: 7.40 ms)", rust: "b3sum (1T): 8.77 ms / (MT): 8.36 ms", os: "—", vsRust: "1.23× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "JSON Minify (~2 MiB)", blood: "10.55 ms (bchef-json: 12.17 ms)", rust: "jaq -c .: 126.90 ms", os: "jq -c .: 1036.16 ms", vsRust: "12.03× faster", vsOs: "98.25× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "Regex Match (4 MiB)", blood: "10.69 ms", rust: "rg -o: 46.05 ms", os: "—", vsRust: "4.31× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Hex Dump (1 MiB)", blood: "6.87 ms", rust: "uutils od: 163.68 ms", os: "—", vsRust: "23.82× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Gzip -6 Compress (4 MiB)", blood: "11.33 ms (bchef-gz: 10.69 ms)", rust: "—", os: "—", vsRust: "—", vsOs: "—", vsRustFaster: null, vsOsFaster: null },
  { workload: "Gunzip Decompress (4 MiB)", blood: "6.09 ms (bchef-gz: 5.91 ms)", rust: "—", os: "—", vsRust: "—", vsOs: "—", vsRustFaster: null, vsOsFaster: null },
  { workload: "Base64 Encode (32 MiB)", blood: "11.89 ms", rust: "uutils base64: 30.89 ms", os: "—", vsRust: "2.60× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
];

export const SCALING_ROWS: ScalingRow[] = [
  { metric: "Empty-input startup", blood: "bchef: 780.6 µs / bchef-b64: 3.3 ms", alt: "base64: 860.8 µs / jq: 2.2 ms / python3: 13.1 ms", notes: "Starts 16.8× faster than python3" },
  { metric: "Peak RSS (4 MiB Base64)", blood: "bchef: 11.30 MiB / bchef-b64: 11.73 MiB", alt: "base64 -w0: 11.73 MiB", notes: "Streaming 192 KiB chunks" },
  { metric: "Peak RSS (~2 MiB JSON)", blood: "bchef json-minify: 11.73 MiB", alt: "jq -c .: 23.36 MiB", notes: "2× lower RSS than jq" },
  { metric: "Peak RSS (32 MiB Base64)", blood: "bchef: 11.73 MiB", alt: "base64 -w0: 11.73 MiB", notes: "O(1) RSS (dropped from 77.43 MiB)" },
  { metric: "Peak RSS (8 MiB To Binary)", blood: "bchef: 11.26 MiB (170.4 ms)", alt: "pre-stream: 155.00 MiB (338.5 ms)", notes: "13.77× lower RSS, 1.99× faster" },
  { metric: "Peak RSS (64 MiB From Hex)", blood: "bchef: 11.12 MiB (269.9 ms)", alt: "pre-stream: 98.95 MiB (281.4 ms)", notes: "8.90× lower RSS, 1.04× faster" },
  { metric: "Peak RSS (32 MiB From Base64 MIME)", blood: "bchef: 11.16 MiB (119.3 ms)", alt: "pre-stream: 91.57 MiB (159.1 ms)", notes: "8.21× lower RSS, 1.33× faster" },
  { metric: "Peak RSS (8 MiB Hex Dump w=16)", blood: "bchef: 11.13 MiB (79.3 ms)", alt: "pre-stream: 90.13 MiB (157.2 ms)", notes: "8.10× lower RSS, 1.98× faster" },
  { metric: "Peak RSS (32 MiB From Base32 MIME)", blood: "bchef: 11.13 MiB (116.8 ms)", alt: "pre-stream: 87.52 MiB (148.6 ms)", notes: "7.86× lower RSS, 1.27× faster" },
  { metric: "Base64 Encode (32 MiB)", blood: "8.3 ms ± 0.8 ms", alt: "base64 -w0: 31.1 ms ± 0.5 ms", notes: "bchef 3.75× faster" },
  { metric: "SHA-256 (32 MiB)", blood: "87.6 ms ± 2.9 ms", alt: "sha256sum: 83.9 ms ± 1.2 ms", notes: "Within 4% of GNU C" },
  { metric: "Gunzip (32 MiB)", blood: "5.1 ms ± 0.1 ms", alt: "gzip -dc: 91.7 ms ± 2.9 ms", notes: "bchef 18.00× faster" },
];
