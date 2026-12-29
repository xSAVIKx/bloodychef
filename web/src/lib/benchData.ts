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
  { label: "Hex Dump (1 MiB)", bloodMs: 4.04, altMs: 190.15, altName: "uutils od", speedupLabel: "47.0× faster", faster: true },
  { label: "JSON Minify (~2 MiB)", bloodMs: 7.27, altMs: 38.83, altName: "jaq -c .", speedupLabel: "5.34× faster", faster: true },
  { label: "Regex Match (4 MiB)", bloodMs: 4.62, altMs: 14.44, altName: "rg -o", speedupLabel: "3.12× faster", faster: true },
  { label: "Base32 Encode (4 MiB)", bloodMs: 1.18, altMs: 3.44, altName: "uutils base32", speedupLabel: "2.93× faster", faster: true },
  { label: "Base64 Encode (32 MiB)", bloodMs: 4.57, altMs: 9.71, altName: "uutils base64", speedupLabel: "2.12× faster", faster: true },
  { label: "Base64 Encode (4 MiB)", bloodMs: 1.06, altMs: 1.87, altName: "uutils base64", speedupLabel: "1.76× faster", faster: true },
  { label: "Base64 Decode (4 MiB)", bloodMs: 5.56, altMs: 8.80, altName: "uutils base64 -d", speedupLabel: "1.58× faster", faster: true },
  { label: "SHA-512 (4 MiB)", bloodMs: 6.91, altMs: 7.57, altName: "uutils sha512sum", speedupLabel: "1.10× faster", faster: true },
];

export const LINUX_META =
  "ubuntu-latest · Intel Xeon 6973P-C (4 cores) · Blood 0.0.26 · hyperfine 2.0.0 · uutils/coreutils 0.13.0 · jaq 3.2.0 · b3sum 1.8.9 · ripgrep 15.1.0";

