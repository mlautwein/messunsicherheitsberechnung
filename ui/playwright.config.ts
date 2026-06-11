import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright-E2E gegen die ECHTE Engine.Host (kein Mocking im Hauptpfad).
 * webServer startet (1) die Engine als Loopback-HTTP-Server und (2) die Vite-UI.
 * Die Seite laeuft auf http://localhost:5173 (passt zur CORS-Origin der Engine).
 *
 * Engine-Start ist ueber ENGINE_CMD ueberschreibbar; Default nutzt das
 * vorgebaute net8.0-Binary und die lokale .NET-Runtime.
 */
const ENGINE_CMD =
  process.env.ENGINE_CMD ??
  'DOTNET_ROOT="$HOME/.dotnet" ../src/Messunsicherheit.Engine.Host/bin/Release/net8.0/engine --formula-dir ../data/formulas --http-port 5217';

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:5173",
    viewport: { width: 1440, height: 900 },
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: ENGINE_CMD,
      url: "http://127.0.0.1:5217/health",
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
    {
      command: "npm run dev",
      url: "http://localhost:5173",
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
