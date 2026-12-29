import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import preact from "@preact/preset-vite";

const rootDir = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  base: "./",
  plugins: [preact()],
  build: {
    target: "es2022",
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(rootDir, "index.html"),
        app: resolve(rootDir, "app/index.html"),
        benchmarks: resolve(rootDir, "benchmarks/index.html"),
        docs: resolve(rootDir, "docs/index.html"),
      },
    },
  },
  worker: {
    format: "es",
  },
});