export const LINUX_ROWS: CrossBenchRow[] = [
  { workload: "Base64 Encode (4 MiB)", blood: "1.06 ms (bchef-b64: 1.03 ms)", rust: "uutils base64: 1.87 ms", os: "GNU base64: 2.60 ms", vsRust: "1.76× faster", vsOs: "2.44× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "Base64 Decode (4 MiB)", blood: "5.56 ms", rust: "uutils base64 -d: 8.80 ms", os: "GNU base64 -d: 14.90 ms", vsRust: "1.58× faster", vsOs: "2.68× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "Base32 Encode (4 MiB)", blood: "1.18 ms", rust: "uutils base32: 3.44 ms", os: "GNU base32: 29.00 ms", vsRust: "2.93× faster", vsOs: "24.68× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "SHA-256 (4 MiB)", blood: "3.32 ms (bchef-hash: 3.24 ms)", rust: "uutils sha256sum: 3.58 ms", os: "GNU sha256sum: 4.31 ms", vsRust: "1.08× faster", vsOs: "1.30× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "SHA-1 (4 MiB)", blood: "3.11 ms", rust: "uutils sha1sum: 3.34 ms", os: "GNU sha1sum: 4.08 ms", vsRust: "1.08× faster", vsOs: "1.31× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "SHA-512 (4 MiB)", blood: "6.91 ms", rust: "uutils sha512sum: 7.57 ms", os: "GNU sha512sum: 8.19 ms", vsRust: "1.10× faster", vsOs: "1.19× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "MD5 (4 MiB)", blood: "6.83 ms", rust: "uutils md5sum: 6.85 ms", os: "GNU md5sum: 7.81 ms", vsRust: "1.00× faster", vsOs: "1.14× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "BLAKE2b (4 MiB)", blood: "4.05 ms", rust: "uutils b2sum: 4.34 ms", os: "GNU b2sum: 4.93 ms", vsRust: "1.07× faster", vsOs: "1.22× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "BLAKE3 (4 MiB)", blood: "1.96 ms (bchef-hash: 1.88 ms)", rust: "b3sum (1T): 1.15 ms / (MT): 1.06 ms", os: "—", vsRust: "1.70× slower", vsOs: "—", vsRustFaster: false, vsOsFaster: null },
  { workload: "JSON Minify (~2 MiB)", blood: "7.27 ms (bchef-json: 7.05 ms)", rust: "jaq -c .: 38.83 ms", os: "jq -c .: 59.70 ms", vsRust: "5.34× faster", vsOs: "8.21× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "Regex Match (4 MiB)", blood: "4.62 ms", rust: "rg -o: 14.44 ms", os: "—", vsRust: "3.12× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Hex Dump (1 MiB)", blood: "4.04 ms", rust: "uutils od: 190.15 ms", os: "GNU od: 97.76 ms", vsRust: "47.04× faster", vsOs: "24.18× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "Gzip -6 Compress (4 MiB)", blood: "7.89 ms (bchef-gz: 7.67 ms)", rust: "—", os: "gzip -6: 5.65 ms", vsRust: "—", vsOs: "1.40× slower", vsRustFaster: null, vsOsFaster: false },
  { workload: "Gunzip Decompress (4 MiB)", blood: "1.62 ms (bchef-gz: 1.59 ms)", rust: "—", os: "gzip -dc: 2.19 ms", vsRust: "—", vsOs: "1.35× faster", vsRustFaster: null, vsOsFaster: true },
  { workload: "Zstd Compress (4 MiB)", blood: "1.54 ms", rust: "—", os: "zstd -c: 4.12 ms", vsRust: "—", vsOs: "2.67× faster", vsRustFaster: null, vsOsFaster: true },
  { workload: "Zstd Decompress (4 MiB)", blood: "1.66 ms", rust: "—", os: "zstd -dc: 2.30 ms", vsRust: "—", vsOs: "1.38× faster", vsRustFaster: null, vsOsFaster: true },
  { workload: "Base64 Encode (32 MiB)", blood: "4.57 ms", rust: "uutils base64: 9.71 ms", os: "GNU base64: 11.44 ms", vsRust: "2.12× faster", vsOs: "2.50× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "Gunzip Decompress (32 MiB)", blood: "8.34 ms", rust: "—", os: "gzip -dc: 13.87 ms", vsRust: "—", vsOs: "1.66× faster", vsRustFaster: null, vsOsFaster: true },
];

export const MACOS_META =
  "macos-latest · Apple M1 Virtual (arm64, 3 cores) · Blood 0.0.26 · hyperfine 2.0.0 · uutils/coreutils 0.13.0 · jaq 3.2.0 · b3sum 1.8.9 · ripgrep 16.0.0";

export const MACOS_ROWS: CrossBenchRow[] = [
  { workload: "Base64 Encode (4 MiB)", blood: "1.68 ms (bchef-b64: 1.10 ms)", rust: "uutils base64: 14.78 ms", os: "—", vsRust: "8.82× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Base64 Decode (4 MiB)", blood: "7.95 ms", rust: "uutils base64 -d: 22.77 ms", os: "—", vsRust: "2.86× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Base32 Encode (4 MiB)", blood: "7.83 ms", rust: "uutils base32: 16.99 ms", os: "—", vsRust: "2.17× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "SHA-256 (4 MiB)", blood: "5.93 ms (bchef-hash: 12.56 ms)", rust: "uutils sha256sum: 10.77 ms", os: "GNU sha256sum: 6.80 ms", vsRust: "1.82× faster", vsOs: "1.15× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "SHA-1 (4 MiB)", blood: "7.20 ms", rust: "uutils sha1sum: 15.85 ms", os: "GNU sha1sum: 5.38 ms", vsRust: "2.20× faster", vsOs: "1.34× slower", vsRustFaster: true, vsOsFaster: false },
  { workload: "SHA-512 (4 MiB)", blood: "24.38 ms", rust: "uutils sha512sum: 9.06 ms", os: "GNU sha512sum: 17.88 ms", vsRust: "2.69× slower", vsOs: "1.36× slower", vsRustFaster: false, vsOsFaster: false },
  { workload: "MD5 (4 MiB)", blood: "10.12 ms", rust: "uutils md5sum: 13.00 ms", os: "GNU md5sum: 11.98 ms", vsRust: "1.28× faster", vsOs: "1.18× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "BLAKE2b (4 MiB)", blood: "22.90 ms", rust: "uutils b2sum: 8.59 ms", os: "—", vsRust: "2.67× slower", vsOs: "—", vsRustFaster: false, vsOsFaster: null },
  { workload: "BLAKE3 (4 MiB)", blood: "5.90 ms (bchef-hash: 4.65 ms)", rust: "b3sum (1T): 5.57 ms / (MT): 3.57 ms", os: "—", vsRust: "1.06× slower", vsOs: "—", vsRustFaster: false, vsOsFaster: null },
  { workload: "JSON Minify (~2 MiB)", blood: "11.31 ms (bchef-json: 12.58 ms)", rust: "jaq -c .: 55.04 ms", os: "jq -c .: 128.82 ms", vsRust: "4.87× faster", vsOs: "11.39× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "Regex Match (4 MiB)", blood: "10.54 ms", rust: "rg -o: 19.78 ms", os: "—", vsRust: "1.88× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Hex Dump (1 MiB)", blood: "5.61 ms", rust: "uutils od: 158.56 ms", os: "GNU od: 115.19 ms", vsRust: "28.28× faster", vsOs: "20.55× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "Gzip -6 Compress (4 MiB)", blood: "12.67 ms (bchef-gz: 16.26 ms)", rust: "—", os: "gzip -6: 14.43 ms", vsRust: "—", vsOs: "1.14× faster", vsRustFaster: null, vsOsFaster: true },
  { workload: "Gunzip Decompress (4 MiB)", blood: "3.10 ms (bchef-gz: 2.29 ms)", rust: "—", os: "gzip -dc: 2.22 ms", vsRust: "—", vsOs: "1.40× slower", vsRustFaster: null, vsOsFaster: false },
  { workload: "Zstd Compress (4 MiB)", blood: "4.08 ms", rust: "—", os: "zstd -c: 7.70 ms", vsRust: "—", vsOs: "1.89× faster", vsRustFaster: null, vsOsFaster: true },
  { workload: "Zstd Decompress (4 MiB)", blood: "5.72 ms", rust: "—", os: "zstd -dc: 7.31 ms", vsRust: "—", vsOs: "1.28× faster", vsRustFaster: null, vsOsFaster: true },
  { workload: "Base64 Encode (32 MiB)", blood: "9.53 ms", rust: "uutils base64: 31.85 ms", os: "—", vsRust: "3.34× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Gunzip Decompress (32 MiB)", blood: "7.07 ms", rust: "—", os: "gzip -dc: 6.83 ms", vsRust: "—", vsOs: "1.04× slower", vsRustFaster: null, vsOsFaster: false },
];

export const WINDOWS_META =
  "windows-latest · AMD EPYC 7763 (4 cores) · Blood 0.0.26 · hyperfine 2.0.0 · uutils/coreutils 0.13.0 · jaq 3.2.0 · b3sum 1.8.9 · ripgrep 16.0.0";

export const WINDOWS_ROWS: CrossBenchRow[] = [
  { workload: "Base64 Encode (4 MiB)", blood: "8.83 ms (bchef-b64: 8.47 ms)", rust: "uutils base64: 18.87 ms", os: "—", vsRust: "2.14× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Base64 Decode (4 MiB)", blood: "14.28 ms", rust: "uutils base64 -d: 34.11 ms", os: "—", vsRust: "2.39× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Base32 Encode (4 MiB)", blood: "9.01 ms", rust: "uutils base32: 20.90 ms", os: "—", vsRust: "2.32× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "SHA-256 (4 MiB)", blood: "10.85 ms (bchef-hash: 11.10 ms)", rust: "uutils sha256sum: 18.51 ms", os: "—", vsRust: "1.71× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "SHA-1 (4 MiB)", blood: "10.32 ms", rust: "uutils sha1sum: 18.14 ms", os: "—", vsRust: "1.76× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "SHA-512 (4 MiB)", blood: "15.05 ms", rust: "uutils sha512sum: 23.47 ms", os: "—", vsRust: "1.56× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "MD5 (4 MiB)", blood: "15.70 ms", rust: "uutils md5sum: 22.03 ms", os: "—", vsRust: "1.40× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "BLAKE2b (4 MiB)", blood: "13.32 ms", rust: "uutils b2sum: 20.48 ms", os: "—", vsRust: "1.54× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "BLAKE3 (4 MiB)", blood: "9.70 ms (bchef-hash: 9.36 ms)", rust: "b3sum (1T): 11.82 ms / (MT): 11.16 ms", os: "—", vsRust: "1.22× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "JSON Minify (~2 MiB)", blood: "16.43 ms (bchef-json: 16.55 ms)", rust: "jaq -c .: 73.20 ms", os: "jq -c .: 1770.20 ms", vsRust: "4.46× faster", vsOs: "107.77× faster", vsRustFaster: true, vsOsFaster: true },
  { workload: "Regex Match (4 MiB)", blood: "14.40 ms", rust: "rg -o: 65.82 ms", os: "—", vsRust: "4.57× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Hex Dump (1 MiB)", blood: "11.75 ms", rust: "uutils od: 280.26 ms", os: "—", vsRust: "23.85× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
  { workload: "Gzip -6 Compress (4 MiB)", blood: "19.27 ms (bchef-gz: 19.42 ms)", rust: "—", os: "—", vsRust: "—", vsOs: "—", vsRustFaster: null, vsOsFaster: null },
  { workload: "Gunzip Decompress (4 MiB)", blood: "10.75 ms (bchef-gz: 9.05 ms)", rust: "—", os: "—", vsRust: "—", vsOs: "—", vsRustFaster: null, vsOsFaster: null },
  { workload: "Base64 Encode (32 MiB)", blood: "15.27 ms", rust: "uutils base64: 47.78 ms", os: "—", vsRust: "3.13× faster", vsOs: "—", vsRustFaster: true, vsOsFaster: null },
];

export const SCALING_ROWS: ScalingRow[] = [
  { metric: "Empty-input startup", blood: "bchef: 780.6 µs / bchef-b64: 3.3 ms", alt: "base64: 860.8 µs / jq: 2.2 ms / python3: 13.1 ms", notes: "Starts 16.8× faster than python3" },
  { metric: "Peak RSS (4 MiB Base64)", blood: "bchef: 11.30 MiB / bchef-b64: 11.73 MiB", alt: "base64 -w0: 11.73 MiB", notes: "Streaming 192 KiB chunks" },
  { metric: "Peak RSS (~2 MiB JSON)", blood: "bchef json-minify: 11.73 MiB", alt: "jq -c .: 23.36 MiB", notes: "2× lower RSS than jq" },
  { metric: "Peak RSS (32 MiB Base64)", blood: "bchef: 11.73 MiB", alt: "base64 -w0: 11.73 MiB", notes: "O(1) RSS (dropped from 77.43 MiB)" },
  { metric: "Base64 Encode (32 MiB)", blood: "8.3 ms ± 0.8 ms", alt: "base64 -w0: 31.1 ms ± 0.5 ms", notes: "bchef 3.75× faster" },
  { metric: "SHA-256 (32 MiB)", blood: "87.6 ms ± 2.9 ms", alt: "sha256sum: 83.9 ms ± 1.2 ms", notes: "Within 4% of GNU C" },
  { metric: "Gunzip (32 MiB)", blood: "5.1 ms ± 0.1 ms", alt: "gzip -dc: 91.7 ms ± 2.9 ms", notes: "bchef 18.00× faster" },
];
