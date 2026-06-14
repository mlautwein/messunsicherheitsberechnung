import path from "node:path";
import { test, expect } from "@playwright/test";
import { enableDemoData } from "./_support";

/**
 * Aktualisiert die dokumentierten UI-Screenshots (ui/shell-*.png) gegen die
 * echte Engine. Läuft NUR auf Anforderung:
 *
 *   CAPTURE_SCREENSHOTS=1 npm run e2e -- tests/e2e/screenshots.capture.spec.ts
 *
 * Im normalen E2E-/CI-Lauf wird die Datei übersprungen.
 */
test.skip(!process.env.CAPTURE_SCREENSHOTS, "Nur mit CAPTURE_SCREENSHOTS=1 ausführen.");

const REFERENCE_DIR = path.resolve(process.cwd(), "..", "samples", "reference-validation");
const shot = (name: string) => ({ path: name, fullPage: false as const });

test("aktualisiert alle dokumentierten Shell-Screenshots", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1280, height: 720 });

  // 1) Leerzustand (First-Run) hell + dunkel.
  await enableDemoData(page);
  await page.goto("/");
  await expect(page.getByTestId("first-run-cards")).toBeVisible();
  await expect(page.getByText("Engine verbunden").first()).toBeVisible({ timeout: 15_000 });
  await page.screenshot(shot("shell-light.png"));

  await page.getByRole("button", { name: "Dunkles Design" }).click();
  await page.screenshot(shot("shell-dark.png"));
  await page.getByRole("button", { name: "Helles Design" }).click();

  // 2) Demo laden und berechnen.
  await page.getByTestId("first-run-cards").getByRole("button", { name: "Demo öffnen" }).click();
  await page.getByTestId("next-step-card").getByRole("link").click();
  await page.getByRole("button", { name: /^Berechnen$|Berechnung aktualisieren/ }).click();
  await expect(page.getByText(/Ergebnis erhalten/)).toBeVisible();
  await page.screenshot(shot("shell-result-light.png"));

  // 3) Dashboard als Kommandozentrale.
  await page.getByRole("link", { name: /Dashboard/ }).click();
  await expect(page.getByTestId("project-checklist")).toBeVisible();
  await page.screenshot(shot("shell-dashboard-light.png"));

  // 4) Rechenweg (verbatim Engine-Trace).
  await page.getByRole("link", { name: /Rechenweg/ }).click();
  await expect(page.getByText("Formel-ID").first()).toBeVisible();
  await page.screenshot(shot("shell-rechenweg-light.png"));

  // 5) Validierung mit echtem Referenzverzeichnis.
  await page.getByRole("link", { name: /Validierung/ }).click();
  await page.getByLabel("Referenzverzeichnis (optional)").fill(REFERENCE_DIR);
  await page.getByRole("button", { name: /Validierung ausführen/ }).click();
  await expect(page.getByText("Gesamtstatus:")).toBeVisible({ timeout: 30_000 });
  await page.screenshot(shot("shell-validation-light.png"));

  // 6) Export mit Voraussetzungen-Checkliste.
  await page.getByRole("link", { name: /^Export/ }).click();
  await expect(page.getByTestId("export-prerequisites")).toBeVisible();
  await expect(page.getByText("Rechenweg verfügbar")).toBeVisible({ timeout: 15_000 });
  await page.screenshot(shot("shell-export-light.png"));
});
