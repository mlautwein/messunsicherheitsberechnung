/// <reference types="vitest/config" />
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  // Tauri-Vorbereitung: fester Dev-Port (CORS der Engine ist auf 5173 gesetzt),
  // kein automatisches Browseroeffnen, klarer HMR-Host.
  server: {
    port: 5173,
    strictPort: true,
    // 'localhost', damit die Seiten-Origin der von der Engine erlaubten
    // CORS-Origin (http://localhost:5173) entspricht.
    host: "localhost",
  },
  // Verhindert, dass Vite Tauri-spezifische env-Variablen verschluckt.
  envPrefix: ["VITE_", "TAURI_ENV_"],
  build: {
    target: "es2022",
    sourcemap: true,
  },
  test: {
    globals: true,
    // happy-dom statt jsdom: kompatibel mit Node-fetch/undici (AbortSignal),
    // das MSW fuer die Engine-Mocks nutzt.
    environment: "happy-dom",
    setupFiles: ["./tests/setup.ts"],
    css: false,
    include: [
      "src/**/*.{test,spec}.{ts,tsx}",
      "tests/unit/**/*.{test,spec}.{ts,tsx}",
      "tests/integration/**/*.{test,spec}.{ts,tsx}",
    ],
    // Playwright-E2E liegt unter tests/e2e und wird NICHT von Vitest ausgefuehrt.
    exclude: ["node_modules", "dist", "tests/e2e/**", "src-tauri/**"],
  },
});
